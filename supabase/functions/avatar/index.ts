// Public profile photo lookup (Instagram, X). POST {platform, username} -> {ok, name, mime, data(base64)}. Deploy with verify_jwt = false.
const SB = Deno.env.get("SUPABASE_URL") || "", KEY = Deno.env.get("SUPABASE_SERVICE_ROLE_KEY") || "";
const SIGN = Deno.env.get("DL_SIGN_KEY") || KEY;
const ORIGIN = (Deno.env.get("SITE_ORIGIN") || "https://boombastis.gowithdme.com").replace(/\/+$/, "");
const UA = "Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/124.0 Safari/537.36";
const HOSTS = /(^|\.)(twimg\.com|cdninstagram\.com|fbcdn\.net)$/;
const tmo = () => AbortSignal.timeout(9000);

const rest = (path: string, init: RequestInit = {}) => fetch(`${SB}/rest/v1/${path}`, { ...init, headers: { apikey: KEY, Authorization: `Bearer ${KEY}`, "Content-Type": "application/json", ...(init.headers || {}) } });
async function count(filter: string) {
  try {
    const since = new Date(Date.now() - 600000).toISOString();
    const r = await rest(`bb_dl_log?select=id&created_at=gte.${encodeURIComponent(since)}${filter}`, { method: "HEAD", headers: { Prefer: "count=exact", Range: "0-0" } });
    return +((r.headers.get("content-range") || "").split("/")[1] || 0);
  } catch {
    return 0;
  }
}

async function fromX(u: string) {
  const r = await fetch(`https://api.fxtwitter.com/${u}`, { headers: { "User-Agent": "BoombastisBot/1.0 (+https://boombastis.gowithdme.com)" }, signal: tmo() });
  if (r.status === 404) throw "not_found";
  const user = (await r.json())?.user;
  if (!user?.avatar_url) throw "not_found";
  return String(user.avatar_url).replace(/_(normal|bigger|mini|200x200|400x400)(\.\w+)$/, "$2");
}
async function fromIg(u: string) {
  const seen: string[] = []; // status per strategy, for the log table
  const get = async (tag: string, url: string, headers: Record<string, string>) => {
    try {
      const r = await fetch(url, { headers, signal: tmo() });
      seen.push(tag + r.status);
      return r.ok ? await r.text() : "";
    } catch {
      seen.push(tag + "err");
      return "";
    }
  };
  const clean = (s: string) => s.replace(/\\+u0026/g, "&").replace(/\\+\//g, "/").replace(/&amp;/g, "&");
  try {
    const user = JSON.parse(await get("a", `https://i.instagram.com/api/v1/users/web_profile_info/?username=${u}`, { "User-Agent": UA, "X-IG-App-ID": "936619743392459" }))?.data?.user;
    const pic = user?.profile_pic_url_hd || user?.profile_pic_url;
    if (pic) return String(pic);
  } catch { /* next strategy */ }
  const embed = await get("e", `https://www.instagram.com/${u}/embed/`, { "User-Agent": UA, "Accept-Language": "en-US,en;q=0.9" });
  const e = embed.match(/profile_pic_url(?:_hd)?\\*"\s*:\s*\\*"(https:[^"]+?)\\*"/) || embed.match(/class="Avatar[^"]*"[^>]*>\s*<img[^>]+src="([^"]+)"/);
  if (e) return clean(e[1]);
  const page = await get("p", `https://www.instagram.com/${u}/`, { "User-Agent": "facebookexternalhit/1.1" });
  const m = page.match(/<meta[^>]+property="og:image"[^>]+content="([^"]+)"/i);
  if (m) return clean(m[1]);
  if (seen.includes("p404")) throw "not_found";
  throw "blocked:" + seen.join(",");
}

Deno.serve(async (req: Request) => {
  const o = req.headers.get("origin") || "";
  const cors = { "Access-Control-Allow-Origin": o === ORIGIN || /^http:\/\/localhost(:\d+)?$/.test(o) ? o : ORIGIN, "Access-Control-Allow-Methods": "POST, OPTIONS", "Access-Control-Allow-Headers": "content-type, apikey, authorization", Vary: "Origin" };
  const json = (body: unknown, status = 200) => new Response(JSON.stringify(body), { status, headers: { ...cors, "Content-Type": "application/json", "Cache-Control": "no-store" } });
  if (req.method === "OPTIONS") return new Response(null, { status: 204, headers: cors });
  if (req.method !== "POST") return json({ ok: false, error: "method" }, 405);
  let platform = "", u = "";
  try {
    const b = await req.json();
    platform = String(b.platform);
    u = String(b.username);
  } catch { /* rejected below */ }
  const valid = platform === "instagram" ? /^[A-Za-z0-9._]{1,30}$/.test(u) && !/^\.+$/.test(u) : platform === "twitter" && /^[A-Za-z0-9_]{1,15}$/.test(u);
  if (!valid) return json({ ok: false, error: "bad_url" }, 400);

  // Same log table and limits as the downloader function.
  const ip = (req.headers.get("cf-connecting-ip") || req.headers.get("x-forwarded-for") || "").split(",")[0].trim() || "unknown";
  const hash = Array.from(new Uint8Array(await crypto.subtle.digest("SHA-256", new TextEncoder().encode(SIGN + "|" + ip)))).map((b) => b.toString(16).padStart(2, "0")).join("").slice(0, 32);
  if ((await count(`&ip_hash=eq.${hash}`)) >= 15 || (await count("")) >= 600) return json({ ok: false, error: "rate_limited" }, 429);
  const log = (ok: boolean, err: string) => rest("bb_dl_log", { method: "POST", headers: { Prefer: "return=minimal" }, body: JSON.stringify({ platform, ok, err, ip_hash: hash }) }).catch(() => {});

  try {
    const src = new URL(platform === "twitter" ? await fromX(u) : await fromIg(u));
    if (src.protocol !== "https:" || !HOSTS.test(src.hostname)) throw "blocked";
    const img = await fetch(src, { headers: { "User-Agent": UA }, redirect: "manual", signal: tmo() });
    const mime = (img.headers.get("content-type") || "").split(";")[0];
    if (!img.ok || !/^image\/(jpeg|png|webp|gif)$/.test(mime)) throw "upstream";
    const bytes = new Uint8Array(await img.arrayBuffer());
    if (bytes.length > 5 * 1024 * 1024) throw "upstream";
    let bin = "";
    for (let i = 0; i < bytes.length; i += 32768) bin += String.fromCharCode(...bytes.subarray(i, i + 32768));
    await log(true, "avatar");
    return json({ ok: true, name: u, mime, data: btoa(bin) });
  } catch (e) {
    const error = typeof e === "string" ? e : "upstream";
    await log(false, ("avatar:" + error).slice(0, 40));
    return json({ ok: false, error: error.split(":")[0] }, error === "not_found" ? 404 : 502);
  }
});
