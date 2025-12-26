import React, { useEffect, useRef, useState } from 'react';
import * as THREE from 'three';
import { OrbitControls } from 'three/examples/jsm/controls/OrbitControls';
import { useNavigate } from 'react-router-dom';
import './SolarSystem.css';

export default function SolarSystem() {
  const mountRef = useRef(null);
  const navigate = useNavigate();

  const [isLoading, setIsLoading] = useState(true);

  // JS typewriter for the title (starts after loader)
  const [typedText, setTypedText] = useState('');
  const [isTyping, setIsTyping] = useState(false);

  // hover + lock for facts card
  const [hoveredBody, setHoveredBody] = useState(null);  // string: 'Sun' or planet name
  const [lockedBody, setLockedBody] = useState(null);    // string when locked

  // meshes by name for distance to Earth
  const bodyMeshMapRef = useRef({});
  useEffect(() => {
    // 🎵 Play intro sound when component mounts
    const audio = new Audio('/imp3.mp3');
    audio.volume = 0.7; // adjust volume (0.0 – 1.0)
    audio.play().catch(err => {
      // some browsers block autoplay until user interacts
      console.log('Autoplay blocked:', err);
    });

    // cleanup (stop if navigating away quickly)
    return () => {
      audio.pause();
      audio.currentTime = 0;
    };
  }, []);
  // facts (added Sun, kept your planets)
  const FACTS = {
    Sun:     { gravity: 274,  moons: 0,   dayHours: 609.12, yearDays: '—',     img: '/sun.jpg' },
    Mercury: { gravity: 3.7,  moons: 0,   dayHours: 1407.6, yearDays: 87.97,   img: '/mercury.jpeg' },
    Venus:   { gravity: 8.87, moons: 0,   dayHours: 5832.5, yearDays: 224.7,   img: '/venus.jpeg' },
    Earth:   { gravity: 9.81, moons: 1,   dayHours: 23.93,  yearDays: 365.25,  img: '/earth_daymap.jpeg' },
    Mars:    { gravity: 3.71, moons: 2,   dayHours: 24.62,  yearDays: 686.98,  img: '/mars.jpeg' },
    Jupiter: { gravity: 24.79,moons: 95,  dayHours: 9.93,   yearDays: 4332.6,  img: '/jupiter.jpeg' },
    Saturn:  { gravity: 10.44,moons: 146, dayHours: 10.7,   yearDays: 10759,   img: '/saturn.jpeg' },
    Uranus:  { gravity: 8.69, moons: 27,  dayHours: 17.24,  yearDays: 30687,   img: '/uranus.png' },
    Neptune: { gravity: 11.15,moons: 14,  dayHours: 16.11,  yearDays: 60190,   img: '/neptune.jpeg' },
  };

  // display-only scale for distance calculation
  const KM_PER_SCENE_UNIT = 15_000_000;

  function getSimDistanceEarthKm(name) {
    const earth = bodyMeshMapRef.current['Earth'];
    const other = bodyMeshMapRef.current[name];
    if (!earth || !other) return null;
    const a = earth.position, b = other.position;
    const dx = a.x - b.x, dy = a.y - b.y, dz = a.z - b.z;
    const distUnits = Math.sqrt(dx*dx + dy*dy + dz*dz);
    return distUnits * KM_PER_SCENE_UNIT;
  }

  function formatMillionsKm(km) {
    if (km == null || km !== km) return '—';
    const mk = km / 1_000_000;
    return `${mk.toFixed(mk >= 100 ? 0 : mk >= 10 ? 1 : 2)} million km`;
  }

  // start typing after textures load
  useEffect(() => {
    if (!isLoading) {
      const fullText = 'Welcome to the\nSpace';
      const speed = 70; // ms per char
      let i = 0;
      setTypedText('');
      setIsTyping(true);
      const id = setInterval(() => {
        i++;
        setTypedText(fullText.slice(0, i));
        if (i >= fullText.length) {
          clearInterval(id);
          setIsTyping(false);
        }
      }, speed);
      return () => clearInterval(id);
    }
  }, [isLoading]);

  useEffect(() => {
    const container = mountRef.current;
    const scene = new THREE.Scene();

    const camera = new THREE.PerspectiveCamera(
      60,
      container.clientWidth / container.clientHeight,
      0.1,
      2000
    );
    camera.position.set(0, 30, 50);

    const renderer = new THREE.WebGLRenderer({ antialias: true });
    renderer.setPixelRatio(Math.min(window.devicePixelRatio || 1, 2));
    renderer.setSize(container.clientWidth, container.clientHeight);
    renderer.setClearColor(0x000011);
    container.appendChild(renderer.domElement);

    const controls = new OrbitControls(camera, renderer.domElement);
    controls.enableZoom = true;
    controls.zoomSpeed = 0.6;
    controls.enablePan = false;

    scene.add(new THREE.AmbientLight(0x404040, 1));
    scene.add(new THREE.HemisphereLight(0xffffff, 0x444444, 1.5));

    // --- Sun (pickable)
    let sunMesh;
    const sunTexture = new THREE.TextureLoader().load('/sun.jpg', () => {
      setIsLoading(false);
    });
    sunMesh = new THREE.Mesh(
      new THREE.SphereGeometry(2.5, 64, 64),
      new THREE.MeshStandardMaterial({
        map: sunTexture,
        emissive: 0xffaa00,
        emissiveIntensity: 2,
      })
    );
    sunMesh.userData = { name: 'Sun' };
    scene.add(sunMesh);
    bodyMeshMapRef.current['Sun'] = sunMesh;

    // --- Stars
    const starVertices = [];
    for (let i = 0; i < 20000; i++) {
      starVertices.push(
        (Math.random() - 0.5) * 2000,
        (Math.random() - 0.5) * 2000,
        (Math.random() - 0.5) * 2000
      );
    }
    const starGeometry = new THREE.BufferGeometry();
    starGeometry.setAttribute('position', new THREE.Float32BufferAttribute(starVertices, 3));
    const stars = new THREE.Points(starGeometry, new THREE.PointsMaterial({ color: 0xffffff, size: 0.3 }));
    scene.add(stars);

    // --- Planets (pickable)
    const planetData = [
      { name: 'Mercury', radius: 0.4, distance: 6,  speed: 0.02,  texture: '/mercury.jpeg' },
      { name: 'Venus',   radius: 0.6, distance: 8,  speed: 0.015, texture: '/venus.jpeg' },
      { name: 'Earth',   radius: 0.6, distance: 10, speed: 0.01,  texture: '/earth_daymap.jpeg' },
      { name: 'Mars',    radius: 0.5, distance: 12, speed: 0.008, texture: '/mars.jpeg' },
      { name: 'Jupiter', radius: 1.4, distance: 16, speed: 0.005, texture: '/jupiter.jpeg' },
      { name: 'Saturn',  radius: 1.2, distance: 20, speed: 0.003, texture: '/saturn.jpeg' },
      { name: 'Uranus',  radius: 1.0, distance: 24, speed: 0.002, texture: '/uranus.png' },
      { name: 'Neptune', radius: 1.0, distance: 28, speed: 0.001, texture: '/neptune.jpeg' },
    ];

    const loader = new THREE.TextureLoader();
    const planets = [];

    planetData.forEach(({ name, radius, distance, speed, texture }) => {
      const geometry = new THREE.SphereGeometry(radius, 64, 64);
      const material = new THREE.MeshStandardMaterial({ map: loader.load(texture) });
      const mesh = new THREE.Mesh(geometry, material);
      mesh.userData = { name, radius, distance, speed };
      scene.add(mesh);

      bodyMeshMapRef.current[name] = mesh;

      const orbit = new THREE.Mesh(
        new THREE.RingGeometry(distance - 0.05, distance + 0.05, 64),
        new THREE.MeshBasicMaterial({ color: 0xffffff, side: THREE.DoubleSide, transparent: true, opacity: 0.2 })
      );
      orbit.rotation.x = Math.PI / 2;
      scene.add(orbit);

      planets.push({ name, mesh, distance, speed, radius, angle: Math.random() * Math.PI * 2 });
    });

    // --- Raycaster over pickables (sun + planets)
    const raycaster = new THREE.Raycaster();
    const pointer = new THREE.Vector2();

    const pickables = () => [sunMesh, ...planets.map(p => p.mesh)];

    const setPointerFromEvent = (event) => {
      const rect = renderer.domElement.getBoundingClientRect();
      const x = ((event.clientX - rect.left) / rect.width) * 2 - 1;
      const y = -((event.clientY - rect.top) / rect.height) * 2 + 1;
      pointer.set(x, y);
    };

    const onPointerMove = (event) => {
      if (lockedBody) return; // when locked, ignore hover updates
      setPointerFromEvent(event);
      pickables().forEach(obj => obj.updateMatrixWorld());
      raycaster.setFromCamera(pointer, camera);
      const intersects = raycaster.intersectObjects(pickables());
      setHoveredBody(intersects[0]?.object.userData.name ?? null);
    };

    // SINGLE CLICK: now does NOTHING (you asked to remove the camera snap)
    const onClick = () => {
      // intentionally empty
    };

    // DOUBLE CLICK: lock card on that body (Sun or planet)
    const onDblClick = (event) => {
      setPointerFromEvent(event);
      pickables().forEach(obj => obj.updateMatrixWorld());
      raycaster.setFromCamera(pointer, camera);
      const intersects = raycaster.intersectObjects(pickables());
      if (intersects.length > 0) {
        setLockedBody(intersects[0].object.userData.name);
      }
    };

    // Global: if locked, clicking outside the card unlocks
    const onGlobalMouseDown = (e) => {
      if (!lockedBody) return;
      const insideCard = e.target.closest?.('.planet-card');
      if (!insideCard) setLockedBody(null);
    };

    renderer.domElement.addEventListener('mousemove', onPointerMove);
    renderer.domElement.addEventListener('click', onClick);
    renderer.domElement.addEventListener('dblclick', onDblClick);
    window.addEventListener('mousedown', onGlobalMouseDown);

    const onResize = () => {
      const { clientWidth, clientHeight } = container;
      camera.aspect = clientWidth / clientHeight;
      camera.updateProjectionMatrix();
      renderer.setSize(clientWidth, clientHeight);
      renderer.setPixelRatio(Math.min(window.devicePixelRatio || 1, 2));
    };
    window.addEventListener('resize', onResize);

    // Animate loop
    const animate = () => {
      requestAnimationFrame(animate);
      planets.forEach(p => {
        p.angle += p.speed;
        p.mesh.position.x = p.distance * Math.cos(p.angle);
        p.mesh.position.z = p.distance * Math.sin(p.angle);
        p.mesh.rotation.y += 0.01;
      });
      controls.update();
      renderer.render(scene, camera);
    };
    animate();

    return () => {
      renderer.domElement.removeEventListener('mousemove', onPointerMove);
      renderer.domElement.removeEventListener('click', onClick);
      renderer.domElement.removeEventListener('dblclick', onDblClick);
      window.removeEventListener('mousedown', onGlobalMouseDown);
      window.removeEventListener('resize', onResize);
      if (container) container.removeChild(renderer.domElement);
      renderer.dispose();
    };
  }, [lockedBody]); // lockedBody affects hover handling

  // Active body for the card (locked has priority)
  const activeBodyName = lockedBody || hoveredBody;
  const activeFacts = activeBodyName ? FACTS[activeBodyName] : null;
  const activeDistKm = activeBodyName ? getSimDistanceEarthKm(activeBodyName) : null;

  return (
    <>
      {isLoading && (
        <div className="loader-overlay">
          <img className="loader-image" src="/base.gif" alt="Loading Animation" />
          Loading Solar System...
        </div>
      )}

      <div className="navbar">
        <div className="navbar-left">
          <img className="logo-image" src="/astronaut.png" alt="Cosmex Logo" />
          <div className="logo-text">Cosmex</div>
        </div>
      </div>

      {/* JS typewriter title */}
      <h1 className="welcome-solar-title">
        {typedText.split('\n').map((line, idx, arr) => (
          <React.Fragment key={idx}>
            {line}{idx < arr.length - 1 ? <br /> : null}
          </React.Fragment>
        ))}
        {isTyping && <span className="typing-caret" aria-hidden="true" />}
      </h1>

      <div
        ref={mountRef}
        className="canvas-container"
        aria-label="Three.js Solar System Canvas"
      />

      {/* single overlay: facts card */}
      {activeBodyName && activeFacts && (
        <div className={`planet-card ${lockedBody ? 'planet-card--locked' : ''}`}>
          <button
            className="planet-card__close"
            aria-label="Close planet card"
            onClick={() => setLockedBody(null)}
            title={lockedBody ? 'Unlock' : 'Close'}
          >
            ×
          </button>

          <img
            className="planet-card__img"
            src={activeFacts.img}
            alt={`${activeBodyName} image`}
            draggable="false"
          />

          <div className="planet-card__body">
            <h3 className="planet-card__title">{activeBodyName}</h3>
            <ul className="planet-card__facts">
              <li><strong>Surface gravity:</strong> {activeFacts.gravity} m/s²</li>
              <li><strong>Length of day:</strong> {activeFacts.dayHours} hours</li>
              <li><strong>Year length:</strong> {activeFacts.yearDays} Earth days</li>
              <li><strong>Moons:</strong> {activeFacts.moons}</li>
              <li>
                <strong>Distance to Earth:</strong> {formatMillionsKm(activeDistKm)}
                <span className="planet-card__note"> (simulation)</span>
              </li>
            </ul>
            {!lockedBody && <div className="planet-card__hint">Double-click a body to lock this card</div>}
            {lockedBody && <div className="planet-card__hint">Click anywhere outside the card to unlock</div>}
          </div>
        </div>
      )}

      <button className="astronaut-wrapper" onClick={() => navigate('/app')}>
        <div className="chat-bubble">Hi! Click on me to know the facts!</div>
        <img className="astronaut-image" src="/astronaut.png" alt="astronaut" />
      </button>

      <button className="astronaut-wrapper astronaut-wrapper--left" onClick={() => navigate('/chat')}>
        <div className="chat-bubble">Click Here! If you Have a Query</div>
        <img className="astronaut-image" src="/astronaut1.png" alt="astronaut" />
      </button>
    </>
  );
}
