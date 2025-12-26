// ContestPage.jsx
import React, { useEffect, useMemo, useRef, useState } from "react";
import { useNavigate } from "react-router-dom";
import ContestApi from "./contestApi";
 // <-- adjust path if needed
import "./contest.css";

const MAX_LEN = 400;
const MAX_PER_HOUR = 5;
const CATEGORIES = ["Art", "Meme", "Fact", "Poem", "Other"];
const BADGES = [
  "Galaxy Brain",
  "Cosmic Artist",
  "Solar Snacker",
  "Nebula Noodler",
  "Rocket Rookie",
  "Saturn Stylist",
];

/**
 * Admin password SHA-256 (example is "cosmex2025!")
 * Replace ADMIN_PW_HASH with your own hash.
 */
const ADMIN_PW_HASH =
  "d95af91c4c1b77fb285d0b6edc73b6763f6125032fc5b23a9c4cbfc54784b022";

/* ---------- helpers ---------- */

// simple, stable badge picker by entry id
function badgeFor(id) {
  const s = String(id);
  let h = 0;
  for (let i = 0; i < s.length; i++) h = (h * 31 + s.charCodeAt(i)) >>> 0;
  return BADGES[h % BADGES.length];
}

async function sha256(str) {
  const enc = new TextEncoder().encode(str);
  const buf = await crypto.subtle.digest("SHA-256", enc);
  return [...new Uint8Array(buf)].map((b) => b.toString(16).padStart(2, "0")).join("");
}

function now() { return Date.now(); }
function hoursAgo(ms) { return (Date.now() - ms) / 36e5; }

// preview helper – compress to data URL for client-side preview only
async function fileToCompressedDataUrl(file, MAX_DIM = 1280, QUALITY = 0.7) {
  const dataUrl = await new Promise((resolve, reject) => {
    const fr = new FileReader();
    fr.onload = () => resolve(fr.result);
    fr.onerror = reject;
    fr.readAsDataURL(file);
  });
  if (!/^data:image\//i.test(dataUrl)) return dataUrl;

  const img = await new Promise((resolve, reject) => {
    const i = new Image();
    i.onload = () => resolve(i);
    i.onerror = reject;
    i.src = dataUrl;
  });

  const { width, height } = img;
  const scale = Math.min(1, MAX_DIM / Math.max(width, height));
  const targetW = Math.round(width * scale);
  const targetH = Math.round(height * scale);

  const canvas = document.createElement("canvas");
  canvas.width = targetW; canvas.height = targetH;
  const ctx = canvas.getContext("2d");
  ctx.drawImage(img, 0, 0, targetW, targetH);

  const mime = (file?.type || "").toLowerCase().includes("png") ? "image/png" : "image/jpeg";
  return canvas.toDataURL(mime, QUALITY);
}

/* ---------- component ---------- */

export default function ContestPage() {
  const navigate = useNavigate();
const myUserId = ContestApi.getOrCreateUserId();

  // entries from server (already filtered to "me")
  const [entries, setEntries] = useState([]);
  const [loading, setLoading] = useState(true);

  // per-browser highlight of likes (UI only)
  const [likedIds, setLikedIds] = useState(() => {
    try {
      const raw = localStorage.getItem("contest_liked_ids");
      return raw ? new Set(JSON.parse(raw)) : new Set();
    } catch { return new Set(); }
  });
  useEffect(() => {
    try { localStorage.setItem("contest_liked_ids", JSON.stringify([...likedIds])); } catch {}
  }, [likedIds]);

  // weekly winner (from backend)
  const [currentWinner, setCurrentWinner] = useState(null);

  // form
  const [entry, setEntry] = useState("");
  const [category, setCategory] = useState("Fact");
  const [agree, setAgree] = useState(false);
  const [imageFile, setImageFile] = useState(null);
  const [imageUrl, setImageUrl] = useState(""); // preview
  const [charLeft, setCharLeft] = useState(MAX_LEN);
  const [errorMsg, setErrorMsg] = useState("");

  // UX
  const [sortBy, setSortBy] = useState("new"); // 'new' | 'top'
  const [query, setQuery] = useState("");
  const [filterCat, setFilterCat] = useState("All");
  const [copiedId, setCopiedId] = useState(null);
  const [throttle, setThrottle] = useState(() => {
    try {
      const raw = localStorage.getItem("contest_throttle");
      return raw ? JSON.parse(raw) : [];
    } catch { return []; }
  });
  useEffect(() => {
    try { localStorage.setItem("contest_throttle", JSON.stringify(throttle)); } catch {}
  }, [throttle]);

  // preview image (client-side)
  useEffect(() => {
    let cancelled = false;
    (async () => {
      setErrorMsg("");
      if (!imageFile) { setImageUrl(""); return; }
      try {
        const dataUrl = await fileToCompressedDataUrl(imageFile, 1280, 0.7);
        if (!cancelled) setImageUrl(dataUrl);
      } catch {
        if (!cancelled) {
          setImageUrl("");
          setErrorMsg("Couldn't read the image. Please try a different file.");
        }
      }
    })();
    return () => { cancelled = true; };
  }, [imageFile]);

  // live char count + Ctrl/⌘+Enter submit
  useEffect(() => { setCharLeft(Math.max(0, MAX_LEN - entry.length)); }, [entry]);
  const textareaRef = useRef(null);
  useEffect(() => {
    const el = textareaRef.current;
    if (!el) return;
    const onKey = (e) => {
      const mod = e.ctrlKey || e.metaKey;
      if (mod && e.key === "Enter") {
        e.preventDefault();
        if (agree && (entry.trim() || imageUrl)) handleSubmit(new Event("submit"));
      }
    };
    el.addEventListener("keydown", onKey);
    return () => el.removeEventListener("keydown", onKey);
  }, [agree, entry, imageUrl]);

  // drag & drop image
  const dropRef = useRef(null);
  useEffect(() => {
    const el = dropRef.current;
    if (!el) return;
    const prevent = (e) => { e.preventDefault(); e.stopPropagation(); };
    const onDrop = (e) => {
      prevent(e);
      const f = e.dataTransfer?.files?.[0];
      if (f) setImageFile(f);
    };
    ["dragenter","dragover","dragleave","drop"].forEach(evt => el.addEventListener(evt, prevent));
    el.addEventListener("drop", onDrop);
    return () => {
      ["dragenter","dragover","dragleave","drop"].forEach(evt => el.removeEventListener(evt, prevent));
      el.removeEventListener("drop", onDrop);
    };
  }, []);

  // fetch entries from backend (server already filters/sorts)
  const fetchEntries = async () => {
    setLoading(true);
    try {
      const list = await ContestApi.listMyEntries(myUserId, filterCat, query, sortBy);
      // normalize + attach visual badge
      const normalized = (list || []).map((e) => ({
        id: e.id,
        userId: e.userId,
        category: e.category,
        text: e.text || "",
        imageUrl: e.imageUrl || "",
        reviewed: !!e.reviewed,
        likes: e.likes || 0,
        createdAt: e.createdAt, // ISO string
        badge: badgeFor(e.id),
      }));
      setEntries(normalized);
    } catch (err) {
      console.error(err);
      setErrorMsg(typeof err?.message === "string" ? err.message : "Failed to load entries.");
    } finally {
      setLoading(false);
    }
  };

  // initial + whenever filters change
  useEffect(() => { fetchEntries(); /* eslint-disable-next-line */ }, [myUserId, filterCat, query, sortBy]);

  // fetch current weekly winner (banner)
  useEffect(() => {
    (async () => {
      try { setCurrentWinner(await ContestApi.getCurrentWinner()); }
      catch { /* ignore */ }
    })();
  }, []);

  // submit (server-side + local throttle)
  const handleSubmit = async (e) => {
    if (e?.preventDefault) e.preventDefault();
    setErrorMsg("");

    if (!agree) return;
    if (!entry.trim() && !imageUrl.trim()) return;

    // anti-spam: 5 entries/hour per browser (server has its own too)
    const recent = throttle.filter((t) => hoursAgo(t) < 1);
    if (recent.length >= MAX_PER_HOUR) {
      alert(`Slow down! You can submit up to ${MAX_PER_HOUR} entries per hour.`);
      return;
    }

    try {
      // 1) upload image if provided
      let imageUrlOnServer = "";
      if (imageFile) {
        imageUrlOnServer = await ContestApi.uploadImage(imageFile);
      }

      // 2) create entry on server
      const created = await ContestApi.createEntry({
        userId: myUserId,
        category,
        text: entry.trim(),
        imageUrl: imageUrlOnServer || "",
      });

      // 3) update UI
      const newNormalized = {
        id: created.id,
        userId: created.userId,
        category: created.category,
        text: created.text || "",
        imageUrl: created.imageUrl || "",
        reviewed: !!created.reviewed,
        likes: created.likes || 0,
        createdAt: created.createdAt,
        badge: badgeFor(created.id),
      };
      setEntries((prev) => [newNormalized, ...prev]);
      setThrottle([...recent, now()]);

      // reset
      setEntry("");
      setImageFile(null);
      setImageUrl("");
      setCategory("Fact");
      setAgree(false);
    } catch (err) {
      console.error(err);
      setErrorMsg(typeof err?.message === "string" ? err.message : "Failed to submit entry.");
    }
  };

  // like toggle (server)
  const toggleLike = async (id) => {
    try {
      const { likes } = await ContestApi.toggleLike(id, myUserId);
      setEntries((prev) => prev.map((e) => (e.id === id ? { ...e, likes } : e)));
      const nextLiked = new Set(likedIds);
      if (nextLiked.has(id)) nextLiked.delete(id); else nextLiked.add(id);
      setLikedIds(nextLiked);
    } catch (err) {
      console.error(err);
      setErrorMsg(typeof err?.message === "string" ? err.message : "Failed to update like.");
    }
  };

  // copy/share
  const copyEntry = async (e) => {
    try {
      await navigator.clipboard.writeText(`${e.text}${e.imageUrl ? `\n${e.imageUrl}` : ""}`);
      setCopiedId(e.id);
      setTimeout(() => setCopiedId(null), 1200);
    } catch {}
  };

  // For banner: see if the current winner is one of *my* entries
  const winnerInMine = useMemo(() => {
    if (!currentWinner) return null;
    return entries.find((e) => e.id === currentWinner.winnerEntryId) || null;
  }, [entries, currentWinner]);

  // Admin access (password modal → redirect to /contest/admin)
  const [showPwModal, setShowPwModal] = useState(false);
  const [pwInput, setPwInput] = useState("");
  const [pwError, setPwError] = useState("");

  const openAdminPrompt = () => { setPwInput(""); setPwError(""); setShowPwModal(true); };
  const cancelAdmin = () => setShowPwModal(false);
  const confirmAdmin = async () => {
    const hash = await sha256(pwInput);
    if (hash === ADMIN_PW_HASH) {
      sessionStorage.setItem("contest_admin_session", "1");
      setShowPwModal(false);
      setPwInput("");
      navigate("/contest/admin");
    } else {
      setPwError("this is not good"); // as requested
    }
  };

  return (
    <div className="contest-wrapper">
      {/* ===== FIXED FULL-PAGE BACKGROUND LAYER ===== */}
      {/* Set the image in CSS: .contest-bg { background-image: url('<your-bg.jpg>'); } */}
      <div className="contest-bg" aria-hidden="true" />

      <div className="contest-header">
        <h1>Cosmex Monthly Contest 🚀</h1>
        <p>
          Post your best <b>space fact</b>, <b>drawing</b>, or <b>meme</b>! Winner gets <b>$100</b> cash prize.
        </p>
        <ul>
          <li>Be original & creative</li>
          <li>Deadline: August 31, 2025</li>
          <li>1 winner (picked by admin)</li>
        </ul>

        {/* Admin button – asks for password, then redirects */}
        <div className="admin-toggle">
          <button className="flat" onClick={openAdminPrompt}>Admin</button>
        </div>
      </div>

      {/* Drag & drop zone wraps the form */}
      <div className="drop-zone" ref={dropRef} title="Drag & drop an image here">
        <form className="contest-form" onSubmit={handleSubmit}>
          <div className="row">
            <select value={category} onChange={(e) => setCategory(e.target.value)} aria-label="Category">
              {CATEGORIES.map((c) => <option key={c} value={c}>{c}</option>)}
            </select>

            <span className={`count ${charLeft < 20 ? "warn" : ""}`} aria-live="polite">
              {charLeft} chars left
            </span>
          </div>

          <textarea
            ref={textareaRef}
            value={entry}
            onChange={(e) => e.target.value.length <= MAX_LEN && setEntry(e.target.value)}
            placeholder="Share your entry here (text, link, etc)..."
            rows={4}
          />

          <div className="row">
            <label className="file">
              <input
                type="file"
                accept="image/*"
                onChange={(e) => setImageFile(e.target.files?.[0] || null)}
              />
              Attach image (optional)
            </label>
            {imageUrl && (
              <div className="preview">
                <img src={imageUrl} alt="preview" />
                <button
                  type="button"
                  className="flat danger"
                  onClick={() => { setImageFile(null); setImageUrl(""); }}
                >
                  Remove
                </button>
              </div>
            )}
          </div>

          <label className="agree">
            <input type="checkbox" checked={agree} onChange={(e) => setAgree(e.target.checked)} />
            I agree to the contest rules and confirm this is my original work.
          </label>

          <button type="submit" disabled={!agree || (!entry.trim() && !imageUrl)}>
            Submit Entry
          </button>

          <div className="tiny-hint">
            Stored on the server (and lightly cached here). Limit: {MAX_PER_HOUR} entries/hour.
          </div>

          {errorMsg && <div className="form-error">{errorMsg}</div>}
        </form>
        <div className="drop-hint">or drop an image here</div>
      </div>

      <div className="contest-toolbar">
        <div className="left">
          <input
            className="search"
            placeholder="Search your entries…"
            value={query}
            onChange={(e) => setQuery(e.target.value)}
          />
          <select value={filterCat} onChange={(e) => setFilterCat(e.target.value)}>
            <option>All</option>
            {CATEGORIES.map((c) => <option key={c}>{c}</option>)}
          </select>
        </div>
        <div className="right">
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
        <h2>Your Submissions</h2>
        {loading && <p>Loading…</p>}
        {!loading && entries.length === 0 && <p>You haven’t submitted anything yet.</p>}

        {entries.map((e) => (
          <div key={e.id} className={`contest-entry${e.reviewed ? " reviewed" : ""}`}>
            <div className="entry-top">
              <span className="badge">{e.badge}</span>
              <span className="chip">{e.category}</span>
              <span className="dot">•</span>
              <time title={new Date(e.createdAt).toLocaleString()}>
                {new Date(e.createdAt).toLocaleDateString()}
              </time>
            </div>

            {e.imageUrl && (
              <div className="entry-media">
                <img
                  src={e.imageUrl}
                  alt="your entry"
                  onError={(ev) => { ev.currentTarget.style.display = "none"; }}
                />
              </div>
            )}

            <div className="entry-text">{e.text || <i>(image only)</i>}</div>

            <div className="entry-actions">
              <button
                className={`like ${likedIds.has(e.id) ? "on" : ""}`}
                onClick={() => toggleLike(e.id)}
                title={likedIds.has(e.id) ? "Unlike" : "Like"}
              >
                {likedIds.has(e.id) ? "💖" : "❤️"} {e.likes}
              </button>
              <button className="flat" onClick={() => copyEntry(e)} title="Copy text">
                {copiedId === e.id ? "Copied!" : "Copy"}
              </button>
            </div>
          </div>
        ))}
      </div>

      {/* Winner banner:
          - If the winner is one of *your* entries, show its text
          - Otherwise, just announce the winner by id */}
      {currentWinner && (
        <div className="contest-winner-banner">
          <div className="confetti" aria-hidden="true">🎊</div>
          <div className="confetti" aria-hidden="true">🎉</div>
          {winnerInMine ? (
            <>🎉 Winner: <b>{winnerInMine.text || "Image entry"}</b> 🏆</>
          ) : (
            <>🎉 Winner selected! (Entry #{currentWinner.winnerEntryId}) 🏆</>
          )}
        </div>
      )}

      {/* ===== Password Modal (redirects on success) ===== */}
      {showPwModal && (
        <div className="modal-backdrop" onClick={cancelAdmin} role="presentation">
          <div
            className="modal"
            role="dialog"
            aria-modal="true"
            aria-labelledby="adminModalTitle"
            onClick={(e) => e.stopPropagation()}
          >
            <h3 id="adminModalTitle">Enter Admin Password</h3>
            <input
              type="password"
              value={pwInput}
              autoFocus
              onChange={(e) => { setPwInput(e.target.value); if (pwError) setPwError(""); }}
              onKeyDown={(e) => { if (e.key === "Enter") confirmAdmin(); if (e.key === "Escape") cancelAdmin(); }}
              placeholder="Password"
            />
            {pwError && <div className="error">{pwError}</div>}
            <div className="modal-actions">
              <button className="flat" onClick={cancelAdmin}>Cancel</button>
              <button onClick={confirmAdmin}>Unlock</button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
