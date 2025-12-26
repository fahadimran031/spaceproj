// contestApi.js — API layer only
const BASE = import.meta.env.VITE_API_BASE || "";
const API_ROOT = `${BASE}/api/contest`;

/* ---------- util ---------- */
function toQuery(params = {}) {
  const u = new URLSearchParams();
  Object.entries(params).forEach(([k, v]) => {
    if (v !== undefined && v !== null && v !== "") u.set(k, String(v));
  });
  return u;
}

async function handle(res) {
  const ct = res.headers.get("content-type") || "";
  const isJson = ct.includes("application/json");
  const data = isJson ? await res.json() : await res.text();

  if (!res.ok) {
    const msg =
      (isJson && (data?.error || data?.message)) ||
      (typeof data === "string" && data) ||
      `HTTP ${res.status}`;
    throw new Error(msg);
  }
  return data;
}

/* ---------- API ---------- */
const ContestApi = {
  /* stable per-browser user id */
  getOrCreateUserId() {
    let id = localStorage.getItem("contest_user_id");
    if (!id) {
      id = crypto.randomUUID();
      localStorage.setItem("contest_user_id", id);
    }
    return id;
  },

  async createEntry({ userId, category, text, imageUrl }) {
    const body = toQuery({ userId, category, text, imageUrl });
    const res = await fetch(`${API_ROOT}/entries`, {
      method: "POST",
      credentials: "include",
      headers: { "Content-Type": "application/x-www-form-urlencoded;charset=UTF-8" },
      body: body.toString(),
    });
    return handle(res);
  },

  async listMyEntries(userId, category = "All", search = "", sort = "new") {
    const qs = toQuery({ userId, category, search, sort });
    const res = await fetch(`${API_ROOT}/entries?${qs}`, {
      credentials: "include",
    });
    return handle(res);
  },

  async toggleLike(entryId, userId) {
    const res = await fetch(
      `${API_ROOT}/entries/${entryId}/like-toggle?${toQuery({ userId })}`,
      { method: "POST", credentials: "include" }
    );
    const data = await handle(res);
    return { likes: Number(data?.likes ?? data ?? 0) };
  },

  async uploadImage(file) {
    if (!file) return "";
    const fd = new FormData();
    fd.append("file", file);
    const res = await fetch(`${API_ROOT}/upload`, {
      method: "POST",
      credentials: "include",
      body: fd,
    });
    const data = await handle(res);
    if (typeof data === "string") return data;
    if (data?.url) return data.url;
    throw new Error("Upload did not return a URL");
  },

  async getCurrentWinner() {
    const res = await fetch(`${API_ROOT}/winners/current`, {
      credentials: "include",
    });
    return handle(res);
  },

  async listWinners() {
    const res = await fetch(`${API_ROOT}/winners`, {
      credentials: "include",
    });
    return handle(res);
  },

  async upsertWinner({ adminHash, weekStart, winnerEntryId, runnerUp1EntryId, runnerUp2EntryId }) {
    const body = toQuery({
      weekStart,
      winnerEntryId,
      runnerUp1EntryId,
      runnerUp2EntryId,
    }).toString();

    const res = await fetch(`${API_ROOT}/winners`, {
      method: "POST",
      credentials: "include",
      headers: {
        "Content-Type": "application/x-www-form-urlencoded;charset=UTF-8",
        "X-Admin-Hash": adminHash,
      },
      body,
    });
    return handle(res);
  },
};

export default ContestApi;
