// src/api.js

// Prefer relative base in dev (so Vite proxy handles CORS). In prod, set VITE_API_BASE.
const RAW_BASE = (import.meta.env?.VITE_API_BASE ?? "").trim();
const API_BASE =
  RAW_BASE === "" && import.meta.env?.DEV ? "" : RAW_BASE.replace(/\/+$/, "");

// Join base + path safely
function joinUrl(base, path) {
  if (!path) return base || "/";
  if (!base) return path.startsWith("/") ? path : `/${path}`;
  return `${base}${path.startsWith("/") ? "" : "/"}${path}`;
}

// Small helper to see if we're going cross-origin
function getOrigin(u) {
  try {
    return new URL(u, window.location.origin).origin;
  } catch {
    return window.location.origin;
  }
}

/**
 * apiFetch(path, options?)
 * - In dev with no VITE_API_BASE, calls relative URLs (uses Vite proxy, no CORS).
 * - If VITE_API_BASE points to another origin, automatically uses credentials:'include' only then.
 * - Automatically parses JSON; falls back to text (good for /chat which is text/plain).
 * - Skips setting Content-Type for FormData.
 */
export async function apiFetch(
  path,
  {
    method = "GET",
    body,
    headers = {},
    signal,
    credentials, // optional override: 'omit' | 'same-origin' | 'include'
  } = {}
) {
  const url = joinUrl(API_BASE, path);

  // Decide credentials policy:
  // - Caller wins if provided
  // - Else: include only when cross-origin; same-origin otherwise
  const reqOrigin = getOrigin(url);
  const isCrossOrigin = reqOrigin !== window.location.origin;
  const creds = credentials ?? (isCrossOrigin ? "include" : "same-origin");

  // Build headers; avoid setting Content-Type for FormData (browser sets boundary)
  const isFormData = typeof FormData !== "undefined" && body instanceof FormData;
  const finalHeaders = isFormData
    ? headers
    : { "Content-Type": "application/json", ...headers };

  let fetchBody = body;
  if (!isFormData && body !== undefined && typeof body !== "string") {
    // JSON-encode non-string bodies (unless FormData)
    fetchBody = JSON.stringify(body);
  }

  let res;
  try {
    res = await fetch(url, {
      method,
      credentials: creds,
      headers: finalHeaders,
      body: fetchBody,
      signal,
    });
  } catch (err) {
    // Network/TCP errors (e.g., server down / wrong port)
    throw new Error(`Network error for ${url}: ${err?.message || String(err)}`);
  }

  // Try to parse response
  const ct = (res.headers.get("content-type") || "").toLowerCase();
  let data;
  try {
    if (ct.includes("application/json")) {
      data = await res.json();
    } else if (res.status !== 204) {
      data = await res.text();
    }
  } catch {
    // swallow parse errors; we'll handle status below
  }

  if (!res.ok) {
    // Prefer structured error if present, else raw text, else status
    const msg =
      (data && (data.message || data.error)) ||
      (typeof data === "string" && data) ||
      `HTTP ${res.status}`;
    throw new Error(msg);
  }

  return data ?? null; // support 204 No Content
}
