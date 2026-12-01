import { createClient } from "npm:@supabase/supabase-js@2";

const OWNER_USER_ID = "23119cbd-b469-44c3-89f2-f30371fd8024";
const OWNER_EMAIL = "hafezzaza98@gmail.com";
const ALLOWED_ORIGINS = new Set([
  "https://rehanamohamedalasd1234-bot.github.io",
  "https://localhost",
  "http://localhost",
  "capacitor://localhost",
]);
const MAX_CHANNELS = 500;
const MAX_SELECTED = 500;
const HEX = "0123456789abcdef";

type XtreamCredentials = { server_url: string; username: string; password: string };
type XtreamChannel = { stream_id: string; name: string; category: string; category_name: string; logo_url: string | null };
type XtreamScan = { channels: XtreamChannel[]; totalAvailable: number };

function headersFor(origin: string | null) {
  const headers: Record<string, string> = {
    "Access-Control-Allow-Headers": "authorization, apikey, content-type",
    "Access-Control-Allow-Methods": "POST, OPTIONS",
    "Access-Control-Max-Age": "86400",
    "Vary": "Origin",
  };
  if (origin && ALLOWED_ORIGINS.has(origin)) headers["Access-Control-Allow-Origin"] = origin;
  return headers;
}

function jsonResponse(status: number, body: Record<string, unknown>, origin: string | null): Response {
  return new Response(JSON.stringify(body), {
    status,
    headers: { ...headersFor(origin), "Content-Type": "application/json; charset=utf-8", "Cache-Control": "no-store" },
  });
}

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

function bearerToken(request: Request): string {
  const authorization = request.headers.get("authorization") || "";
  if (authorization.slice(0, 7).toLowerCase() !== "bearer ") return "";
  return authorization.slice(7).trim();
}

async function verifyOwner(request: Request, admin: ReturnType<typeof getAdminClient>) {
  const token = bearerToken(request);
  if (!token) throw new Response("Unauthorized", { status: 401 });
  const { data, error } = await admin.auth.getUser(token);
  const user = data && data.user;
  if (error || !user) throw new Response("Unauthorized", { status: 401 });
  if (user.id !== OWNER_USER_ID || user.is_anonymous === true || !user.email_confirmed_at || String(user.email || "").trim().toLowerCase() !== OWNER_EMAIL) {
    throw new Response("Forbidden", { status: 403 });
  }
  return user;
}

function cleanText(value: unknown, maximum: number): string {
  let cleaned = "";
  for (const character of String(value == null ? "" : value)) {
    const code = character.charCodeAt(0);
    cleaned += code <= 31 || code === 127 ? " " : character;
  }
  return cleaned.trim().slice(0, maximum);
}

function isPrivateHost(hostname: string): boolean {
  const host = hostname.toLowerCase().replace(/^\[|\]$/g, "");
  if (!host || host === "localhost" || host.endsWith(".localhost") || host.endsWith(".local") || host.endsWith(".internal")) return true;
  if (host.includes(":")) {
    return !/^[23]/i.test(host) || host.startsWith("::ffff:") || host.startsWith("fc") || host.startsWith("fd") || host.startsWith("2001:db8:") || /^fe[89ab]/i.test(host) || host === "::1" || host === "::";
  }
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

async function assertPublicDns(url: URL): Promise<void> {
  const host = url.hostname.replace(/^\[|\]$/g, "").toLowerCase();
  if (host.includes(":") || /^\d{1,3}(?:\.\d{1,3}){3}$/.test(host)) return;
  const controller = new AbortController();
  const timer = setTimeout(() => controller.abort(), 4000);
  let results: PromiseSettledResult<string[]>[];
  try {
    results = await Promise.allSettled([
      Deno.resolveDns(host, "A", { signal: controller.signal }),
      Deno.resolveDns(host, "AAAA", { signal: controller.signal }),
    ]);
  } finally {
    clearTimeout(timer);
  }
  const addresses = results.flatMap((result) => result.status === "fulfilled" ? result.value : []);
  if (!addresses.length || addresses.some((address) => isPrivateHost(address))) throw new Error("provider DNS address rejected");
}

function normalizeServerUrl(value: unknown, allowInsecureHttp: boolean): string {
  const text = String(value || "").trim();
  if (!text || text.length > 512) throw new Response("أدخلي عنوان خادم صحيحًا يبدأ بـ HTTPS، أو وافقي صراحةً على تجربة HTTP.", { status: 400 });
  let url: URL;
  try { url = new URL(text); } catch (_) { throw new Response("أدخلي عنوان خادم صحيحًا.", { status: 400 }); }
  const secure = url.protocol === "https:";
  const insecureAllowed = url.protocol === "http:" && allowInsecureHttp;
  if ((!secure && !insecureAllowed) || url.username || url.password || url.search || url.hash || isPrivateHost(url.hostname)) {
    throw new Response("يجب أن يكون عنوان المزود عامًا ويستخدم HTTPS، أو تفعيل موافقة HTTP غير المشفّر للتجربة.", { status: 400 });
  }
  if (/\/(?:player_api\.php|get\.php|live)\/?$/i.test(url.pathname)) {
    url.pathname = url.pathname.replace(/\/(?:player_api\.php|get\.php|live)\/?$/i, "/");
  }
  url.pathname = url.pathname.replace(/\/+$/, "") + "/";
  return url.href;
}

function safeLogo(value: unknown): string | null {
  const text = String(value || "").trim();
  if (!text || text.length > 2048) return null;
  try {
    const url = new URL(text);
    if (url.protocol !== "https:" || url.username || url.password) return null;
    return url.href;
  } catch (_) { return null; }
}

function inferCategory(categoryName: string, channelName: string): string {
  const text = (categoryName + " " + channelName).toLowerCase();
  if (/(sport|رياض|كرة|مباراة)/i.test(text)) return "sports";
  if (/(educat|school|learn|تعليم|مدرس|دروس)/i.test(text)) return "education";
  return "custom";
}

function safeStreamId(value: unknown): string {
  const id = String(value == null ? "" : value).trim();
  if (!/^[A-Za-z0-9_-]{1,80}$/.test(id)) return "";
  return id;
}

function credentialsFrom(input: Record<string, unknown>): XtreamCredentials {
  const server_url = normalizeServerUrl(input.server_url, input.allow_insecure_http === true);
  const username = cleanText(input.username, 120);
  const password = String(input.password == null ? "" : input.password);
  if (!username || !password || username.length > 120 || password.length > 300) {
    throw new Response("أدخلي اسم المستخدم وكلمة المرور بشكل صحيح.", { status: 400 });
  }
  return { server_url, username, password };
}

async function fetchXtreamJson(credentials: XtreamCredentials, action: string): Promise<unknown> {
  const apiUrl = new URL("player_api.php", credentials.server_url);
  apiUrl.searchParams.set("username", credentials.username);
  apiUrl.searchParams.set("password", credentials.password);
  apiUrl.searchParams.set("action", action);
  await assertPublicDns(apiUrl);
  const controller = new AbortController();
  const timeout = setTimeout(() => controller.abort(), 18000);
  try {
    const response = await fetch(apiUrl, {
      method: "GET",
      headers: { "Accept": "application/json", "User-Agent": "Ta3lemy-TV/1.0" },
      signal: controller.signal,
      redirect: "manual",
    });
    if (!response.ok || response.status >= 300) throw new Error("provider response unavailable");
    const length = Number(response.headers.get("content-length") || 0);
    if (length > 5 * 1024 * 1024) throw new Error("provider response too large");
    const text = await response.text();
    if (text.length > 5 * 1024 * 1024) throw new Error("provider response too large");
    try { return JSON.parse(text); } catch (_) { throw new Error("provider response is not JSON"); }
  } finally {
    clearTimeout(timeout);
  }
}

async function loadXtreamChannels(credentials: XtreamCredentials): Promise<XtreamScan> {
  const rawChannels = await fetchXtreamJson(credentials, "get_live_streams");
  if (!Array.isArray(rawChannels)) throw new Response("تعذر جلب قائمة القنوات. تأكدي من بيانات الدخول وصيغة Xtream.", { status: 400 });
  let rawCategories: unknown[] = [];
  try {
    const response = await fetchXtreamJson(credentials, "get_live_categories");
    if (Array.isArray(response)) rawCategories = response;
  } catch (_) { /* Category names are optional; channels can still be imported. */ }
  const categoryNames = new Map<string, string>();
  for (const item of rawCategories) {
    if (!item || typeof item !== "object") continue;
    const row = item as Record<string, unknown>;
    const id = String(row.category_id || "");
    const name = cleanText(row.category_name, 80);
    if (id && name) categoryNames.set(id, name);
  }
  const result: XtreamChannel[] = [];
  for (const item of rawChannels) {
    if (!item || typeof item !== "object") continue;
    const row = item as Record<string, unknown>;
    const streamId = safeStreamId(row.stream_id);
    const name = cleanText(row.name, 100);
    if (!streamId || !name) continue;
    const categoryName = categoryNames.get(String(row.category_id || "")) || "";
    result.push({
      stream_id: streamId,
      name,
      category_name: categoryName,
      category: inferCategory(categoryName, name),
      logo_url: safeLogo(row.stream_icon),
    });
    if (result.length >= MAX_CHANNELS) break;
  }
  return { channels: result, totalAvailable: rawChannels.length };
}

function validUuid(value: string): boolean {
  const parts = value.split("-");
  if (parts.length !== 5 || parts[0].length !== 8 || parts[1].length !== 4 || parts[2].length !== 4 || parts[3].length !== 4 || parts[4].length !== 12) return false;
  if (!parts.every((part) => Array.from(part.toLowerCase()).every((character) => HEX.includes(character)))) return false;
  return "12345".includes(value[14]) && "89ab".includes(value[19].toLowerCase());
}

async function cleanupSource(admin: ReturnType<typeof getAdminClient>, ownerId: string, sourceId: string, secretId: string, channelIds: string[]) {
  try {
    if (sourceId) {
      const result = await admin.rpc("tv_iptv_delete_source", {
        p_source_id: sourceId,
        p_owner_id: ownerId,
        p_extra_channel_ids: channelIds,
      });
      if (result.error) console.error("IPTV import cleanup failed; error details suppressed.");
      return;
    }
    if (channelIds.length) await admin.from("tv_channels").delete().in("id", channelIds);
    if (secretId) {
      const result = await admin.rpc("tv_iptv_delete_secret", { p_secret_id: secretId });
      if (result.error) console.error("IPTV secret cleanup failed; error details suppressed.");
    }
  } catch (_) {
    console.error("IPTV import cleanup failed; error details suppressed.");
  }
}

async function addXtreamSource(admin: ReturnType<typeof getAdminClient>, owner: { id: string }, input: Record<string, unknown>) {
  const credentials = credentialsFrom(input);
  const label = cleanText(input.label, 80);
  if (label.length < 1) throw new Response("اكتبي اسمًا لهذا الاشتراك.", { status: 400 });
  const selected = Array.isArray(input.selected) ? input.selected : [];
  if (!selected.length || selected.length > MAX_SELECTED) throw new Response("اختاري قناة واحدة على الأقل، وبحد أقصى 500 قناة في العملية الواحدة.", { status: 400 });
  const scan = await loadXtreamChannels(credentials);
  const available = scan.channels;
  const byId = new Map(available.map((channel) => [channel.stream_id, channel]));
  const chosenIds = Array.from(new Set(selected.map((item: unknown) => safeStreamId(item)))).filter((id) => byId.has(id));
  if (!chosenIds.length) throw new Response("لم يتم اختيار قنوات صالحة من القائمة الحالية.", { status: 400 });
  const categories: Record<string, string> = { sports: "sports", education: "education", custom: "custom" };
  const channelIds: string[] = [];
  let secretId = "";
  let sourceId = "";
  try {
    const storedSecret = await admin.rpc("tv_iptv_store_secret", {
      p_secret: JSON.stringify(credentials),
      p_secret_id: null,
    });
    if (storedSecret.error || !storedSecret.data) throw new Error("vault storage failed");
    secretId = String(storedSecret.data);
    const insertedSource = await admin.from("tv_iptv_sources").insert({
      label,
      secret_id: secretId,
      created_by: owner.id,
      is_active: true,
    }).select("id,label").single();
    if (insertedSource.error || !insertedSource.data) throw new Error("source insert failed");
    sourceId = String(insertedSource.data.id);

    const supabaseUrl = String(Deno.env.get("SUPABASE_URL") || "").replace(/\/$/, "");
    if (!supabaseUrl) throw new Error("server config unavailable");
    const channelRows = chosenIds.map((streamId, index) => {
      const channel = byId.get(streamId)!;
      const id = crypto.randomUUID();
      channelIds.push(id);
      return {
        id,
        name: channel.name,
        category: categories[channel.category] || "custom",
        behavior: "hls",
        watch_url: `${supabaseUrl}/functions/v1/tv-iptv-stream/${id}.m3u8`,
        logo_url: channel.logo_url,
        description: channel.category_name ? `قناة من باقة ${channel.category_name} — تشغيل HLS عبر اتصال المنصة.` : "قناة Xtream مضافة من لوحة المالك — تشغيل HLS عبر اتصال المنصة.",
        sort_order: 1000 + index,
        is_active: true,
        created_by: owner.id,
      };
    });
    const insertedChannels = await admin.from("tv_channels").insert(channelRows).select("id");
    if (insertedChannels.error) throw new Error("channel insert failed");
    const mappings = chosenIds.map((streamId, index) => ({ channel_id: channelIds[index], source_id: sourceId, stream_id: streamId }));
    const insertedMappings = await admin.from("tv_iptv_streams").insert(mappings);
    if (insertedMappings.error) throw new Error("stream mapping insert failed");
    return { source: { id: sourceId, label }, imported: channelIds.length };
  } catch (error) {
    await cleanupSource(admin, owner.id, sourceId, secretId, channelIds);
    console.error("Xtream import failed; error details suppressed.");
    throw new Response("تعذر حفظ القنوات الآن. لم تُعرض بيانات الدخول في قائمة القنوات.", { status: 500 });
  }
}

async function listSources(admin: ReturnType<typeof getAdminClient>, ownerId: string) {
  const result = await admin.from("tv_iptv_sources")
    .select("id,label,created_at")
    .eq("created_by", ownerId)
    .eq("is_active", true)
    .order("created_at", { ascending: false })
    .limit(50);
  if (result.error) throw result.error;
  const sources = Array.isArray(result.data) ? result.data : [];
  if (!sources.length) return [];
  const counts = new Map<string, number>();
  const sourceIds = sources.map((source: Record<string, unknown>) => source.id);
  for (let offset = 0; ; offset += 1000) {
    const mappingResult = await admin.from("tv_iptv_streams")
      .select("source_id,channel_id")
      .in("source_id", sourceIds)
      .order("source_id", { ascending: true })
      .order("channel_id", { ascending: true })
      .range(offset, offset + 999);
    if (mappingResult.error) throw mappingResult.error;
    const rows = mappingResult.data || [];
    for (const row of rows) counts.set(String(row.source_id), (counts.get(String(row.source_id)) || 0) + 1);
    if (rows.length < 1000) break;
  }
  return sources.map((source: Record<string, unknown>) => ({
    id: source.id,
    label: source.label,
    created_at: source.created_at,
    channel_count: counts.get(String(source.id)) || 0,
  }));
}

async function deleteSource(admin: ReturnType<typeof getAdminClient>, ownerId: string, value: unknown) {
  const sourceId = String(value || "");
  if (!validUuid(sourceId)) throw new Response("معرّف المصدر غير صالح.", { status: 400 });
  const sourceResult = await admin.from("tv_iptv_sources")
    .select("id")
    .eq("id", sourceId)
    .eq("created_by", ownerId)
    .maybeSingle();
  if (sourceResult.error) throw sourceResult.error;
  if (!sourceResult.data) throw new Response("هذا الاشتراك غير موجود.", { status: 404 });
  const removal = await admin.rpc("tv_iptv_delete_source", { p_source_id: sourceId, p_owner_id: ownerId });
  if (removal.error) throw removal.error;
  const result = removal.data as Record<string, unknown> | null;
  if (!result || result.deleted !== true) throw new Response("هذا الاشتراك غير موجود.", { status: 404 });
  return { deleted: true, channels_removed: Number(result.channels_removed || 0) };
}

Deno.serve(async (request: Request) => {
  const origin = request.headers.get("origin");
  if (origin && !ALLOWED_ORIGINS.has(origin)) return jsonResponse(403, { error: "Origin not allowed" }, origin);
  if (request.method === "OPTIONS") return new Response(null, { status: 204, headers: headersFor(origin) });
  if (request.method !== "POST") return jsonResponse(405, { error: "Method not allowed" }, origin);
  try {
    const text = await request.text();
    if (text.length > 512 * 1024) return jsonResponse(413, { error: "Request too large" }, origin);
    let input: Record<string, unknown>;
    try { input = JSON.parse(text); } catch (_) { return jsonResponse(400, { error: "Invalid JSON" }, origin); }
    const admin = getAdminClient();
    const owner = await verifyOwner(request, admin);
    const action = String(input.action || "");
    if (action === "xtream_scan") {
      const credentials = credentialsFrom(input);
      const scan = await loadXtreamChannels(credentials);
      return jsonResponse(200, { ok: true, data: { channels: scan.channels, truncated: scan.totalAvailable > scan.channels.length, total_available: scan.totalAvailable } }, origin);
    }
    if (action === "xtream_import") {
      const data = await addXtreamSource(admin, owner, input);
      return jsonResponse(200, { ok: true, data }, origin);
    }
    if (action === "xtream_list_sources") {
      const sources = await listSources(admin, owner.id);
      return jsonResponse(200, { ok: true, data: { sources } }, origin);
    }
    if (action === "xtream_delete_source") {
      const data = await deleteSource(admin, owner.id, input.source_id);
      return jsonResponse(200, { ok: true, data }, origin);
    }
    return jsonResponse(400, { error: "Unknown action" }, origin);
  } catch (error) {
    if (error instanceof Response) {
      const status = error.status;
      let message = "بيانات الدخول أو العملية غير صالحة.";
      try { message = (await error.text()) || message; } catch (_) { /* retain safe fallback */ }
      return jsonResponse(status, { error: status === 403 ? "هذا الحساب ليس بريد المالك المعتمد." : status === 401 ? "سجّلي الدخول ببريد المالك المعتمد." : message }, origin);
    }
    console.error("Xtream admin request failed; error details suppressed.");
    return jsonResponse(500, { error: "تعذر الاتصال بخدمة Xtream الآمنة." }, origin);
  }
});
