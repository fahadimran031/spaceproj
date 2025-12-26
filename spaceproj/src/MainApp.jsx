// src/MainApp.jsx
import React, { useEffect, useRef, useState } from 'react';
import { Canvas } from '@react-three/fiber';
import { OrbitControls, Stars } from '@react-three/drei';
import PlanetModel from './PlanetModel';
import './App.css';
import { useInView } from 'react-intersection-observer';
import Card from './Card';
import Navbar from './Navbar';
import { useSpring, animated } from '@react-spring/web';

const planetData = [
  {
    name: 'Mercury',
    texture: '/mercury.jpeg',
    topFacts: [
      "A year is shorter than a day.",
      "It has ice in shadowed craters."
    ],
    leftFacts: [
      "Closest planet to the Sun — about 57.9 million km away.",
      "No atmosphere to retain heat, so it has extreme temperature differences (−173°C at night to 427°C during the day).",
      "Smallest planet in the solar system.",
      "No moons or rings.",
      "A year on Mercury is just 88 Earth days.",
      "Surface is heavily cratered, similar to Earth's Moon.",
      "Has a weak magnetic field."
    ]
  },
  {
    name: 'Venus',
    texture: '/venus.jpeg',
    topFacts: [
      "Hottest planet in the solar system.",
      "Rotates backwards."
    ],
    leftFacts: [
      "Second planet from the Sun.",
      "Hottest planet in the solar system (average surface temperature ~465°C).",
      "Thick, toxic atmosphere mostly of carbon dioxide with clouds of sulfuric acid.",
      "Rotates backwards (retrograde rotation) compared to most planets.",
      "A day on Venus is longer than its year (243 Earth days to rotate once, 225 Earth days to orbit the Sun).",
      "No moons or rings.",
      "Surface pressure is about 92 times that of Earth."
    ]
  },
  {
    name: 'Earth',
    texture: '/earth_daymap.jpeg',
    topFacts: [
      "Only planet known to support life.",
      "71% of surface is covered by water."
    ],
    leftFacts: [
      "Third planet from the Sun.",
      "Only planet known to support life.",
      "71% of surface is covered by water.",
      "Atmosphere is mostly nitrogen and oxygen.",
      "Has one natural satellite: the Moon.",
      "Strong magnetic field protects from solar wind.",
      "Experiences plate tectonics and active volcanism."
    ]
  },
  {
    name: 'Mars',
    texture: '/mars.jpeg',
    topFacts: [
      "Known as the Red Planet.",
      "Has the tallest volcano: Olympus Mons."
    ],
    leftFacts: [
      "Fourth planet from the Sun.",
      "Known as the Red Planet due to iron oxide (rust) on its surface.",
      "Has the tallest volcano in the solar system: Olympus Mons.",
      "Home to the largest canyon: Valles Marineris.",
      "Has two small moons: Phobos and Deimos.",
      "Thin atmosphere, mostly carbon dioxide.",
      "Evidence suggests it once had liquid water on its surface."
    ]
  },
  {
    name: 'Jupiter',
    texture: '/jupiter.jpeg',
    topFacts: [
      "Largest planet in the solar system.",
      "Has a giant storm: the Great Red Spot."
    ],
    leftFacts: [
      "Fifth planet from the Sun.",
      "Largest planet in the solar system.",
      "A gas giant composed mostly of hydrogen and helium.",
      "Famous for the Great Red Spot, a giant storm.",
      "Has at least 79 moons, including Ganymede (the largest moon in the solar system).",
      "Has faint rings.",
      "Strongest magnetic field of any planet."
    ]
  },
  {
    name: 'Saturn',
    texture: '/saturn.jpeg',
    topFacts: [
      "Famous for its rings.",
      "Has over 80 moons."
    ],
    leftFacts: [
      "Sixth planet from the Sun.",
      "Second largest planet in the solar system.",
      "Famous for its prominent ring system.",
      "A gas giant composed mostly of hydrogen and helium.",
      "Has at least 83 moons, including Titan (larger than Mercury).",
      "Lowest density of any planet; would float in water.",
      "Winds can reach speeds of 1,800 km/h (1,100 mph)."
    ]
  },
  {
    name: 'Uranus',
    texture: '/uranus.png',
    topFacts: [
      "Rotates on its side.",
      "Has a blue-green color due to methane."
    ],
    leftFacts: [
      "Seventh planet from the Sun.",
      "An ice giant with a blue-green color due to methane in its atmosphere.",
      "Rotates on its side (axial tilt of 98 degrees).",
      "Coldest atmosphere of any planet in the solar system.",
      "Has at least 27 moons.",
      "Faint ring system.",
      "Takes 84 Earth years to orbit the Sun."
    ]
  },
  {
    name: 'Neptune',
    texture: '/neptune.jpeg',
    topFacts: [
      "Farthest planet from the Sun.",
      "Has the strongest winds in the solar system."
    ],
    leftFacts: [
      "Eighth and farthest known planet from the Sun.",
      "An ice giant with a deep blue color due to methane.",
      "Has the strongest winds in the solar system (up to 2,100 km/h or 1,300 mph).",
      "Has at least 14 moons, including Triton (which orbits backward).",
      "Faint ring system.",
      "Discovered in 1846.",
      "Takes 165 Earth years to orbit the Sun."
    ]
  }
];

function PlanetSection({ planet, idx, setSectionRef }) {
  const [ref, inView] = useInView({ triggerOnce: true, threshold: 0.1 });

  const combinedRef = (node) => {
    setSectionRef(node);
    ref(node);
  };

  const leftSpring = useSpring({
    opacity: inView ? 1 : 0,
    transform: inView ? 'translateX(0)' : 'translateX(-60px)',
    delay: 100,
    config: { tension: 120, friction: 18 }
  });

  const planetSpring = useSpring({
    opacity: inView ? 1 : 0,
    transform: inView ? 'scale(1)' : 'scale(0.8)',
    delay: 300,
    config: { tension: 120, friction: 18 }
  });

  const rightSpring = useSpring({
    opacity: inView ? 1 : 0,
    transform: inView ? 'translateX(0)' : 'translateX(60px)',
    delay: 500,
    config: { tension: 120, friction: 18 }
  });

  return (
    <section ref={combinedRef} className="planet-section">
      <div className="planet-grid">
        {/* Left Card */}
        <animated.div className="planet-left-card unique-font" style={leftSpring}>
          <div className="planet-left-title">{planet.name}</div>
          <ul className="planet-left-facts">
            {planet.leftFacts.map((fact) => (
              <li key={fact}>{fact}</li>
            ))}
          </ul>
        </animated.div>

        {/* 3D Planet Canvas */}
        <animated.div className="planet-canvas-wrapper" style={planetSpring}>
          <Canvas className="planet-canvas" camera={{ position: [0, 0, 15], fov: 20 }}>
            <Stars radius={100} depth={50} count={2000} />
            <ambientLight intensity={0.5} />
            <directionalLight position={[0, 20, 15]} intensity={3} color="#FFA200" />
            <PlanetModel textureUrl={planet.texture} />
            <OrbitControls enablePan={false} minPolarAngle={Math.PI / 2} maxPolarAngle={Math.PI / 2} />
          </Canvas>
        </animated.div>

        {/* Right Card */}
        <animated.div className="planet-right-card unique-font" style={rightSpring}>
          <div className="planet-right-title">Quick Info</div>
          <div>Order from Sun: {idx + 1}</div>
          <div>Number of Facts: {planet.leftFacts.length}</div>
        </animated.div>
      </div>
    </section>
  );
}

export default function MainApp() {
  const sectionRefs = useRef([]);
  if (sectionRefs.current.length !== planetData.length) {
    sectionRefs.current = Array(planetData.length).fill(null);
  }

  // ===== Welcome header animation =====
  const [showWelcome, setShowWelcome] = useState(false);
  useEffect(() => {
    const timer = setTimeout(() => setShowWelcome(true), 800);
    return () => clearTimeout(timer);
  }, []);
  const welcomeSpring = useSpring({
    from: { opacity: 0, transform: 'translateY(-60px)' },
    to: {
      opacity: showWelcome ? 1 : 0,
      transform: showWelcome ? 'translateY(0)' : 'translateY(-100px)'
    },
    config: { tension: 100, friction: 20 }
  });

  const handleCardClick = (idx) => {
    const node = sectionRefs.current[idx];
    if (node) {
      node.scrollIntoView({ behavior: 'smooth', block: 'center' });
    }
  };

  // ===== Footer intersection to bump astronauts up =====
  const footerRef = useRef(null);
  const [footerNear, setFooterNear] = useState(false);
  useEffect(() => {
    const el = footerRef.current;
    if (!el) return;
    const obs = new IntersectionObserver(
      (entries) => {
        setFooterNear(entries[0].isIntersecting);
      },
      { root: null, threshold: 0.05 }
    );
    obs.observe(el);
    return () => obs.disconnect();
  }, []);

// ===== TTS: play /imp33.mp3 on first load with graceful fallback =====
const audioRef = useRef(null);
const [audioPrompt, setAudioPrompt] = useState(false);

useEffect(() => {
  const authed = sessionStorage.getItem("auth") === "1";
  const alreadyPlayed = sessionStorage.getItem("loginAudioPlayed") === "1";

  // ✅ only play if logged in AND not played yet
  if (!authed || alreadyPlayed) return;

  const audio = new Audio("/imp33.mp3");
  audio.preload = "auto";
  audioRef.current = audio;

  const markPlayed = () => {
    sessionStorage.setItem("loginAudioPlayed", "1");
    setAudioPrompt(false);
  };

  const tryPlay = () => {
    audio
      .play()
      .then(markPlayed)
      .catch(() => {
        // Autoplay blocked → wait for first interaction
        setAudioPrompt(true);

        const unlock = () => {
          audio.play().finally(markPlayed);
          window.removeEventListener("pointerdown", unlock);
          window.removeEventListener("keydown", unlock);
        };

        window.addEventListener("pointerdown", unlock, { once: true });
        window.addEventListener("keydown", unlock, { once: true });
      });
  };

  const t = setTimeout(tryPlay, 900);

  return () => {
    clearTimeout(t);
    audio.pause();
  };
}, []);

  return (
    <div className="app-root">
      {/* Background Video */}
      <video className="bg-video" autoPlay loop muted playsInline>
        <source src="/bg.mp4" type="video/mp4" />
        Your browser does not support the video tag.
      </video>

      <Navbar />

      {/* Welcome Header */}
      {showWelcome && (
        <header className="welcome-wrap" aria-live="polite">
          <animated.h1 className="unique-font welcome-title" style={welcomeSpring}>
            Welcome to the Cosmex
          </animated.h1>
        </header>
      )}

      {/* Autoplay fallback prompt */}
      {audioPrompt && (
        <button
          className="sound-toast"
          onClick={handleEnableAudioClick}
          aria-label="Enable audio greeting"
        >
          🔊 Enable audio
        </button>
      )}

      {/* Top Cards */}
      <div className="top-cards">
        {planetData.map((planet, idx) => (
          <Card
            key={planet.name}
            title={planet.name}
            delay={600 + idx * 200}
            content={
              <ul className="planet-card-facts">
                {planet.topFacts.map((fact) => (
                  <li key={fact}>{fact}</li>
                ))}
              </ul>
            }
            onClick={() => handleCardClick(idx)}
          />
        ))}
      </div>

      {/* Planet Sections */}
      <div className="planet-sections">
        {planetData.map((planet, idx) => (
          <PlanetSection
            key={planet.name}
            planet={planet}
            idx={idx}
            setSectionRef={(node) => {
              sectionRefs.current[idx] = node;
            }}
          />
        ))}
      </div>

      {/* Left Astronaut (Solar System) */}
      <div
        className={`floating-astronaut left ${footerNear ? 'footer-bump' : ''}`}
        onClick={() => (window.location.href = '/solar-system')}
        title="Explore the Solar System"
        aria-label="Explore the Solar System"
      >
        <div className="astronaut-chat-bubble-left">
          Hi! Click on me if you want to see the whole Solar System 🌌
        </div>
        <img src="/astronaut.png" alt="Astronaut Solar System" />
      </div>

      {/* Right Astronaut (Space Game) */}
      <div
        className={`floating-astronaut right ${footerNear ? 'footer-bump' : ''}`}
        onClick={() => (window.location.href = '/space-game')}
        title="Play the Game!"
        aria-label="Play the Game"
      >
        <div className="astronaut-chat-bubble-right">
          Hey! Click on me to play the game 🚀🎮
        </div>
        <img src="/astronaut.png" alt="Astronaut Game" />
      </div>

      {/* Footer */}
      <footer className="footer" ref={footerRef}>
        <div className="footer-content">
          <div>
            <img src="/astronaut.png" alt="Cosmex" className="footer-logo" />
            <span className="footer-brand">
              Cosmex &copy; {new Date().getFullYear()}
            </span>
          </div>
          <div>
            <a
              href="mailto:shamsimran179@gmail.com"
              className="footer-link"
              target="_blank"
              rel="noopener noreferrer"
            >
              Contact
            </a>
            <a
              href="https://www.linkedin.com/in/mohd-fahad-ahmed-91396b263"
              className="footer-link"
              target="_blank"
              rel="noopener noreferrer"
            >
              LinkedIn
            </a>
            <a
              href="https://github.com/fahadimran031"
              className="footer-link"
              target="_blank"
              rel="noopener noreferrer"
            >
              GitHub
            </a>
          </div>
          <div className="footer-note">
            Designed &amp; Built by <b>Fahad Ahmed</b> — Powered by React &amp; Three.js
          </div>
        </div>
      </footer>
    </div>
  );
}
