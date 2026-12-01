import { createClient } from "npm:@supabase/supabase-js@2";

const ALLOWED_ORIGINS = new Set([
  "https://rehanamohamedalasd1234-bot.github.io",
  "https://localhost",
  "http://localhost",
  "capacitor://localhost",
]);
const TOKEN_TTL_SECONDS = 24 * 60 * 60;
const MAX_MANIFEST_BYTES = 1024 * 1024;
const MAX_REWRITTEN_MANIFEST_BYTES = 2 * 1024 * 1024;
const MAX_MANIFEST_LINES = 12000;
const MAX_MANIFEST_URIS = 2000;
const MAX_SEGMENT_BYTES = 25 * 1024 * 1024;
const HEX = "0123456789abcdef";

type Credentials = { server_url: string; username: string; password: string };
type ProxyPayload = { channel_id: string; target_url: string; kind: "playlist" | "resource"; exp: number };
type SafeFetchResult = { response: Response; release: () => void };

function getAdminClient() {
  const url = Deno.env.get("SUPABASE_URL");
  const secretMap = Deno.env.get("SUPABASE_SECRET_KEYS");
  let secretKey = Deno.env.get("SUPABASE_SERVICE_ROLE_KEY") || "";
  if (!secretKey && secretMap) {
    try { secretKey = String(JSON.parse(secretMap).default || ""); } catch (_) { /* checked below */ }
  }
  if (!url || !secretKey) throw new Error("Server configuration unavailable");
  return createClient(url, secretKey, {
    auth: { persistSession: false, autoRefreshToken: false, detectSessionInUrl: false },
  });
}

function getSecretKey(): string {
  const direct = Deno.env.get("SUPABASE_SERVICE_ROLE_KEY") || "";
  if (direct) return direct;
  const map = Deno.env.get("SUPABASE_SECRET_KEYS");
  if (map) {
    try { return String(JSON.parse(map).default || ""); } catch (_) { /* checked below */ }
  }
  throw new Error("Server configuration unavailable");
}

function headersFor(origin: string | null, extra: Record<string, string> = {}) {
  const headers: Record<string, string> = {
    "Access-Control-Allow-Headers": "range, content-type, apikey, authorization",
    "Access-Control-Allow-Methods": "GET, OPTIONS",
    "Access-Control-Expose-Headers": "Accept-Ranges, Content-Length, Content-Range, Content-Type",
    "Access-Control-Max-Age": "86400",
    "Cache-Control": "no-store",
    "Vary": "Origin",
    "X-Content-Type-Options": "nosniff",
  };
  if (origin && ALLOWED_ORIGINS.has(origin)) headers["Access-Control-Allow-Origin"] = origin;
  return { ...headers, ...extra };
}

function jsonError(status: number, message: string, origin: string | null): Response {
  return new Response(JSON.stringify({ error: message }), {
    status,
    headers: headersFor(origin, { "Content-Type": "application/json; charset=utf-8" }),
  });
}

function validUuid(value: string): boolean {
  const parts = value.split("-");
  if (parts.length !== 5 || parts[0].length !== 8 || parts[1].length !== 4 || parts[2].length !== 4 || parts[3].length !== 4 || parts[4].length !== 12) return false;
  if (!parts.every((part) => Array.from(part.toLowerCase()).every((character) => HEX.includes(character)))) return false;
  return "12345".includes(value[14]) && "89ab".includes(value[19].toLowerCase());
}

function isPrivateHost(hostname: string): boolean {
  const host = hostname.toLowerCase().replace(/^\[|\]$/g, "");
  if (!host || host === "localhost" || host.endsWith(".localhost") || host.endsWith(".local") || host.endsWith(".internal")) return true;
  if (host.includes(":")) return !/^[23]/i.test(host) || host.startsWith("::ffff:") || host.startsWith("fc") || host.startsWith("fd") || host.startsWith("2001:db8:") || /^fe[89ab]/i.test(host) || host === "::1" || host === "::";
  if (/^\d{1,3}(?:\.\d{1,3}){3}$/.test(host)) {
    const parts = host.split(".").map(Number);
    if (parts.some((part) => part < 0 || part > 255)) return true;
    return parts[0] === 0 || parts[0] === 10 || parts[0] === 127 || parts[0] >= 224 ||
      (parts[0] === 100 && parts[1] >= 64 && parts[1] <= 127) ||
      (parts[0] === 169 && parts[1] === 254) ||
      (parts[0] === 172 && parts[1] >= 16 && parts[1] <= 31) ||
      (parts[0] === 192 && (parts[1] === 0 || parts[1] === 168)) ||
      (parts[0] === 198 && (parts[1] === 18 || parts[1] === 19 || parts[1] === 51 && parts[2] === 100)) ||
      (parts[0] === 203 && parts[1] === 0 && parts[2] === 113);
  }
  return false;
}

function validTarget(value: string, allowedHttpOrigin: string | null = null): URL {
  let url: URL;
  try { url = new URL(value); } catch (_) { throw new Error("invalid upstream URL"); }
  const allowedHttp = url.protocol === "http:" && !!allowedHttpOrigin && url.origin === allowedHttpOrigin;
  if ((url.protocol !== "https:" && !allowedHttp) || url.username || url.password || isPrivateHost(url.hostname) || url.href.length > 4096) {
    throw new Error("upstream URL rejected");
  }
  return url;
}

async function assertPublicDns(url: URL): Promise<void> {
  const host = url.hostname.replace(/^\[|\]$/g, "").toLowerCase();
  if (host.includes(":") || /^\d{1,3}(?:\.\d{1,3}){3}$/.test(host)) return;
  const controller = new AbortController();
  const timer = setTimeout(() => controller.abort(), 4000);
  let results: PromiseSettledResult<string[]>[] = [];
  try {
    results = await Promise.allSettled([
      Deno.resolveDns(host, "A", { signal: controller.signal }),
      Deno.resolveDns(host, "AAAA", { signal: controller.signal }),
    ]);
  } finally {
    clearTimeout(timer);
  }
  const addresses = results.flatMap((result) => result.status === "fulfilled" ? result.value : []);
  if (!addresses.length || addresses.some((address) => isPrivateHost(address))) throw new Error("upstream DNS address rejected");
}

function base64Url(bytes: Uint8Array): string {
  let binary = "";
  for (let i = 0; i < bytes.length; i++) binary += String.fromCharCode(bytes[i]);
  return btoa(binary).replace(/\+/g, "-").replace(/\//g, "_").replace(/=+$/g, "");
}

function fromBase64Url(value: string): Uint8Array {
  if (!/^[A-Za-z0-9_-]{30,12000}$/.test(value)) throw new Error("invalid token");
  const base64 = value.replace(/-/g, "+").replace(/_/g, "/") + "=".repeat((4 - value.length % 4) % 4);
  const binary = atob(base64);
  const bytes = new Uint8Array(binary.length);
  for (let i = 0; i < binary.length; i++) bytes[i] = binary.charCodeAt(i);
  return bytes;
}

async function cryptoKey(): Promise<CryptoKey> {
  const material = new TextEncoder().encode(getSecretKey() + "|ta3lemy-tv-iptv-token-v1");
  const digest = await crypto.subtle.digest("SHA-256", material);
  return crypto.subtle.importKey("raw", digest, { name: "AES-GCM" }, false, ["encrypt", "decrypt"]);
}

async function seal(payload: ProxyPayload): Promise<string> {
  const iv = crypto.getRandomValues(new Uint8Array(12));
  const encrypted = await crypto.subtle.encrypt({ name: "AES-GCM", iv }, await cryptoKey(), new TextEncoder().encode(JSON.stringify(payload)));
  const combined = new Uint8Array(iv.length + encrypted.byteLength);
  combined.set(iv, 0);
  combined.set(new Uint8Array(encrypted), iv.length);
  return base64Url(combined);
}

async function openToken(token: string): Promise<ProxyPayload> {
  const bytes = fromBase64Url(token);
  if (bytes.length <= 28) throw new Error("short token");
  const iv = bytes.slice(0, 12);
  const encrypted = bytes.slice(12);
  const clear = await crypto.subtle.decrypt({ name: "AES-GCM", iv }, await cryptoKey(), encrypted);
  const payload = JSON.parse(new TextDecoder().decode(clear)) as ProxyPayload;
  if (!payload || !validUuid(String(payload.channel_id || "")) || typeof payload.target_url !== "string" ||
      !["playlist", "resource"].includes(payload.kind) || !Number.isFinite(payload.exp) || payload.exp < Date.now() / 1000 || payload.exp > Date.now() / 1000 + TOKEN_TTL_SECONDS + 60) {
    throw new Error("expired or invalid token");
  }
  let target: URL;
  try { target = new URL(payload.target_url); } catch (_) { throw new Error("invalid token target"); }
  if (target.username || target.password || isPrivateHost(target.hostname) || target.href.length > 4096 || !["https:", "http:"].includes(target.protocol)) {
    throw new Error("invalid token target");
  }
  return payload;
}

async function isChannelActive(admin: ReturnType<typeof getAdminClient>, channelId: string): Promise<boolean> {
  const result = await admin.from("tv_channels").select("id").eq("id", channelId).eq("is_active", true).maybeSingle();
  return !result.error && !!result.data;
}

async function loadChannel(admin: ReturnType<typeof getAdminClient>, channelId: string) {
  if (!validUuid(channelId)) return null;
  const rowResult = await admin.from("tv_iptv_streams").select("source_id,stream_id").eq("channel_id", channelId).maybeSingle();
  if (rowResult.error || !rowResult.data) return null;
  const channelActive = await isChannelActive(admin, channelId);
  if (!channelActive) return null;
  const sourceResult = await admin.from("tv_iptv_sources").select("id,secret_id,is_active").eq("id", rowResult.data.source_id).maybeSingle();
  if (sourceResult.error || !sourceResult.data || sourceResult.data.is_active !== true) return null;
  const secretResult = await admin.rpc("tv_iptv_get_secret", { p_secret_id: sourceResult.data.secret_id });
  if (secretResult.error || typeof secretResult.data !== "string") return null;
  let credentials: Credentials;
  try { credentials = JSON.parse(secretResult.data) as Credentials; } catch (_) { return null; }
  if (!credentials || typeof credentials.server_url !== "string" || typeof credentials.username !== "string" || typeof credentials.password !== "string") return null;
  return { streamId: String(rowResult.data.stream_id), credentials };
}

function httpOriginFor(credentials: Credentials): string | null {
  const server = new URL(credentials.server_url);
  return server.protocol === "http:" ? server.origin : null;
}

function serverStreamUrl(credentials: Credentials, streamId: string): URL {
  const base = new URL(credentials.server_url);
  const allowedHttpOrigin = httpOriginFor(credentials);
  if ((base.protocol !== "https:" && !allowedHttpOrigin) || base.username || base.password || isPrivateHost(base.hostname)) throw new Error("invalid provider server");
  const streamPath = `live/${encodeURIComponent(credentials.username)}/${encodeURIComponent(credentials.password)}/${encodeURIComponent(streamId)}.m3u8`;
  return validTarget(new URL(streamPath, base).href, allowedHttpOrigin);
}

async function fetchSafe(target: URL, request: Request, timeoutMs: number, allowedHttpOrigin: string | null = null): Promise<SafeFetchResult> {
  let current = validTarget(target.href, allowedHttpOrigin);
  const headers = new Headers({ "Accept": "*/*", "User-Agent": "Ta3lemy-TV/1.0" });
  const range = request.headers.get("range");
  if (range && /^bytes=\d*-\d*$/.test(range)) headers.set("Range", range);
  for (let redirects = 0; redirects <= 3; redirects++) {
    const controller = new AbortController();
    const timer = setTimeout(() => controller.abort(), timeoutMs);
    let response: Response;
    try {
      await assertPublicDns(current);
      response = await fetch(current, { method: "GET", headers, signal: controller.signal, redirect: "manual" });
    } catch (error) {
      clearTimeout(timer);
      throw error;
    }
    if (response.status >= 300 && response.status < 400) {
      clearTimeout(timer);
      const location = response.headers.get("location");
      if (!location || redirects === 3) throw new Error("upstream redirect rejected");
      current = validTarget(new URL(location, current).href, allowedHttpOrigin);
      continue;
    }
    let released = false;
    return {
      response,
      release: () => {
        if (released) return;
        released = true;
        clearTimeout(timer);
      },
    };
  }
  throw new Error("too many redirects");
}

function limitedBody(body: ReadableStream<Uint8Array> | null, release: () => void): ReadableStream<Uint8Array> | null {
  if (!body) { release(); return null; }
  const reader = body.getReader();
  let bytesSent = 0;
  return new ReadableStream<Uint8Array>({
    async pull(controller) {
      try {
        const part = await reader.read();
        if (part.done) {
          release();
          controller.close();
          return;
        }
        bytesSent += part.value.byteLength;
        if (bytesSent > MAX_SEGMENT_BYTES) {
          release();
          await reader.cancel("segment exceeds configured size");
          controller.error(new Error("upstream segment too large"));
          return;
        }
        controller.enqueue(part.value);
      } catch (error) {
        release();
        controller.error(error);
      }
    },
    async cancel(reason) {
      release();
      try { await reader.cancel(reason); } catch (_) { /* best-effort upstream cancellation */ }
    },
  });
}

async function readBoundedText(body: ReadableStream<Uint8Array> | null, maxBytes: number): Promise<string> {
  if (!body) return "";
  const reader = body.getReader();
  const decoder = new TextDecoder();
  let bytesRead = 0;
  let text = "";
  try {
    while (true) {
      const part = await reader.read();
      if (part.done) break;
      bytesRead += part.value.byteLength;
      if (bytesRead > maxBytes) {
        try { await reader.cancel("manifest exceeds configured size"); } catch (_) { /* best-effort cancellation */ }
        throw new Error("manifest exceeds configured size");
      }
      text += decoder.decode(part.value, { stream: true });
    }
    return text + decoder.decode();
  } finally {
    reader.releaseLock();
  }
}

function guessKind(url: URL): "playlist" | "resource" {
  return /\.(m3u8|m3u)(?:$)/i.test(url.pathname) ? "playlist" : "resource";
}

async function tokenUrl(channelId: string, targetValue: string, kind: "playlist" | "resource", allowedHttpOrigin: string | null): Promise<string> {
  const target = validTarget(targetValue, allowedHttpOrigin);
  const token = await seal({ channel_id: channelId, target_url: target.href, kind, exp: Math.floor(Date.now() / 1000) + TOKEN_TTL_SECONDS });
  const base = String(Deno.env.get("SUPABASE_URL") || "").replace(/\/$/, "");
  return `${base}/functions/v1/tv-iptv-stream/proxy?token=${encodeURIComponent(token)}`;
}

function countManifestUri(counter: { count: number }): void {
  counter.count += 1;
  if (counter.count > MAX_MANIFEST_URIS) throw new Error("manifest contains too many URIs");
}

async function rewriteManifest(text: string, baseUrl: string, channelId: string, allowedHttpOrigin: string | null): Promise<string> {
  const base = validTarget(baseUrl, allowedHttpOrigin);
  const lines = text.split(/\r?\n/);
  if (lines.length > MAX_MANIFEST_LINES) throw new Error("manifest contains too many lines");
  const counter = { count: 0 };
  const output: string[] = [];
  for (const line of lines) {
    const trimmed = line.trim();
    if (!trimmed) { output.push(line); continue; }
    if (trimmed.startsWith("#")) {
      const rewritten = await replaceUriAttributes(line, base, channelId, counter, allowedHttpOrigin);
      output.push(rewritten);
      continue;
    }
    countManifestUri(counter);
    const target = validTarget(new URL(trimmed, base).href, allowedHttpOrigin);
    output.push(await tokenUrl(channelId, target.href, guessKind(target), allowedHttpOrigin));
  }
  const rewritten = output.join("\n");
  if (new TextEncoder().encode(rewritten).byteLength > MAX_REWRITTEN_MANIFEST_BYTES) {
    throw new Error("rewritten manifest exceeds configured size");
  }
  return rewritten;
}

async function replaceUriAttributes(line: string, base: URL, channelId: string, counter: { count: number }, allowedHttpOrigin: string | null): Promise<string> {
  const pattern = /URI="([^"]+)"/g;
  let result = "";
  let cursor = 0;
  for (const match of line.matchAll(pattern)) {
    const value = match[1];
    if (/^(data:|skd:)/i.test(value)) continue;
    countManifestUri(counter);
    const start = match.index ?? 0;
    const end = start + match[0].length;
    result += line.slice(cursor, start);
    const target = validTarget(new URL(value, base).href, allowedHttpOrigin);
    const replacement = await tokenUrl(channelId, target.href, guessKind(target), allowedHttpOrigin);
    result += `URI="${replacement}"`;
    cursor = end;
  }
  return result ? result + line.slice(cursor) : line;
}

async function serveInitialPlaylist(request: Request, admin: ReturnType<typeof getAdminClient>, channelId: string, origin: string | null): Promise<Response> {
  const loaded = await loadChannel(admin, channelId);
  if (!loaded) return jsonError(404, "القناة غير متاحة.", origin);
  const allowedHttpOrigin = httpOriginFor(loaded.credentials);
  const target = serverStreamUrl(loaded.credentials, loaded.streamId);
  const fetched = await fetchSafe(target, request, 25000, allowedHttpOrigin);
  const upstream = fetched.response;
  if (!upstream.ok) {
    try { await upstream.body?.cancel(); } catch (_) {}
    fetched.release();
    return jsonError(502, "تعذر جلب بث القناة من المزود.", origin);
  }
  const length = Number(upstream.headers.get("content-length") || 0);
  if (length > MAX_MANIFEST_BYTES) {
    try { await upstream.body?.cancel(); } catch (_) {}
    fetched.release();
    return jsonError(502, "أعاد المزود ملفًا أكبر من المتوقع لقائمة HLS.", origin);
  }
  let text = "";
  try { text = await readBoundedText(upstream.body, MAX_MANIFEST_BYTES); } finally { fetched.release(); }
  if (text.length > MAX_MANIFEST_BYTES || !/^\s*#EXTM3U\b/m.test(text)) return jsonError(502, "المزود لم يُرجع قائمة HLS صالحة. تأكدي من دعم صيغة m3u8.", origin);
  const finalUrl = upstream.url || target.href;
  const rewritten = await rewriteManifest(text, finalUrl, channelId, allowedHttpOrigin);
  return new Response(rewritten, {
    status: 200,
    headers: headersFor(origin, { "Content-Type": "application/vnd.apple.mpegurl; charset=utf-8" }),
  });
}

async function serveProxyResource(request: Request, admin: ReturnType<typeof getAdminClient>, token: string, origin: string | null): Promise<Response> {
  let payload: ProxyPayload;
  try { payload = await openToken(token); } catch (_) { return jsonError(403, "انتهت صلاحية رابط البث أو أنه غير صالح.", origin); }
  const loaded = await loadChannel(admin, payload.channel_id);
  if (!loaded) return jsonError(404, "القناة غير متاحة.", origin);
  const allowedHttpOrigin = httpOriginFor(loaded.credentials);
  const target = validTarget(payload.target_url, allowedHttpOrigin);
  const fetched = await fetchSafe(target, request, 30000, allowedHttpOrigin);
  const upstream = fetched.response;
  if (!upstream.ok) {
    try { await upstream.body?.cancel(); } catch (_) {}
    fetched.release();
    return jsonError(502, "تعذر تحميل مقطع القناة.", origin);
  }
  if (payload.kind === "playlist") {
    const length = Number(upstream.headers.get("content-length") || 0);
    if (length > MAX_MANIFEST_BYTES) {
      try { await upstream.body?.cancel(); } catch (_) {}
      fetched.release();
      return jsonError(502, "قائمة HLS أكبر من الحد المسموح.", origin);
    }
    let text = "";
    try { text = await readBoundedText(upstream.body, MAX_MANIFEST_BYTES); } finally { fetched.release(); }
    if (text.length > MAX_MANIFEST_BYTES || !/^\s*#EXTM3U\b/m.test(text)) return jsonError(502, "قائمة HLS الفرعية غير صالحة.", origin);
    const rewritten = await rewriteManifest(text, upstream.url || target.href, payload.channel_id, allowedHttpOrigin);
    return new Response(rewritten, { status: 200, headers: headersFor(origin, { "Content-Type": "application/vnd.apple.mpegurl; charset=utf-8" }) });
  }
  const contentType = upstream.headers.get("content-type") || "application/octet-stream";
  const allowedHeaders: Record<string, string> = { "Content-Type": contentType };
  for (const name of ["accept-ranges", "content-range"]) {
    const value = upstream.headers.get(name);
    if (value) allowedHeaders[name] = value;
  }
  if (Number(upstream.headers.get("content-length") || 0) > MAX_SEGMENT_BYTES) {
    try { await upstream.body?.cancel(); } catch (_) {}
    fetched.release();
    return jsonError(413, "مقطع البث أكبر من الحد المسموح.", origin);
  }
  return new Response(limitedBody(upstream.body, fetched.release), { status: upstream.status, headers: headersFor(origin, allowedHeaders) });
}

Deno.serve(async (request: Request) => {
  const origin = request.headers.get("origin");
  if (origin && !ALLOWED_ORIGINS.has(origin)) return jsonError(403, "المصدر غير مسموح.", origin);
  if (request.method === "OPTIONS") return new Response(null, { status: 204, headers: headersFor(origin) });
  if (request.method !== "GET") return jsonError(405, "طريقة الطلب غير مسموحة.", origin);
  try {
    const admin = getAdminClient();
    const url = new URL(request.url);
    if (url.pathname.endsWith("/proxy")) {
      const token = url.searchParams.get("token") || "";
      if (!token) return jsonError(400, "رابط المقطع ناقص.", origin);
      return await serveProxyResource(request, admin, token, origin);
    }
    const match = url.pathname.match(/\/([0-9a-f-]{36})\.m3u8$/i);
    if (!match || !validUuid(match[1])) return jsonError(404, "القناة غير موجودة.", origin);
    return await serveInitialPlaylist(request, admin, match[1], origin);
  } catch (error) {
    console.error("IPTV stream proxy failed; error details suppressed.");
    return jsonError(502, "تعذر تشغيل بث القناة الآن. تحققي من دعم المزود لصيغة HLS.", origin);
  }
});
