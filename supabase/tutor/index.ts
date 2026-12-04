// Guitar lab tutor + progress sync.
// Auth: the caller's Supabase login token. The tutor trades that token for a short-lived
// Claude API token through Workload Identity Federation, so no Anthropic API key is stored.
import { createClient } from "jsr:@supabase/supabase-js@2";

const OWNER = Deno.env.get("GL_OWNER_ID") ?? "7a65ac19-f290-43f5-99b6-3c66e5c73728";
const FED = {
  rule: Deno.env.get("ANTHROPIC_FEDERATION_RULE_ID") ?? "fdrl_014PapXARbBYm8QMaAqhgJWS",
  org: Deno.env.get("ANTHROPIC_ORGANIZATION_ID") ?? "e977a6c3-6efe-4d93-a4c3-caa8e1031f1e",
  svac: Deno.env.get("ANTHROPIC_SERVICE_ACCOUNT_ID") ?? "svac_01Po1rdC6scNei1edFgJ37gw",
  ws: Deno.env.get("ANTHROPIC_WORKSPACE_ID") ?? "wrkspc_011RGMDv9Z5ZPAmfQaqwLnc9",
};
const cors = {
  "access-control-allow-origin": "https://rafn-360heilsa.github.io",
  "access-control-allow-headers": "content-type, authorization, apikey, x-client-info",
  "access-control-allow-methods": "POST, OPTIONS",
};
const json = (b: unknown, s = 200) => new Response(JSON.stringify(b), { status: s, headers: { ...cors, "content-type": "application/json" } });
const cache = new Map<string, { t: string; exp: number }>();

async function claudeToken(jwt: string): Promise<{ t?: string; err?: string; code?: string }> {
  const hit = cache.get(jwt);
  if (hit && hit.exp - 60_000 > Date.now()) return { t: hit.t };
  if (!FED.rule || !FED.org || !FED.svac) return { err: "Tutor isn't linked to Claude yet (federation IDs missing).", code: "not_configured" };
  const body: Record<string, string> = {
    grant_type: "urn:ietf:params:oauth:grant-type:jwt-bearer",
    assertion: jwt, federation_rule_id: FED.rule, organization_id: FED.org, service_account_id: FED.svac,
  };
  if (FED.ws) body.workspace_id = FED.ws;
  const r = await fetch("https://api.anthropic.com/v1/oauth/token", { method: "POST", headers: { "content-type": "application/json" }, body: JSON.stringify(body) });
  const j = await r.json().catch(() => ({}));
  if (!r.ok || !j.access_token) {
    const txt = JSON.stringify(j);
    return { err: "Claude login exchange failed: " + (j?.error_description ?? j?.error?.message ?? j?.error ?? r.status), code: /jti/.test(txt) ? "jti_reused" : "exchange_failed" };
  }
  cache.set(jwt, { t: j.access_token, exp: Date.now() + (Number(j.expires_in) || 300) * 1000 });
  for (const [k, v] of cache) if (v.exp < Date.now()) cache.delete(k);
  return { t: j.access_token };
}

Deno.serve(async (req) => {
  if (req.method === "OPTIONS") return new Response(null, { headers: cors });
  if (req.method !== "POST") return json({ error: "POST only" }, 405);
  const jwt = (req.headers.get("authorization") ?? "").replace(/^Bearer\s+/i, "");
  if (!jwt) return json({ error: "Log in first." }, 401);
  const db = createClient(Deno.env.get("SUPABASE_URL")!, Deno.env.get("SUPABASE_SERVICE_ROLE_KEY")!);
  const { data: u, error: ue } = await db.auth.getUser(jwt);
  if (ue || !u?.user) return json({ error: "Your login has expired. Log in again under Tools." }, 401);
  const uid = u.user.id;
  let body: any; try { body = await req.json(); } catch { return json({ error: "Bad request" }, 400); }

  if (body.action === "get") {
    const { data } = await db.from("guitar_state").select("data").eq("id", uid).maybeSingle();
    return json({ s: data?.data ?? null });
  }
  if (body.action === "set") {
    if (typeof body.s !== "object" || body.s === null || JSON.stringify(body.s).length > 500000) return json({ error: "Bad state" }, 400);
    const { error } = await db.from("guitar_state").upsert({ id: uid, data: body.s, updated_at: new Date().toISOString() });
    return error ? json({ error: "Couldn't save progress" }, 500) : json({ ok: true });
  }

  if (uid !== OWNER) return json({ error: "The tutor is private to this app's owner." }, 403);
  const prompt = String(body.prompt || "").slice(0, 12000);
  if (!prompt) return json({ error: "Empty question" }, 400);
  const tok = await claudeToken(jwt);
  if (!tok.t) return json({ error: tok.err, code: tok.code }, tok.code === "jti_reused" ? 409 : 502);
  const content: any[] = (Array.isArray(body.images) ? body.images.slice(0, 4) : [])
    .filter((b: unknown) => typeof b === "string" && (b as string).length < 1_500_000)
    .map((b: string) => ({ type: "image", source: { type: "base64", media_type: "image/jpeg", data: b } }));
  content.push({ type: "text", text: prompt });
  const r = await fetch("https://api.anthropic.com/v1/messages", {
    method: "POST",
    headers: { authorization: "Bearer " + tok.t, "anthropic-version": "2026-10-21", "content-type": "application/json" },
    body: JSON.stringify({ model: "claude-sonnet-5-5", max_tokens: 700, messages: [{ role: "user", content }] }),
  });
  const j = await r.json().catch(() => ({}));
  if (!r.ok) return json({ error: "Tutor error: " + (j?.error?.message ?? r.status) }, 502);
  return json({ text: (j.content || []).filter((c: any) => c.type === "text").map((c: any) => c.text).join("\n") });
});
