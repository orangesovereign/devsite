const config = window.SOVEREIGN_SUPABASE || {};
export const supabaseUrl = (config.url || "").replace(/\/$/, "");
export const publicKey = config.publicKey || config.publishableKey || config.anonKey || "";
export const isSupabaseConfigured = Boolean(supabaseUrl && publicKey);
export const configuredMessage = "Supabase is not configured yet. Add the project URL and public key in supabase-config.js.";

export function escapeHTML(value = "") {
  return String(value).replace(/[&<>"']/g, char => ({"&":"&amp;","<":"&lt;",">":"&gt;",'"':"&quot;", "'":"&#39;"}[char]));
}

export async function request(tableOrPath, {method="GET", query="", body, token, prefer} = {}) {
  if (!isSupabaseConfigured) throw new Error(configuredMessage);
  const path = tableOrPath.startsWith("/") ? tableOrPath : `/rest/v1/${tableOrPath}`;
  const headers = {apikey: publicKey, "Content-Type": "application/json"};
  if (token) headers.Authorization = `Bearer ${token}`;
  else if (!publicKey.startsWith("sb_publishable_")) headers.Authorization = `Bearer ${publicKey}`;
  if (prefer) headers.Prefer = prefer;
  const response = await fetch(`${supabaseUrl}${path}${query ? `?${query}` : ""}`, {
    method, headers,
    ...(body === undefined ? {} : {body: JSON.stringify(body)})
  });
  const text = await response.text();
  let data = null;
  try { data = text ? JSON.parse(text) : null; } catch { data = text; }
  if (!response.ok) throw new Error(data?.message || data?.msg || `Supabase request failed (${response.status}).`);
  return data;
}

export async function authRequest(path, {method="POST", body, token} = {}) {
  if (!isSupabaseConfigured) throw new Error(configuredMessage);
  const headers = {apikey: publicKey, "Content-Type": "application/json"};
  if (token) headers.Authorization = `Bearer ${token}`;
  const response = await fetch(`${supabaseUrl}/auth/v1${path}`, {
    method, headers,
    ...(body === undefined ? {} : {body: JSON.stringify(body)})
  });
  const text = await response.text();
  let data = null;
  try { data = text ? JSON.parse(text) : null; } catch { data = text; }
  if (!response.ok) throw new Error(data?.msg || data?.message || "Sign-in failed. Check your email and password.");
  return data;
}

export function queryString(values) {
  return new URLSearchParams(values).toString();
}

