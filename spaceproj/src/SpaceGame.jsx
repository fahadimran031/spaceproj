import React, { useRef, useEffect, useState, useCallback } from "react";
import "./CosmicLane.css";

/* =================== CONFIG =================== */
const LANES = 4;
const PLAYER_SIZE = 60;
const ASTEROID_SIZES = [36, 56, 76];
const PLANET_SIZES = [36, 56, 76];
const POWERUP_SIZE = 40;
const LEVEL_UP_SCORE = 1000;

// Local assets (adjust paths as needed)
const ASSET_URLS = {
  bg: "/1873.jpg",
  ship: "/ufo1.png",
  asteroid: "/asteroids.png",
  planet: "/venus1.png",
  shield: "/sheild.png",
  speedBoost:
    "https://opengameart.org/sites/default/files/powerupYellow_bolt.png",
};

const fallbackImages = {
  ship: "/ufo1.png",
  asteroid: "/asteroids.png",
  planet:
    "data:image/svg+xml;base64,PHN2ZyB4bWxucz0iaHR0cDovL3d3dy53My5vcmcvMjAwMC9zdmciIHZpZXdCb3g9IjAgMCAxMDAgMTAwIj48c3R5bGU+LnN0MHtmaWxsOiM0NEZGQkI7fTwvc3R5bGU+PGNpcmNsZSBjbGFzcz0ic3QwIiBjeD0iNTAiIGN5PSI1MCIgcj0iNDAiLz48L3N2Zz4=",
  shield:
    "data:image/svg+xml;base64,PHN2ZyB4bWxucz0iaHR0cDovL3d3dy53My5vcmcvMjAwMC9zdmciIHZpZXdCb3g9IjAgMCAxMDAgMTAwIj48c3R5bGU+LnN0MHtmaWxsOiM0NEFBRkY7fTwvc3R5bGU+PGNpcmNsZSBjbGFzcz0ic3QwIiBjeD0iNTAiIGN5PSI1MCIgcj0iNDAiLz48L3N2Zz4=",
  speedBoost:
    "data:image/svg+xml;base64,PHN2ZyB4bWxucz0iaHR0cDovL3d3dy53My5vcmcvMjAwMC9zdmciIHZpZXdCb3g9IjAgMCAxMDAgMTAwIj48c3R5bGU+LnN0MHtmaWxsOiNGRkVFNDQ7fTwvc3R5bGU+PHBhdGggY2xhc3M9InN0MCIgZD0iTTUwIDEwbDMwIDQwLTMwIDQwLTMwLTQweiIvPjwvc3ZnPg==",
  bg:
    "data:image/svg+xml;base64,PHN2ZyB4bWxucz0iaHR0cDovL3d3dy53My5vcmcvMjAwMC9zdmciIHZpZXdCb3g9IjAgMCAxMDAgMTAwIj48c3R5bGU+LnN0MHtmaWxsOiMwNjE3MjY7fTwvc3R5bGU+PHJlY3QgY2xhc3M9InN0MCIgd2lkdGg9IjEwMCIgaGVpZ2h0PSIxMDAiLz48L3N2Zz4=",
};

const DIFFICULTY_PRESETS = {
  easy: {
    asteroidBaseRate: 1800,
    asteroidMinRate: 1200,
    planetRate: 2700,
    powerupRate: 9500,
    asteroidBaseSpeed: 3.2,
    lives: 5,
  },
  medium: {
    asteroidBaseRate: 1400,
    asteroidMinRate: 850,
    planetRate: 2400,
    powerupRate: 7800,
    asteroidBaseSpeed: 4.2,
    lives: 3,
  },
  hard: {
    asteroidBaseRate: 1100,
    asteroidMinRate: 600,
    planetRate: 1950,
    powerupRate: 6000,
    asteroidBaseSpeed: 6.0,
    lives: 1,
  },
};

/* =================== SPACE FACTS =================== */
const SPACE_FACTS = [
  "Neutron stars can spin 700+ times per second.",
  "A day on Venus is longer than its year.",
  "On Mars, sunsets are blue.",
  "Saturn would float in water (if the tub were huge).",
  "The Sun holds 99.86% of the solar system’s mass.",
  "Jupiter’s Red Spot is at least ~190 years old.",
  "Olympus Mons is ~3× taller than Everest.",
  "Metal can ‘cold-weld’ in vacuum.",
  "Some exoplanets orbit two suns.",
  "A teaspoon of neutron-star matter weighs billions of tons.",
];

/* =================== UTIL =================== */
const clamp = (n, a, b) => Math.max(a, Math.min(b, n));
const randomBetween = (min, max) => Math.random() * (max - min) + min;
const pick = (arr) => arr[Math.floor(Math.random() * arr.length)];

function compactInPlace(arr, keepFn) {
  let w = 0;
  for (let r = 0; r < arr.length; r++) {
    const v = arr[r];
    if (keepFn(v)) arr[w++] = v;
  }
  arr.length = w;
}

const particlePool = [];
function makeParticle() {
  return (
    particlePool.pop() || { x: 0, y: 0, vx: 0, vy: 0, color: "#fff", life: 0 }
  );
}
function freeParticle(p) {
  particlePool.push(p);
}

/* =================== SOUND (Web Audio: SFX only; music file handled by <audio>) =================== */
class Sound {
  constructor() {
    this.ctx = null;
    this.master = null;
    this.muted = false;
    this.volume = 0.7;
    this._unlocked = false;
    this._pending = [];
  }
  _ensure() {
    if (this.ctx) return;
    const AC = window.AudioContext || window.webkitAudioContext;
    if (!AC) return;
    this.ctx = new AC();
    this.master = this.ctx.createGain();
    this.master.gain.value = this.muted ? 0 : this.volume;
    this.master.connect(this.ctx.destination);
  }
  unlock() {
    this._ensure();
    if (!this.ctx) return;
    if (this.ctx.state === "suspended") this.ctx.resume?.();
    this._unlocked = true;
    const q = this._pending.splice(0);
    q.forEach((fn) => fn());
  }
  setMuted(m) {
    this.muted = !!m;
    this._ensure();
    if (this.master) this.master.gain.value = this.muted ? 0 : this.volume;
  }
  setVolume(v) {
    this.volume = clamp(v, 0, 1);
    this._ensure();
    if (this.master && !this.muted) this.master.gain.value = this.volume;
  }
  _tone({
    type = "sine",
    freq = 440,
    duration = 0.2,
    attack = 0.005,
    decay = 0.05,
    sustain = 0.7,
    release = 0.08,
    sweep = null,
    gain = 0.25,
  } = {}) {
    const run = () => {
      if (!this.ctx || this.muted) return;
      const t0 = this.ctx.currentTime;
      const osc = this.ctx.createOscillator();
      const g = this.ctx.createGain();
      osc.type = type;
      osc.frequency.setValueAtTime(freq, t0);
      if (sweep && typeof sweep.to === "number") {
        osc.frequency.linearRampToValueAtTime(
          sweep.to,
          t0 + Math.max(0.01, duration - release)
        );
      }
      const max = gain;
      g.gain.cancelScheduledValues(t0);
      g.gain.setValueAtTime(0.0001, t0);
      g.gain.linearRampToValueAtTime(max, t0 + attack);
      g.gain.linearRampToValueAtTime(max * sustain, t0 + attack + decay);
      g.gain.setValueAtTime(max * sustain, t0 + duration - release);
      g.gain.linearRampToValueAtTime(0.0001, t0 + duration);
      osc.connect(g);
      g.connect(this.master);
      osc.start(t0);
      osc.stop(t0 + duration + 0.02);
    };
    if (!this._unlocked) this._pending.push(run);
    else run();
  }
  /* ---------- SFX ---------- */
  click() {
    this._tone({ type: "square", freq: 600, duration: 0.07, attack: 0.002, decay: 0.03, sustain: 0.5, release: 0.05, gain: 0.12 });
  }
  start() {
    this._tone({ type: "sawtooth", freq: 480, duration: 0.08, gain: 0.12 });
    this._tone({ type: "sawtooth", freq: 640, duration: 0.1, gain: 0.12, sweep: { to: 720 } });
  }
  collectSmall() {
    this._tone({ type: "triangle", freq: 700, duration: 0.15, gain: 0.16, sweep: { to: 900 } });
  }
  collectMedium() {
    this._tone({ type: "triangle", freq: 650, duration: 0.18, gain: 0.18, sweep: { to: 980 } });
  }
  collectLarge() {
    this._tone({ type: "triangle", freq: 600, duration: 0.22, gain: 0.2, sweep: { to: 1100 } });
  }
  shieldPickup() {
    this._tone({ type: "sine", freq: 520, duration: 0.22, gain: 0.18, sweep: { to: 780 } });
  }
  shieldBreak() {
    this._tone({ type: "square", freq: 500, duration: 0.22, gain: 0.22, sweep: { to: 220 } });
  }
  boostPickup() {
    this._tone({ type: "sawtooth", freq: 450, duration: 0.28, gain: 0.2, sweep: { to: 1000 } });
  }
  hit() {
    this._tone({ type: "square", freq: 220, duration: 0.18, gain: 0.22, sweep: { to: 140 } });
  }
  levelUp() {
    this._tone({ type: "triangle", freq: 740, duration: 0.12, gain: 0.18 });
    this._tone({ type: "triangle", freq: 920, duration: 0.14, gain: 0.18, sweep: { to: 1100 } });
  }
  pause() {
    this._tone({ type: "sine", freq: 420, duration: 0.08, gain: 0.12 });
  }
  resume() {
    this._tone({ type: "sine", freq: 520, duration: 0.1, gain: 0.14 });
  }
  gameOver() {
    this._tone({ type: "sawtooth", freq: 440, duration: 0.22, gain: 0.2, sweep: { to: 200 } });
  }
}
const sound = new Sound();

/* =================== COMPONENT =================== */
export default function CosmicLaneRunner({ onHome }) {
  /* ---------- Viewport + canvas ---------- */
  const canvasRef = useRef(null);
  const musicRef = useRef(null); // <audio> for background track

  const [WIDTH, setW] = useState(() => window.innerWidth);
  const [HEIGHT, setH] = useState(() => window.innerHeight);
  const PLAYER_Y = HEIGHT - 140;

  const laneCentersRef = useRef([]);
  useEffect(() => {
    laneCentersRef.current = Array.from(
      { length: LANES },
      (_, i) => (i + 0.5) * (WIDTH / LANES)
    );
  }, [WIDTH]);

  const laneX = useCallback((idx) => laneCentersRef.current[idx], []);

  useEffect(() => {
    const onResize = () => {
      setW(window.innerWidth);
      setH(window.innerHeight);
    };
    window.addEventListener("resize", onResize);
    return () => {
      window.removeEventListener("resize", onResize);
    };
  }, []);

  /* ---------- Settings / QoL ---------- */
  const [muted, setMuted] = useState(() => localStorage.getItem("clr_muted") === "1");
  const [volume, setVolume] = useState(() => +(localStorage.getItem("clr_volume") ?? 0.7));
  const [musicOn, setMusicOn] = useState(() => localStorage.getItem("clr_music") !== "0");
  const [musicVol, setMusicVol] = useState(() => +(localStorage.getItem("clr_musicVol") ?? 0.4));

  const [uiScale, setUiScale] = useState(() => +(localStorage.getItem("clr_uiScale") ?? 1));
  const [reducedMotion, setReducedMotion] = useState(() => localStorage.getItem("clr_rm") === "1");
  const [colorBlind, setColorBlind] = useState(() => localStorage.getItem("clr_cb") === "1");
  const [tiltControl, setTiltControl] = useState(() => localStorage.getItem("clr_tilt") === "1");
  const [haptics, setHaptics] = useState(() => localStorage.getItem("clr_haptics") !== "0");
  const [targetFps, setTargetFps] = useState(() => +(localStorage.getItem("clr_fps") ?? 60));
  const [showTutorial, setShowTutorial] = useState(() => localStorage.getItem("clr_tutorial_done") !== "1");

  const defaultKeys = { left: "ArrowLeft", right: "ArrowRight", pause: "p" };
  const [keybinds, setKeybinds] = useState(() => {
    try {
      const raw = localStorage.getItem("clr_keys");
      return raw ? JSON.parse(raw) : defaultKeys;
    } catch {
      return defaultKeys;
    }
  });
  const [waitingFor, setWaitingFor] = useState(null);

  const saveLS = (k, v) =>
    (window.requestIdleCallback
      ? window.requestIdleCallback(() => localStorage.setItem(k, v))
      : setTimeout(() => localStorage.setItem(k, v), 0));

  // Global mute & SFX volume (WebAudio)
  useEffect(() => { saveLS("clr_muted", muted ? "1" : "0"); sound.setMuted(muted); }, [muted]);
  useEffect(() => { saveLS("clr_volume", String(volume)); sound.setVolume(volume); }, [volume]);

  // Music: persist + control <audio>
  useEffect(() => {
    saveLS("clr_music", musicOn ? "1" : "0");
    const el = musicRef.current;
    if (!el) return;
    el.muted = muted;               // always mirror global mute
    el.volume = musicVol;
    if (musicOn && !muted) el.play().catch(() => {});
    else el.pause();
  }, [musicOn, muted, musicVol]);

  useEffect(() => { saveLS("clr_musicVol", String(musicVol)); if (musicRef.current) musicRef.current.volume = musicVol; }, [musicVol]);

  useEffect(() => { saveLS("clr_uiScale", String(uiScale)); }, [uiScale]);
  useEffect(() => { saveLS("clr_rm", reducedMotion ? "1" : "0"); }, [reducedMotion]);
  useEffect(() => { saveLS("clr_cb", colorBlind ? "1" : "0"); }, [colorBlind]);
  useEffect(() => { saveLS("clr_tilt", tiltControl ? "1" : "0"); }, [tiltControl]);
  useEffect(() => { saveLS("clr_haptics", haptics ? "1" : "0"); }, [haptics]);
  useEffect(() => { saveLS("clr_fps", String(targetFps)); }, [targetFps]);
  useEffect(() => { saveLS("clr_keys", JSON.stringify(keybinds)); }, [keybinds]);

  // Unlock WebAudio SFX and start music playback after first interaction (autoplay policy)
  useEffect(() => {
    // ensure synth MUSIC is disabled; we only use the audio tag for music
    // (keeps SFX via WebAudio)
    const disableSynthMusic = () => {}; // no-op placeholder to show intention

    const unlock = () => {
      sound.unlock();
      const el = musicRef.current;
      if (el && musicOn && !muted) el.play().catch(() => {});
    };
    const opts = { once: true, passive: true };
    window.addEventListener("pointerdown", unlock, opts);
    window.addEventListener("keydown", unlock, opts);
    return () => {
      window.removeEventListener("pointerdown", unlock, opts);
      window.removeEventListener("keydown", unlock, opts);
    };
  }, [musicOn, muted]);

  /* ---------- Game state ---------- */
  const [score, setScore] = useState(0);
  const [best, setBest] = useState(() => +localStorage.getItem("clrBest") || 0);
  const [gameOver, setGameOver] = useState(false);
  const [paused, setPaused] = useState(false);
  const [assetsLoaded, setAssetsLoaded] = useState(false);
  const [assetsProgress, setAssetsProgress] = useState(0);
  const [difficulty, setDifficulty] = useState(null);
  const [level, setLevel] = useState(1);
  const [levelMsg, setLevelMsg] = useState("");
  const levelMsgTimeout = useRef(null);

  const [showFact, setShowFact] = useState(false);
  const [hintSeen, setHintSeen] = useState(false);
  const [factsPaused, setFactsPaused] = useState(false);
  const [factIdx, setFactIdx] = useState(() =>
    Math.floor(Math.random() * SPACE_FACTS.length)
  );

  const [debug, setDebug] = useState(false);
  const fpsSamples = useRef([]);

  const state = useRef({
    running: true,
    playerLane: 1,
    streak: 0,
    asteroids: [],
    planets: [],
    powerups: [],
    particles: [],
    asteroidTimer: 0,
    planetTimer: 0,
    powerupTimer: 0,
    asteroidRate: 1500,
    planetRate: 2600,
    powerupRate: 8000,
    asteroidBaseSpeed: 4.2,
    asteroidMinRate: 850,
    time: 0,
    shieldActive: false,
    shieldTime: 0,
    speedBoostActive: false,
    speedBoostTime: 0,
    lives: 3,
    lastLevelScore: 0,
    particleCap: 150,
  });

  /* ---------- Load images with progress ---------- */
  const images = useRef({});
  useEffect(() => {
    const keys = Object.keys(ASSET_URLS);
    let loaded = 0;
    const total = keys.length;

    const loadOne = (key) =>
      new Promise((resolve) => {
        const img = new Image();
        const finish = (im) => {
          images.current[key] = im;
          loaded++;
          setAssetsProgress(Math.round((loaded * 100) / total));
          resolve();
        };
        img.onload = () => finish(img);
        img.onerror = () => {
          const fb = new Image();
          fb.onload = () => finish(fb);
          fb.onerror = () => finish(fb);
          fb.src = fallbackImages[key];
        };
        img.src = ASSET_URLS[key];
      });

    Promise.all(keys.map(loadOne)).then(() => setAssetsLoaded(true));
    return () => {};
  }, []);

  /* ---------- HiDPI canvas ---------- */
  const sizeCanvas = useCallback(() => {
    const canvas = canvasRef.current;
    if (!canvas) return;
    const dpr = Math.max(1, Math.floor(window.devicePixelRatio || 1));
    const ctx = canvas.getContext("2d", { willReadFrequently: true });
    canvas.width = Math.floor(WIDTH * dpr);
    canvas.height = Math.floor(HEIGHT * dpr);
    canvas.style.width = `${WIDTH}px`;
    canvas.style.height = `${HEIGHT}px`;
    ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
  }, [WIDTH, HEIGHT]);

  useEffect(() => {
    sizeCanvas();
    return () => {};
  }, [sizeCanvas]);

  // React to devicePixelRatio changes
  useEffect(() => {
    const dpr = window.devicePixelRatio || 1;
    const mq = window.matchMedia(`(resolution: ${dpr}dppx)`);
    const onChange = () => sizeCanvas();

    if (mq && typeof mq.addEventListener === "function") {
      mq.addEventListener("change", onChange);
      return () => {
        mq.removeEventListener("change", onChange);
      };
    } else if (mq && typeof mq.addListener === "function") {
      mq.addListener(onChange);
      return () => {
        mq.removeListener(onChange);
      };
    }
    return () => {};
  }, [sizeCanvas]);

  /* ---------- Tutorial (first run) ---------- */
  useEffect(() => {
    if (!showTutorial) return () => {};
    const t = setTimeout(() => setShowTutorial(false), 10000);
    return () => {
      clearTimeout(t);
    };
  }, [showTutorial]);

  /* ---------- Auto-pause on blur/visibility ---------- */
  useEffect(() => {
    const blur = () => {
      setPaused(true);
      sound.pause();
      // Music keeps running (constant background). To stop music on blur, call: musicRef.current?.pause();
    };
    const vis = () => {
      if (document.hidden) {
        setPaused(true);
        sound.pause();
      }
    };
    window.addEventListener("blur", blur);
    document.addEventListener("visibilitychange", vis);
    return () => {
      window.removeEventListener("blur", blur);
      document.removeEventListener("visibilitychange", vis);
    };
  }, []);

  /* ---------- Haptics helper ---------- */
  function buzz(ms = 20) {
    if (!haptics) return;
    try {
      navigator.vibrate?.(ms);
    } catch {}
  }

  /* ---------- Game loop with FPS cap ---------- */
  useEffect(() => {
    let anim;
    let last = performance.now();
    let accumulator = 0;
    const frameDuration = 1000 / targetFps;

    const loop = (now) => {
      const elapsed = now - last;
      last = now;
      accumulator += elapsed;

      const fps = 1000 / (elapsed || 1);
      fpsSamples.current.push(fps);
      if (fpsSamples.current.length > 60) fpsSamples.current.shift();

      const avgFps =
        fpsSamples.current.reduce((a, b) => a + b, 0) /
        (fpsSamples.current.length || 1);

      state.current.particleCap = avgFps < 45 ? 80 : 150;
      if (reducedMotion)
        state.current.particleCap = Math.min(state.current.particleCap, 50);

      if (accumulator >= frameDuration) {
        accumulator %= frameDuration;
        if (difficulty && !paused && !gameOver && assetsLoaded) {
          const dt = Math.min(frameDuration, 70);
          update(dt);
        }
        draw();
      }
      anim = requestAnimationFrame(loop);
    };
    anim = requestAnimationFrame(loop);
    return () => cancelAnimationFrame(anim);
  }, [
    paused,
    gameOver,
    assetsLoaded,
    difficulty,
    WIDTH,
    HEIGHT,
    targetFps,
    reducedMotion,
    colorBlind,
    uiScale,
  ]);

  /* ---------- Update ---------- */
  function update(dt) {
    const st = state.current;

    st.time += dt;
    st.asteroidRate = Math.max(
      st.asteroidRate * Math.pow(0.9997, dt),
      st.asteroidMinRate
    );
    st.planetRate = st.planetRate * Math.pow(0.99992, dt);
    st.powerupRate = st.powerupRate * Math.pow(0.99997, dt);

    const asteroidSpeed =
      st.asteroidBaseSpeed +
      (level - 1) * 1.15 +
      (st.speedBoostActive ? 3 : 0);

    if (st.shieldActive) {
      st.shieldTime -= dt;
      if (st.shieldTime <= 0) st.shieldActive = false;
    }
    if (st.speedBoostActive) {
      st.speedBoostTime -= dt;
      if (st.speedBoostTime <= 0) st.speedBoostActive = false;
    }

    // Spawn asteroids
    st.asteroidTimer += dt;
    if (st.asteroidTimer > st.asteroidRate) {
      st.asteroidTimer = 0;
      const size = pick(ASTEROID_SIZES);
      st.asteroids.push({
        lane: Math.floor(Math.random() * LANES),
        y: -size,
        size,
        speed: randomBetween(asteroidSpeed, asteroidSpeed + 1.3),
        rot: randomBetween(0, Math.PI * 2),
        rotSpeed: randomBetween(-0.04, 0.04),
      });
    }

    // Spawn planets
    st.planetTimer += dt;
    if (st.planetTimer > st.planetRate) {
      st.planetTimer = 0;
      const size = pick(PLANET_SIZES);
      st.planets.push({
        lane: Math.floor(Math.random() * LANES),
        y: -size,
        size,
        speed: randomBetween(asteroidSpeed - 1, asteroidSpeed + 0.7),
        collected: false,
        rot: randomBetween(0, Math.PI * 2),
        rotSpeed: randomBetween(-0.04, 0.04),
      });
    }

    // Spawn powerups
    st.powerupTimer += dt;
    if (st.powerupTimer > st.powerupRate) {
      st.powerupTimer = 0;
      const type = pick(["shield", "speedBoost"]);
      st.powerups.push({
        type,
        lane: Math.floor(Math.random() * LANES),
        y: -POWERUP_SIZE,
        size: POWERUP_SIZE,
        speed: randomBetween(asteroidSpeed, asteroidSpeed + 0.9),
        rot: randomBetween(0, Math.PI * 2),
        rotSpeed: randomBetween(-0.02, 0.02),
        collected: false,
      });
    }

    // Move & prune
    st.asteroids.forEach((a) => { a.y += a.speed; a.rot += a.rotSpeed; });
    compactInPlace(st.asteroids, (a) => a.y < HEIGHT + a.size);

    st.planets.forEach((p) => { p.y += p.speed; p.rot += p.rotSpeed; });
    compactInPlace(st.planets, (p) => p.y < HEIGHT + p.size && !p.collected);

    st.powerups.forEach((pu) => { pu.y += pu.speed; pu.rot += pu.rotSpeed; });
    compactInPlace(st.powerups, (pu) => pu.y < HEIGHT + pu.size && !pu.collected);

    // Collisions
    const playerX = laneX(st.playerLane);
    for (let a of st.asteroids) {
      if (a.lane === st.playerLane && Math.abs(a.y - PLAYER_Y) < (a.size + PLAYER_SIZE) / 2 - 8) {
        if (st.shieldActive) {
          st.shieldActive = false;
          a.y = HEIGHT + 999;
          sound.shieldBreak();
        } else {
          st.lives -= 1;
          buzz(40);
          sound.hit();
          a.y = HEIGHT + 999;
          if (st.lives <= 0) { gameEnd(); break; }
        }
      }
    }
    for (let p of st.planets) {
      if (!p.collected && p.lane === st.playerLane && Math.abs(p.y - PLAYER_Y) < (p.size + PLAYER_SIZE) / 2 - 12) {
        p.collected = true;
        buzz(15);
        collectPlanet(p.size);
        const particleTarget = st.particleCap ?? 150;
        const count = reducedMotion ? 8 : 18;
        for (let i = 0; i < count && st.particles.length < particleTarget; i++) {
          const angle = Math.random() * 2 * Math.PI;
          const pr = makeParticle();
          pr.x = playerX; pr.y = PLAYER_Y;
          pr.vx = Math.cos(angle) * randomBetween(1, 2);
          pr.vy = Math.sin(angle) * randomBetween(1, 2);
          pr.color = colorBlind ? "#ffffff" : "#44ffbb";
          pr.life = (reducedMotion ? 10 : 18) + Math.random() * (reducedMotion ? 3 : 5);
          st.particles.push(pr);
        }
      }
    }
    for (let pu of st.powerups) {
      if (!pu.collected && pu.lane === st.playerLane && Math.abs(pu.y - PLAYER_Y) < (pu.size + PLAYER_SIZE) / 2 - 6) {
        pu.collected = true;
        buzz(20);
        collectPowerup(pu.type);
      }
    }

    // Particles
    let w = 0;
    for (let i = 0; i < st.particles.length; i++) {
      const par = st.particles[i];
      par.x += par.vx; par.y += par.vy; par.life -= 1;
      if (par.life > 0) st.particles[w++] = par; else freeParticle(par);
    }
    st.particles.length = w;

    // Level up
    if (score - st.lastLevelScore >= LEVEL_UP_SCORE) {
      st.lastLevelScore = Math.floor(score / LEVEL_UP_SCORE) * LEVEL_UP_SCORE;
      setLevel((l) => l + 1);
      showLevelMsg(`LEVEL ${level + 1}`);
      sound.levelUp();
    }
  }

  /* ---------- Draw ---------- */
  function draw() {
    const st = state.current;
    const canvas = canvasRef.current;
    if (!canvas) return;
    const ctx = canvas.getContext("2d");

    const ready = {
      bg: !!(images.current.bg && images.current.bg.complete && images.current.bg.naturalWidth),
      ship: !!(images.current.ship && images.current.ship.complete && images.current.ship.naturalWidth),
      asteroid: !!(images.current.asteroid && images.current.asteroid.complete && images.current.asteroid.naturalWidth),
      planet: !!(images.current.planet && images.current.planet.complete && images.current.planet.naturalWidth),
      shield: !!(images.current.shield && images.current.shield.complete && images.current.shield.naturalWidth),
      speedBoost: !!(images.current.speedBoost && images.current.speedBoost.complete && images.current.speedBoost.naturalWidth),
    };

    // Background
    if (ready.bg) ctx.drawImage(images.current.bg, 0, 0, WIDTH, HEIGHT);
    else { ctx.fillStyle = "#061726"; ctx.fillRect(0, 0, WIDTH, HEIGHT); }

    // Starfield
    const stars = reducedMotion ? 16 : 40;
    for (let i = 0; i < stars; i++) {
      ctx.globalAlpha = 0.12;
      ctx.beginPath();
      ctx.arc(
        (i * 97 + st.time * 0.01 * (i % 7)) % WIDTH,
        ((i * 67) + st.time * 0.03 * (i % 3)) % HEIGHT,
        1.1 + (i % 3) * (reducedMotion ? 0.4 : 1),
        0, 2 * Math.PI
      );
      ctx.fillStyle = "#ffffff"; ctx.fill(); ctx.globalAlpha = 1;
    }

    // Lanes
    ctx.strokeStyle = "rgba(190,230,255,0.13)";
    for (let l = 1; l < LANES; l++) {
      const x = l * (WIDTH / LANES);
      ctx.beginPath(); ctx.moveTo(x, 0); ctx.lineTo(x, HEIGHT); ctx.stroke();
    }

    // Asteroids
    for (let a of st.asteroids) {
      ctx.save(); ctx.translate(laneX(a.lane), a.y); ctx.rotate(a.rot);
      if (ready.asteroid) ctx.drawImage(images.current.asteroid, -a.size / 2, -a.size / 2, a.size, a.size);
      else { ctx.fillStyle = "#a08155"; ctx.beginPath(); ctx.arc(0, 0, a.size / 2, 0, 2 * Math.PI); ctx.fill(); }
      ctx.restore();
    }

    // Planets
    for (let p of st.planets) {
      if (!p.collected) {
        ctx.save(); ctx.translate(laneX(p.lane), p.y); ctx.rotate(p.rot);
        if (ready.planet) ctx.drawImage(images.current.planet, -p.size / 2, -p.size / 2, p.size, p.size);
        else {
          ctx.fillStyle = colorBlind ? "#ffffff" : "#44ffbb";
          ctx.beginPath(); ctx.arc(0, 0, p.size / 2, 0, 2 * Math.PI); ctx.fill();
          if (colorBlind) { ctx.lineWidth = 2; ctx.strokeStyle = "#00aaff"; ctx.stroke(); }
        }
        ctx.restore();
      }
    }

    // Powerups
    for (let pu of st.powerups) {
      if (!pu.collected) {
        ctx.save(); ctx.translate(laneX(pu.lane), pu.y); ctx.rotate(pu.rot);
        const key = pu.type;
        if (ready[key]) {
          ctx.drawImage(images.current[key], -pu.size / 2, -pu.size / 2, pu.size, pu.size);
        } else {
          ctx.fillStyle = pu.type === "shield" ? (colorBlind ? "#ffffff" : "#44aaff") : (colorBlind ? "#ffffff" : "#ffea44");
          if (colorBlind) ctx.strokeStyle = pu.type === "shield" ? "#00aaff" : "#ffaa00";
          if (pu.type === "shield") {
            ctx.beginPath(); ctx.arc(0, 0, pu.size / 2, 0, 2 * Math.PI); ctx.fill(); if (colorBlind) ctx.stroke();
          } else {
            ctx.beginPath(); ctx.moveTo(-pu.size/2, pu.size/2); ctx.lineTo(0, -pu.size/2); ctx.lineTo(pu.size/2, pu.size/2); ctx.closePath(); ctx.fill(); if (colorBlind) ctx.stroke();
          }
        }
        ctx.restore();
      }
    }

    // Particles
    for (let par of st.particles) {
      ctx.globalAlpha = par.life / (reducedMotion ? 10 : 18);
      ctx.fillStyle = par.color;
      ctx.beginPath(); ctx.arc(par.x, par.y, reducedMotion ? 2 : 3, 0, 2 * Math.PI); ctx.fill();
      ctx.globalAlpha = 1;
    }

    // Player
    ctx.save();
    ctx.translate(laneX(st.playerLane), PLAYER_Y);
    ctx.shadowColor = st.shieldActive ? "#8ef" : "#0ff8";
    ctx.shadowBlur = reducedMotion ? 8 : (st.shieldActive ? 30 : 16);
    if (ready.ship) {
      ctx.drawImage(images.current.ship, -PLAYER_SIZE / 2, -PLAYER_SIZE / 2, PLAYER_SIZE, PLAYER_SIZE);
    } else {
      ctx.fillStyle = "#32aaff";
      ctx.beginPath();
      ctx.moveTo(0, -PLAYER_SIZE / 2);
      ctx.lineTo(-PLAYER_SIZE / 2.5, PLAYER_SIZE / 2);
      ctx.lineTo(PLAYER_SIZE / 2.5, PLAYER_SIZE / 2);
      ctx.closePath(); ctx.fill();
      ctx.beginPath();
      ctx.moveTo(0, PLAYER_SIZE / 2);
      ctx.lineTo(-10, PLAYER_SIZE / 2 + 18);
      ctx.lineTo(10, PLAYER_SIZE / 2 + 18);
      ctx.closePath(); ctx.fillStyle = "#ffd600"; ctx.fill();
    }
    ctx.restore();

    // HUD
    const scale = uiScale;
    const scoreLabel = `Score: ${score}`;
    const bestLabel  = `Best: ${best}`;
    const levelLabel = `Level: ${level}`;

    ctx.textAlign = "left";
    ctx.fillStyle = "#fafffb";
    ctx.font = `bold ${Math.round(32 * scale)}px Orbitron, monospace`;
    ctx.fillText(scoreLabel, 24, 44 * scale);

    ctx.font = `${Math.round(18 * scale)}px Orbitron, monospace`;
    ctx.fillStyle = "#aadfff";
    ctx.fillText(bestLabel, 24, 70 * scale);

    ctx.font = `bold ${Math.round(18 * scale)}px Orbitron, monospace`;
    ctx.fillStyle = "#fff088";
    ctx.fillText(levelLabel, 24, 98 * scale);

    if (st.streak > 1) {
      ctx.textAlign = "right";
      ctx.font = `bold ${Math.round(18 * scale)}px Orbitron, monospace`;
      ctx.fillStyle = "#8fffaa";
      ctx.fillText("Streak: " + st.streak, WIDTH - 24, 44 * scale);
    }
    ctx.textAlign = "right";
    ctx.fillStyle = "#ff7070";
    ctx.font = `bold ${Math.round(22 * scale)}px Orbitron, monospace`;
    ctx.fillText("Lives: " + st.lives, WIDTH - 24, 74 * scale);

    ctx.textAlign = "center";
    if (st.shieldActive) { ctx.font = `${Math.round(18 * scale)}px Orbitron, monospace`; ctx.fillStyle = "#44aaff"; ctx.fillText("SHIELD!", WIDTH / 2, 60 * scale); }
    if (st.speedBoostActive) { ctx.font = `${Math.round(18 * scale)}px Orbitron, monospace`; ctx.fillStyle = "#ffea44"; ctx.fillText("SPEED BOOST!", WIDTH / 2, 90 * scale); }

    if (levelMsg) {
      ctx.save();
      ctx.globalAlpha = 0.95;
      ctx.fillStyle = "#01203d";
      ctx.fillRect(WIDTH / 2 - 160, HEIGHT / 2 - 60, 320, 90);
      ctx.globalAlpha = 1;
      ctx.font = `bold ${Math.round(44 * scale)}px Orbitron, monospace`;
      ctx.fillStyle = "#fff";
      ctx.textAlign = "center";
      ctx.fillText(levelMsg, WIDTH / 2, HEIGHT / 2);
      ctx.restore();
    }

    if (gameOver) {
      ctx.globalAlpha = 0.88;
      ctx.fillStyle = "#061726";
      ctx.fillRect(0, 0, WIDTH, HEIGHT);
      ctx.globalAlpha = 1;
      ctx.font = `bold ${Math.round(48 * scale)}px Orbitron, monospace`;
      ctx.fillStyle = "#ffffff";
      ctx.textAlign = "center";
      ctx.fillText("Game Over", WIDTH / 2, HEIGHT / 2 - 40);
      ctx.font = `${Math.round(26 * scale)}px Orbitron, monospace`;
      ctx.fillStyle = "#fafffb";
      ctx.fillText("Score: " + score, WIDTH / 2, HEIGHT / 2 + 16);
      ctx.fillStyle = "#aadfff";
      ctx.fillText("Best: " + best, WIDTH / 2, HEIGHT / 2 + 54);
      ctx.font = `${Math.round(18 * scale)}px Orbitron, monospace`;
      ctx.fillStyle = "#b8e8ff";
      ctx.fillText("Press [Space] or [R] to Restart", WIDTH / 2, HEIGHT / 2 + 110);
    }

    if (paused && !gameOver) {
      ctx.globalAlpha = 0.8;
      ctx.fillStyle = "#222b";
      ctx.fillRect(0, 0, WIDTH, HEIGHT);
      ctx.globalAlpha = 1;
      ctx.font = `bold ${Math.round(46 * scale)}px Orbitron, monospace`;
      ctx.fillStyle = "#fff";
      ctx.textAlign = "center";
      ctx.fillText("Paused", WIDTH / 2, HEIGHT / 2 - 20);
    }

    if (debug) {
      const fps = fpsSamples.current.at(-1) ?? 0;
      ctx.font = `bold ${Math.round(14 * scale)}px Orbitron, monospace`;
      ctx.fillStyle = "#0f0";
      ctx.textAlign = "left";
      ctx.fillText(
        `FPS: ${fps.toFixed(0)} | ast:${st.asteroids.length} pl:${st.planets.length} pu:${st.powerups.length} p:${st.particles.length}`,
        12, HEIGHT - 14
      );
    }
  }

  /* ---------- Controls: keyboard + remap ---------- */
  useEffect(() => {
    function onKey(e) {
      if (waitingFor) {
        e.preventDefault();
        setKeybinds((k) => ({ ...k, [waitingFor]: e.key }));
        setWaitingFor(null);
        sound.click();
        return;
      }
      const k = e.key.toLowerCase();

      if (k === "escape") {
        setShowFact(false);
        setPaused(true);
        sound.pause();
        return;
      }
      if (!difficulty) return;

      if (k === (keybinds.pause || "p").toLowerCase()) {
        setPaused((p) => {
          if (p) sound.resume();
          else sound.pause();
          return !p;
        });
        return;
      }
      if (gameOver && (k === "r" || k === " " || k === "enter")) {
        sound.click();
        restart();
        return;
      }
      if (!state.current.running || paused) return;

      const leftMatch =
        k === (keybinds.left || "ArrowLeft").toLowerCase() || k === "a" || k === "arrowleft";
      const rightMatch =
        k === (keybinds.right || "ArrowRight").toLowerCase() || k === "d" || k === "arrowright";

      if (leftMatch) {
        state.current.playerLane = Math.max(0, state.current.playerLane - 1);
      } else if (rightMatch) {
        state.current.playerLane = Math.min(LANES - 1, state.current.playerLane + 1);
      }
    }
    window.addEventListener("keydown", onKey);
    return () => { window.removeEventListener("keydown", onKey); };
  }, [paused, gameOver, difficulty, keybinds, waitingFor]);

  /* ---------- Touch: swipe + on-screen arrows ---------- */
  useEffect(() => {
    let startX = null;

    const onDown = (e) => { startX = e.touches?.[0]?.clientX ?? e.clientX; };
    const onUp = (e) => {
      if (startX == null) return;
      const endX = e.changedTouches?.[0]?.clientX ?? e.clientX;
      const dx = endX - startX;
      const TH = 30;
      if (Math.abs(dx) > TH) {
        const dir = dx > 0 ? 1 : -1;
        state.current.playerLane = clamp(state.current.playerLane + dir, 0, LANES - 1);
      }
      startX = null;
    };

    const el = canvasRef.current;
    if (!el) return () => {};

    el.addEventListener("touchstart", onDown, { passive: true });
    el.addEventListener("touchend", onUp, { passive: true });
    el.addEventListener("mousedown", onDown);
    window.addEventListener("mouseup", onUp);

    return () => {
      el.removeEventListener("touchstart", onDown);
      el.removeEventListener("touchend", onUp);
      el.removeEventListener("mousedown", onDown);
      window.removeEventListener("mouseup", onUp);
    };
  }, []);

  const tapMove = (dir) => {
    if (!state.current.running || paused || !difficulty) return;
    state.current.playerLane = clamp(state.current.playerLane + dir, 0, LANES - 1);
  };

  /* ---------- Optional tilt control ---------- */
  useEffect(() => {
    if (!tiltControl) return () => {};
    const onOrient = (e) => {
      const gamma = e.gamma ?? 0;
      if (!state.current.running || paused || !difficulty) return;
      if (Math.abs(gamma) < 5) return;
      const dir = gamma > 0 ? 1 : -1;
      state.current.playerLane = clamp(state.current.playerLane + dir, 0, LANES - 1);
    };
    window.addEventListener("deviceorientation", onOrient);
    return () => { window.removeEventListener("deviceorientation", onOrient); };
  }, [tiltControl, paused, difficulty]);

  /* ---------- Gamepad (poll) ---------- */
  useEffect(() => {
    let raf;
    const poll = () => {
      const pads = navigator.getGamepads?.() || [];
      const gp = pads[0];
      if (gp) {
        const x = gp.axes?.[0] ?? 0;
        const left  = gp.buttons?.[14]?.pressed || x < -0.4;
        const right = gp.buttons?.[15]?.pressed || x >  0.4;
        if (!paused && state.current.running && difficulty) {
          if (left)  state.current.playerLane = Math.max(0, state.current.playerLane - 1);
          if (right) state.current.playerLane = Math.min(LANES - 1, state.current.playerLane + 1);
        }
      }
      raf = requestAnimationFrame(poll);
    };
    raf = requestAnimationFrame(poll);
    return () => cancelAnimationFrame(raf);
  }, [paused, difficulty]);

  /* ---------- Facts auto-rotate ---------- */
  useEffect(() => {
    if (!showFact || factsPaused) return () => {};
    const t = setInterval(() => setFactIdx((i) => (i + 1) % SPACE_FACTS.length), 12000);
    return () => clearInterval(t);
  }, [showFact, factsPaused]);

  /* ---------- Helpers ---------- */
  function collectPlanet(size) {
    let base = size === 36 ? 10 : size === 56 ? 25 : 50;
    state.current.streak++;
    let bonus = Math.floor((state.current.streak - 1) * 0.4 * base);
    let total = base + bonus;
    if (state.current.speedBoostActive) total = Math.floor(total * 1.5);
    setScore((s) => s + total);

    if (size <= 36) sound.collectSmall();
    else if (size <= 56) sound.collectMedium();
    else sound.collectLarge();
  }
  function collectPowerup(type) {
    if (type === "shield") {
      state.current.shieldActive = true;
      state.current.shieldTime = 10000;
      sound.shieldPickup();
    } else if (type === "speedBoost") {
      state.current.speedBoostActive = true;
      state.current.speedBoostTime = 8000;
      sound.boostPickup();
    }
  }
  function gameEnd() {
    state.current.running = false;
    setGameOver(true);
    sound.gameOver();
    setBest((prev) => {
      if (score > prev) {
        localStorage.setItem("clrBest", score);
        return score;
      }
      return prev;
    });
  }
  function showLevelMsg(msg) {
    setLevelMsg(msg);
    if (levelMsgTimeout.current) clearTimeout(levelMsgTimeout.current);
    levelMsgTimeout.current = setTimeout(() => setLevelMsg(""), 1500);
  }
  function startGameWithDifficulty(mode) {
    const preset = DIFFICULTY_PRESETS[mode];
    state.current.asteroidRate = preset.asteroidBaseRate;
    state.current.planetRate = preset.planetRate;
    state.current.powerupRate = preset.powerupRate;
    state.current.asteroidBaseSpeed = preset.asteroidBaseSpeed;
    state.current.asteroidMinRate = preset.asteroidMinRate;
    state.current.lives = preset.lives;

    setScore(0);
    setGameOver(false);
    setPaused(false);
    setLevel(1);
    setLevelMsg("");

    state.current.running = true;
    state.current.playerLane = 1;
    state.current.streak = 0;
    state.current.asteroids = [];
    state.current.planets = [];
    state.current.powerups = [];
    state.current.particles = [];
    state.current.asteroidTimer = 0;
    state.current.planetTimer = 0;
    state.current.powerupTimer = 0;
    state.current.time = 0;
    state.current.shieldActive = false;
    state.current.shieldTime = 0;
    state.current.speedBoostActive = false;
    state.current.speedBoostTime = 0;
    state.current.lastLevelScore = 0;

    setDifficulty(mode);
    sound.start(); // SFX "start" chirp
  }
  function restart() { setDifficulty(null); }
  function goHome() { if (typeof onHome === "function") onHome(); else window.location.href = "/app"; }

  /* ---------- Render ---------- */
  const onClickSound = (fn) => (e) => { sound.click(); fn?.(e); };

  return (
    <div className="clr-root">
      {/* Constant background music */}
      <audio
        ref={musicRef}
        src="/music.mp3"
        loop
        preload="auto"
        // we don't use autoPlay to avoid autoplay errors; we call play() after first interaction
        style={{ display: "none" }}
      />

      {!assetsLoaded && (
        <div className="clr-loading">
          <div className="clr-panel">
            <div className="clr-title">Loading assets…</div>
            <div className="clr-progress">
              <div className="clr-progress-bar" style={{ width: `${assetsProgress}%` }} />
            </div>
            <div className="clr-progress-text">{assetsProgress}%</div>
          </div>
        </div>
      )}

      {!difficulty && assetsLoaded && (
        <div className="clr-menu">
          <h2>Select Difficulty</h2>
          <div className="clr-menu-buttons">
            <button className="clr-btn easy"   onClick={onClickSound(() => startGameWithDifficulty("easy"))}>Easy</button>
            <button className="clr-btn medium" onClick={onClickSound(() => startGameWithDifficulty("medium"))}>Medium</button>
            <button className="clr-btn hard"   onClick={onClickSound(() => startGameWithDifficulty("hard"))}>Hard</button>
          </div>
          <div className="clr-controls">
            <b>Controls:</b> <kbd>{keybinds.left}</kbd>/<kbd>{keybinds.right}</kbd> or A/D &nbsp;|&nbsp; <kbd>{(keybinds.pause || "P").toUpperCase()}</kbd> to pause
          </div>
        </div>
      )}

      <canvas ref={canvasRef} className="clr-canvas" tabIndex={0} />

      <div className="clr-hint">
        <kbd>{keybinds.left}</kbd>/<kbd>{keybinds.right}</kbd> to move
        <span className="clr-dot">•</span>
        <kbd>{(keybinds.pause || "P").toUpperCase()}</kbd> to pause
      </div>

      <button className="clr-home" onClick={onClickSound(goHome)} title="Return to Home">
        <img src="/astronaut.png" alt="Home" />
        <span>Return to Home</span>
      </button>

      {difficulty && !gameOver && (
        <div className="clr-dpad" aria-hidden="false">
          <button className="clr-dpad-btn" onClick={() => { sound.click(); tapMove(-1); }} aria-label="Move left">◀</button>
          <button className="clr-dpad-btn" onClick={() => { sound.click(); tapMove(+1); }} aria-label="Move right">▶</button>
        </div>
      )}

      {paused && (
        <div className="clr-overlay">
          <div className="clr-panel">
            <div className="clr-title">Paused</div>

            <div className="clr-row">
              <button className="clr-large-btn" onClick={() => { sound.resume(); setPaused(false); }}>Resume</button>
              <button className="clr-large-btn" onClick={onClickSound(restart)}>Restart</button>
            </div>

            <div className="clr-subtitle">Audio</div>
            <div className="clr-row wrap">
              <label className="clr-check">
                <input type="checkbox" checked={muted} onChange={(e) => setMuted(e.target.checked)} /> Mute (all)
              </label>

              <label className="clr-slider">
                SFX volume
                <input type="range" min="0" max="1" step="0.05" value={volume} onChange={(e) => setVolume(+e.target.value)} />
              </label>

              <label className="clr-check">
                <input type="checkbox" checked={musicOn} onChange={(e) => setMusicOn(e.target.checked)} /> Music
              </label>

              <label className="clr-slider">
                Music volume
                <input type="range" min="0" max="1" step="0.05" value={musicVol} onChange={(e) => setMusicVol(+e.target.value)} />
              </label>
            </div>

            <div className="clr-subtitle">Controls</div>
            <div className="clr-row wrap">
              {["left","right","pause"].map((k) => (
                <button
                  key={k}
                  className={`clr-chip ${waitingFor === k ? "waiting" : ""}`}
                  onClick={() => { sound.click(); setWaitingFor(k); }}
                >
                  {waitingFor === k ? `Press new key for ${k}…` : `Remap ${k}: ${keybinds[k]}`}
                </button>
              ))}
              <label className="clr-check">
                <input type="checkbox" checked={tiltControl} onChange={(e) => { sound.click(); setTiltControl(e.target.checked); }} />
                Tilt to move
              </label>
              <label className="clr-check">
                <input type="checkbox" checked={haptics} onChange={(e) => { sound.click(); setHaptics(e.target.checked); }} />
                Haptics (vibration)
              </label>
            </div>

            <div className="clr-subtitle">Accessibility</div>
            <div className="clr-row wrap">
              <label className="clr-check">
                <input type="checkbox" checked={reducedMotion} onChange={(e) => { sound.click(); setReducedMotion(e.target.checked); }} />
                Reduced motion
              </label>
              <label className="clr-check">
                <input type="checkbox" checked={colorBlind} onChange={(e) => { sound.click(); setColorBlind(e.target.checked); }} />
                Color-blind mode
              </label>
              <label className="clr-slider">
                UI scale
                <input type="range" min="0.85" max="1.3" step="0.05" value={uiScale} onChange={(e) => { setUiScale(+e.target.value); }} />
              </label>
            </div>

            <div className="clr-subtitle">Performance</div>
            <div className="clr-row">
              <label className="clr-slider">
                FPS cap: {targetFps}
                <input type="range" min="30" max="90" step="15" value={targetFps} onChange={(e) => { sound.click(); setTargetFps(+e.target.value); }} />
              </label>
              <label className="clr-check">
                <input type="checkbox" checked={debug} onChange={(e) => { sound.click(); setDebug(e.target.checked); }} />
                Debug overlay
              </label>
            </div>

            <details className="clr-howto">
              <summary onClick={() => sound.click()}>How to play</summary>
              <div className="clr-howto-body">
                Move between {LANES} lanes, avoid asteroids, collect planets for points, and grab powerups.
                <br/>Keys: {keybinds.left}/{keybinds.right}, Pause: {(keybinds.pause||"P").toUpperCase()}.
                <br/>On mobile: swipe or use on-screen arrows; optional tilt.
              </div>
            </details>
          </div>
        </div>
      )}

      {showTutorial && (
        <div className="clr-overlay">
          <div className="clr-panel">
            <div className="clr-title">Welcome, Pilot! 🛰️</div>
            <div className="clr-howto-body" style={{marginTop:8}}>
              <b>Move</b> with {keybinds.left}/{keybinds.right}, swipe on mobile, or use the on-screen arrows.
              Avoid asteroids, collect planets, grab shields & boosts.
            </div>
            <div className="clr-row">
              <button className="clr-large-btn" onClick={() => { sound.click(); setShowTutorial(false); }}>Got it</button>
              <label className="clr-check">
                <input
                  type="checkbox"
                  onChange={(e)=>{
                    sound.click();
                    if (e.target.checked) localStorage.setItem("clr_tutorial_done","1");
                    else localStorage.removeItem("clr_tutorial_done");
                  }}
                /> Don’t show again
              </label>
            </div>
          </div>
        </div>
      )}

      {/* Facts widget */}
      <div className="clr-facts-wrap">
        <button
          className="clr-astro-btn"
          onClick={() => { sound.click(); setShowFact((s) => !s); setHintSeen(true); }}
          aria-label="Show space facts"
        >
          <img src="/astronaut.png" alt="Astronaut" />
        </button>

        {!hintSeen && !showFact && (
          <div className="clr-bubble clr-bubble--hint">
            <p>Hi! Click on me to know some Interesting Facts about Space! <span>🪐</span></p>
            <span className="clr-bubble-arrow" />
          </div>
        )}

        {showFact && (
          <div className="clr-bubble">
            <header className="clr-bubble-head">
              <span>🚀 Space Fact</span>
              <div className="clr-spacer" />
              <button className="clr-chip" onClick={() => { sound.click(); setFactsPaused((p) => !p); }}>
                {factsPaused ? "Resume" : "Pause"}
              </button>
              <button className="clr-chip" onClick={() => { sound.click(); setFactIdx((i) => (i + 1) % SPACE_FACTS.length); }}>
                Next
              </button>
              <button className="clr-chip" onClick={() => { sound.click(); setShowFact(false); }}>
                Close
              </button>
            </header>
            <div className="clr-bubble-body">{SPACE_FACTS[factIdx]}</div>
            <footer className="clr-bubble-foot">Auto-rotates every 12s {factsPaused ? "(paused)" : ""}</footer>
            <span className="clr-bubble-arrow" />
          </div>
        )}
      </div>
    </div>
  );
}