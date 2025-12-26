// AdminPage.jsx
import React, { useEffect, useMemo, useState } from "react";
import { useNavigate } from "react-router-dom";
import ContestApi from "./contestApi"; // <-- make sure path is correct
import "./contest.css";

const API_BASE = import.meta.env.VITE_API_BASE || "http://localhost:7860";

function toImageSrc(url) {
  if (!url) return "";
  if (/^https?:\/\//i.test(url)) return url;
  return `${API_BASE}${url.startsWith("/uploads/") ? url : "/uploads/" + url}`;
}

export default function AdminPage() {
  const navigate = useNavigate();

  // Guard: require session flag
  useEffect(() => {
    const ok = sessionStorage.getItem("contest_admin_session") === "1";
    if (!ok) navigate("/contest", { replace: true });
  }, [navigate]);

  const [entries, setEntries] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");

  // Winner state
  const [winnerId, setWinnerId] = useState("");

  // Fetch entries from backend
  useEffect(() => {
    async function fetchEntries() {
      try {
        setLoading(true);
        const userId = ContestApi.getOrCreateUserId(); // admin can reuse local userId
        const list = await ContestApi.listMyEntries(userId, "All", "", "new");
        setEntries(list || []);
        setError("");
      } catch (err) {
        console.error("Failed to load entries:", err);
        setError("Failed to load entries");
      } finally {
        setLoading(false);
      }
    }
    fetchEntries();
  }, []);

  // Fetch current winner
  useEffect(() => {
    async function fetchWinner() {
      try {
        const current = await ContestApi.getCurrentWinner();
        if (current?.winnerEntryId) setWinnerId(String(current.winnerEntryId));
      } catch (err) {
        console.warn("No current winner:", err);
      }
    }
    fetchWinner();
  }, []);

  // sorting/filtering
  const [query, setQuery] = useState("");
  const [sortBy, setSortBy] = useState("new");
  const filtered = useMemo(() => {
    let list = entries;
    if (query.trim()) {
      const q = query.toLowerCase();
      list = list.filter(
        (e) =>
          (e.name || "anonymous").toLowerCase().includes(q) ||
          (e.text || "").toLowerCase().includes(q) ||
          (e.category || "").toLowerCase().includes(q)
      );
    }
    list = [...list].sort((a, b) => {
      const ai = eHasImage(a) ? 0 : 1;
      const bi = eHasImage(b) ? 0 : 1;
      if (ai !== bi) return ai - bi;
      if (sortBy === "top") return (b.likes || 0) - (a.likes || 0);
      return new Date(b.createdAt) - new Date(a.createdAt);
    });
    return list;
  }, [entries, query, sortBy]);

  // helpers
  function eHasImage(e) {
    return e.imageUrl && e.imageUrl.trim() !== "";
  }

  // actions
  const like = async (id) => {
    try {
      const userId = ContestApi.getOrCreateUserId();
      const res = await ContestApi.toggleLike(id, userId);
      setEntries((prev) =>
        prev.map((e) => (e.id === id ? { ...e, likes: res.likes } : e))
      );
    } catch (err) {
      console.error("Like failed:", err);
    }
  };

  const pickWinner = async (id) => {
    try {
      const weekStart = new Date().toISOString().split("T")[0]; // YYYY-MM-DD
      const adminHash = sessionStorage.getItem("contest_admin_hash") || ""; // set somewhere
      await ContestApi.upsertWinner({
        adminHash,
        weekStart,
        winnerEntryId: id,
      });
      setWinnerId(String(id));
    } catch (err) {
      console.error("Pick winner failed:", err);
    }
  };

  const clearWinner = () => setWinnerId("");

  const exportJson = () => {
    const blob = new Blob([JSON.stringify(entries, null, 2)], {
      type: "application/json",
    });
    const url = URL.createObjectURL(blob);
    const a = document.createElement("a");
    a.download = "contest-entries.json";
    a.href = url;
    a.click();
    URL.revokeObjectURL(url);
  };

  const importJson = (file) => {
    const reader = new FileReader();
    reader.onload = () => {
      try {
        const parsed = JSON.parse(reader.result);
        if (Array.isArray(parsed)) setEntries(parsed);
      } catch {}
    };
    reader.readAsText(file);
  };

  return (
    <div className="contest-wrapper">
      <div className="contest-header">
        <h1>Admin — Contest</h1>
        <p>Review entries, like images, and pick a winner.</p>

        <div className="admin-toggle">
          <button className="flat" onClick={() => navigate("/contest")}>
            Back to Contest
          </button>
          <button className="flat" onClick={exportJson}>
            Export JSON
          </button>
          <label className="flat upload">
            Import JSON
            <input
              type="file"
              accept="application/json"
              onChange={(e) =>
                e.target.files?.[0] && importJson(e.target.files[0])
              }
            />
          </label>
        </div>

        <div
          style={{ marginTop: 8, display: "flex", gap: 8, alignItems: "center" }}
        >
          <input
            className="search"
            placeholder="Search by name, text, category…"
            value={query}
            onChange={(e) => setQuery(e.target.value)}
          />
          <label className="sort">
            Sort:
            <select value={sortBy} onChange={(e) => setSortBy(e.target.value)}>
              <option value="new">Newest</option>
              <option value="top">Top</option>
            </select>
          </label>
        </div>
      </div>

      <div className="contest-entries">
        <h2>Admin Feed</h2>
        {loading && <p>Loading…</p>}
        {error && <p className="error">{error}</p>}
        {!loading && !error && filtered.length === 0 && <p>No entries.</p>}

        {filtered.map((e) => {
          const isWinner = String(winnerId) === String(e.id);
          return (
            <div
              key={e.id}
              className={`contest-entry${isWinner ? " winner" : ""}${
                e.reviewed ? " reviewed" : ""
              }`}
              style={isWinner ? { outline: "2px solid #ffd36f" } : undefined}
            >
              <div className="entry-top">
                <span className="chip">{e.category}</span>
                <span className="dot">•</span>
                <strong>{e.userId || "Anonymous"}</strong>
                <span className="dot">•</span>
                <time title={new Date(e.createdAt).toLocaleString()}>
                  {new Date(e.createdAt).toLocaleDateString()}
                </time>
              </div>

              {eHasImage(e) && (
                <div className="entry-media">
                  <img src={toImageSrc(e.imageUrl)} alt="submission" />
                </div>
              )}

              {e.text && <div className="entry-text">{e.text}</div>}

              <div className="entry-actions">
                <button
                  className="like"
                  onClick={() => like(e.id)}
                  title="Like"
                >
                  ❤️ {e.likes || 0}
                </button>

                {isWinner ? (
                  <button className="pick-winner active" onClick={clearWinner}>
                    Winner ✓ (Clear)
                  </button>
                ) : (
                  <button
                    className="pick-winner"
                    onClick={() => pickWinner(e.id)}
                  >
                    Pick as Winner
                  </button>
                )}

                <label className="review">
                  <input
                    type="checkbox"
                    checked={!!e.reviewed}
                    onChange={(ev) =>
                      setEntries((prev) =>
                        prev.map((x) =>
                          x.id === e.id ? { ...x, reviewed: ev.target.checked } : x
                        )
                      )
                    }
                  />
                  Reviewed
                </label>
              </div>
            </div>
          );
        })}
      </div>

      {winnerId && (
        <div className="contest-winner-banner">
          <div className="confetti" aria-hidden="true">🎊</div>
          <div className="confetti" aria-hidden="true">🎉</div>
          🎉 Winner selected:{" "}
          <b>{entries.find((x) => String(x.id) === String(winnerId))?.text || "Image entry"}</b> 🏆
        </div>
      )}
    </div>
  );
}
