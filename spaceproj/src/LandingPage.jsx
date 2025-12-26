// src/LandingPage.jsx
import { useEffect, useRef, useState } from "react";
import "./LandingPage.css";

/* ------------------------ Utility Hooks (inline) ------------------------ */

function useTypewriter(text, speed = 90, startDelay = 200) {
  const [displayText, setDisplayText] = useState("");

  useEffect(() => {
    let animationFrameId;
    let startTime;
    let cancelled = false;

    const animate = (timestamp) => {
      if (!startTime) startTime = timestamp + startDelay;
      const elapsed = timestamp - startTime;

      if (elapsed < 0) {
        animationFrameId = requestAnimationFrame(animate);
        return;
      }

      const charactersToShow = Math.min(text.length, Math.floor(elapsed / speed));
      if (!cancelled) setDisplayText(text.slice(0, charactersToShow));

      if (charactersToShow < text.length) {
        animationFrameId = requestAnimationFrame(animate);
      }
    };

    animationFrameId = requestAnimationFrame(animate);
    return () => {
      cancelled = true;
      if (animationFrameId) cancelAnimationFrame(animationFrameId);
    };
  }, [text, speed, startDelay]);

  return displayText;
}

function useCountUp(target = 100, duration = 1200, isVisible = false) {
  const [count, setCount] = useState(0);
  const rafRef = useRef();

  useEffect(() => {
    if (!isVisible) {
      setCount(0);
      return;
    }
    const start = performance.now();

    const tick = (now) => {
      const t = Math.min((now - start) / duration, 1);
      const eased = 1 - Math.pow(1 - t, 4); // easeOutQuart
      setCount(Math.round(target * eased));
      if (t < 1) rafRef.current = requestAnimationFrame(tick);
    };

    rafRef.current = requestAnimationFrame(tick);
    return () => rafRef.current && cancelAnimationFrame(rafRef.current);
  }, [target, duration, isVisible]);

  return count;
}

function useIntersectionObserver(options = {}) {
  const [isIntersecting, setIsIntersecting] = useState(false);
  const ref = useRef(null);

  useEffect(() => {
    const el = ref.current;
    if (!el) return;

    const obs = new IntersectionObserver(
      ([entry]) => setIsIntersecting(entry.isIntersecting),
      { threshold: 0.1, rootMargin: "50px", ...options }
    );

    obs.observe(el);
    return () => obs.unobserve(el);
  }, [options]);

  return [ref, isIntersecting];
}

function useStarfield() {
  const canvasRef = useRef(null);

  useEffect(() => {
    const canvas = canvasRef.current;
    if (!canvas) return;
    const ctx = canvas.getContext("2d");

    let stars = [];
    let raf;

    const resize = () => {
      const dpr = window.devicePixelRatio || 1;
      const rect = canvas.getBoundingClientRect();
      canvas.width = rect.width * dpr;
      canvas.height = rect.height * dpr;
      canvas.style.width = `${rect.width}px`;
      canvas.style.height = `${rect.height}px`;
      ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
      initStars();
    };

    const initStars = () => {
      const { width, height } = canvas.getBoundingClientRect();
      const count = Math.min(200, Math.floor((width * height) / 1000));
      stars = Array.from({ length: count }, () => ({
        x: Math.random() * width,
        y: Math.random() * height,
        speed: Math.random() * 0.5 + 0.1,
        size: Math.random() * 1.5 + 0.4,
        z: Math.random() * 3 + 1,
      }));
    };

    const draw = () => {
      const { width, height } = canvas.getBoundingClientRect();
      ctx.clearRect(0, 0, width, height);

      for (const s of stars) {
        s.x -= s.speed;
        if (s.x < -10) {
          s.x = width + 10;
          s.y = Math.random() * height;
        }
        const alpha = 1 - s.z / 4;
        ctx.beginPath();
        ctx.arc(s.x, s.y, s.size, 0, Math.PI * 2);
        ctx.fillStyle = `rgba(255,255,255,${alpha})`;
        ctx.fill();
      }
      raf = requestAnimationFrame(draw);
    };

    resize();
    draw();
    window.addEventListener("resize", resize);
    return () => {
      window.removeEventListener("resize", resize);
      if (raf) cancelAnimationFrame(raf);
    };
  }, []);

  return canvasRef;
}

/* ------------------------------ Component ------------------------------ */

export default function LandingPage() {
  const [isMenuOpen, setIsMenuOpen] = useState(false);

  // Custom hooks
  const typedText = useTypewriter("COSMEX", 100, 300);
  const starCanvasRef = useStarfield();
  const [statsRef, statsVisible] = useIntersectionObserver({ threshold: 0.3 });
  const [featuresRef, featuresVisible] = useIntersectionObserver({ threshold: 0.2 });

  // Count-up values
  const missionsCount = useCountUp(128, 1500, statsVisible);
  const discoveriesCount = useCountUp(352, 1500, statsVisible);
  const partnersCount = useCountUp(42, 1500, statsVisible);

  // Menu handlers
  const toggleMenu = () => setIsMenuOpen((p) => !p);
  const closeMenu = () => setIsMenuOpen(false);

  // Prevent body scroll when menu is open
  useEffect(() => {
    document.body.style.overflow = isMenuOpen ? "hidden" : "unset";
    return () => {
      document.body.style.overflow = "unset";
    };
  }, [isMenuOpen]);

  // Close menu on ESC
  useEffect(() => {
    const onEsc = (e) => e.key === "Escape" && closeMenu();
    document.addEventListener("keydown", onEsc);
    return () => document.removeEventListener("keydown", onEsc);
  }, []);

  const revealClass = (v) => `reveal ${v ? "is-visible" : ""}`;

  // Decide destination at click-time based on session
  const handleExploreClick = (e) => {
    e.preventDefault();
    closeMenu();
    const authed = sessionStorage.getItem("auth") === "1";
    window.location.href = authed ? "/app" : "/login-signup";
  };

  const features = [
    {
      title: "Real-time Starfield",
      description:
        "A shimmering canvas that gently parallaxes with your cursor, creating an immersive space experience.",
    },
    {
      title: "Cinematic Typography",
      description:
        "Futuristic headings tuned for clarity in low-light cockpits and high-resolution displays.",
    },
    {
      title: "Planet Fact Cards",
      description:
        "Comprehensive data including orbit, gravity, day length, and moons—all at your fingertips.",
    },
    {
      title: "Responsive Orbits",
      description:
        "Layouts that scale seamlessly from mobile devices to large command deck displays.",
    },
    {
      title: "Accessible by Design",
      description:
        "Keyboard friendly, readable contrast, and support for reduced motion preferences.",
    },
    {
      title: "Ready for Launch",
      description:
        "Clean, modular structure that integrates with any mission stack effortlessly.",
    },
  ];

  return (
    <div className="lp-page">
      <header className="lp" id="home">
        {/* Background Image */}
        <div className="lp__bg" aria-hidden="true">
          <img
            className="lp__bg-img"
            src="/astronaut-4k.png"
            alt="Astronaut in space"
            loading="eager"
            decoding="async"
            onError={(e) => {
              e.currentTarget.style.display = "none";
            }}
          />
        </div>

        {/* Starfield */}
        <canvas className="lp__stars" ref={starCanvasRef} aria-hidden="true" />

        {/* Overlay Veil */}
        <div className="lp__veil" aria-hidden="true" />

        {/* Navigation */}
        <nav className="lp__nav" role="navigation" aria-label="Main navigation">
          <a className="lp__brand" href="#home" onClick={closeMenu}>
            <img src="/astronaut.png" alt="NASA Logo" />
            <span>COSMEX</span>
          </a>

          <button
            className={`lp__burger ${isMenuOpen ? "is-open" : ""}`}
            aria-label="Toggle menu"
            aria-expanded={isMenuOpen}
            onClick={toggleMenu}
            type="button"
          >
            <span aria-hidden="true"></span>
            <span aria-hidden="true"></span>
            <span aria-hidden="true"></span>
          </button>

          <ul className={`lp__links ${isMenuOpen ? "is-open" : ""}`} id="main-navigation">
            <li>
              <a href="#home" onClick={closeMenu}>
                Home
              </a>
            </li>
            <li>
              <a href="#mission" onClick={closeMenu}>
                Our Mission
              </a>
            </li>
            <li>
              <a href="#gallery" onClick={closeMenu}>
                Gallery
              </a>
            </li>
            <li>
              <a href="#contact" onClick={closeMenu}>
                Contact
              </a>
            </li>
          </ul>
        </nav>

        {/* Hero Section */}
        <section className="lp__hero" aria-labelledby="main-title">
          <div className="lp__hero-content">
            <h1 id="main-title" className="lp__title">
              {typedText}
              <span className="lp__cursor" aria-hidden="true"></span>
            </h1>
            <p className="lp__subtitle">
              Science is a beautiful gift to humanity. We explore the unknown for the benefit of all.
            </p>

            {/* CTA that routes based on login state */}
            <a href="/login-signup" className="lp__cta" onClick={handleExploreClick}>
              Explore the Universe →
            </a>
          </div>
        </section>
      </header>

      {/* Stats Section */}
      <section
        ref={statsRef}
        className={`lp__stats ${revealClass(statsVisible)}`}
        aria-labelledby="stats-title"
      >
        <div className="lp__stats-grid">
          <div className="lp__stat" style={{ transitionDelay: "100ms" }}>
            <div className="lp__stat-value">{missionsCount}+</div>
            <div className="lp__stat-label">Space Missions</div>
          </div>
          <div className="lp__stat" style={{ transitionDelay: "300ms" }}>
            <div className="lp__stat-value">{discoveriesCount}+</div>
            <div className="lp__stat-label">Discoveries</div>
          </div>
          <div className="lp__stat" style={{ transitionDelay: "500ms" }}>
            <div className="lp__stat-value">{partnersCount}+</div>
            <div className="lp__stat-label">Global Partners</div>
          </div>
        </div>
      </section>

      {/* Features Section */}
      <section id="mission" ref={featuresRef} className="lp__section" aria-labelledby="features-title">
        <h2 id="features-title" className={`lp__section-title ${revealClass(featuresVisible)}`}>
          On-board Instruments
        </h2>
        <p className={`lp__section-sub ${revealClass(featuresVisible)}`}>
          Built for curious minds and midnight astronauts. Explore the cosmos with cutting-edge technology.
        </p>

        <div className="lp__features">
          {features.map((feature, index) => (
            <article
              key={index}
              className={`lp__card ${revealClass(featuresVisible)}`}
              style={{ transitionDelay: `${100 + index * 100}ms` }}
            >
              <div className="lp__icon" aria-hidden="true">
                ✦
              </div>
              <h3>{feature.title}</h3>
              <p>{feature.description}</p>
            </article>
          ))}
        </div>
      </section>

      {/* Footer */}
      <footer className="lp__footer" id="contact">
        <div className="lp__footer-inner">
          <a href="#home" className="lp__footer-brand">
            <span className="lp__footer-dot" aria-hidden="true"></span>
            Cosmex
          </a>

          <nav className="lp__socials" aria-label="Social media links">
            <a href="https://github.com/fahadimran031" target="_blank" rel="noopener noreferrer">
              GitHub
            </a>
            <a href="https://twitter.com/" target="_blank" rel="noopener noreferrer">
              Twitter
            </a>
            <a href="https://www.linkedin.com/in/mohd-fahad-ahmed-91396b263" target="_blank" rel="noopener noreferrer">
              LinkedIn
            </a>
            <a href="https://instagram.com/fahadimr.an" target="_blank" rel="noopener noreferrer">
              Instagram
            </a>
          </nav>

          <p className="lp__credits">
            © {new Date().getFullYear()} Cosmex — Created by <strong>Mohd Fahad Ahmed</strong>
          </p>
        </div>
      </footer>
    </div>
  );
}
