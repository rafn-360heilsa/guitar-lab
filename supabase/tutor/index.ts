// Guitar lab tutor + progress sync. Secrets: ANTHROPIC_API_KEY, GL_PASSCODE.
import { createClient } from "jsr:@supabase/supabase-js@2";
const cors = { "access-control-allow-origin": "https://rafn-360heilsa.github.io", "access-control-allow-headers": "content-type, x-gl-pass", "access-control-allow-methods": "POST, OPTIONS" };
const json = (b: unknown, s = 200) => new Response(JSON.stringify(b), { status: s, headers: { ...cors, "content-type": "application/json" } });
Deno.serve(async (req) => {
  if (req.method === "OPTIONS") return new Response(null, { headers: cors });
  if (req.method !== "POST") return json({ error: "POST only" }, 405);
  const pass = Deno.env.get("GL_PASSCODE");
  if (!pass || req.headers.get("x-gl-pass") !== pass) return json({ error: "Wrong passcode. Check it under Tools." }, 401);
  let body: any; try { body = await req.json(); } catch { return json({ error: "Bad request" }, 400); }
  const db = createClient(Deno.env.get("SUPABASE_URL")!, Deno.env.get("SUPABASE_SERVICE_ROLE_KEY")!);
  if (body.action === "get") { const { data } = await db.from("guitar_state").select("data").eq("id", "rafn").maybeSingle(); return json({ s: data?.data ?? null }); }
  if (body.action === "set") { if (typeof body.s !== "object" || JSON.stringify(body.s).length > 500000) return json({ error: "Bad state" }, 400);
    await db.from("guitar_state").upsert({ id: "rafn", data: body.s, updated_at: new Date().toISOString() }); return json({ ok: true }); }
  const key = Deno.env.get("ANTHROPIC_API_KEY"); if (!key) return json({ error: "Tutor key not set yet." }, 500);
  const prompt = String(body.prompt || "").slice(0, 12000); if (!prompt) return json({ error: "Empty question" }, 400);
  const content: any[] = (Array.isArray(body.images) ? body.images.slice(0, 4) : []).filter((b: unknown) => typeof b === "string" && b.length < 1_500_000)
    .map((b: string) => ({ type: "image", source: { type: "base64", media_type: "image/jpeg", data: b } }));
  content.push({ type: "text", text: prompt });
  const r = await fetch("https://api.anthropic.com/v1/messages", { method: "POST", headers: { "x-api-key": key, "anthropic-version": "2023-06-01", "content-type": "application/json" },
    body: JSON.stringify({ model: "claude-sonnet-5-5", max_tokens: 700, messages: [{ role: "user", content }] }) });
  const j = await r.json(); if (!r.ok) return json({ error: "Tutor error: " + (j?.error?.message ?? r.status) }, 502);
  return json({ text: (j.content || []).filter((c: any) => c.type === "text").map((c: any) => c.text).join("\n") });
});
