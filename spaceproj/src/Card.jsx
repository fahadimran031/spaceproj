import React, { useEffect, useState } from 'react';
import { useSpring, animated } from '@react-spring/web';
import './App.css';

export default function Card({ title = "Card Title", content = "Card content goes here.", style = {}, delay = 300, onClick }) {
  const [visible, setVisible] = useState(false);

  useEffect(() => {
    const timer = setTimeout(() => setVisible(true), delay);
    return () => clearTimeout(timer);
  }, [delay]);

  const spring = useSpring({
    opacity: visible ? 1 : 0,
    transform: visible ? 'translateY(0)' : 'translateY(40px)',
    config: { tension: 80, friction: 20 }
  });

  return (
    <animated.div
      className="custom-card"
      style={{
        ...style,
        ...spring
      }}
      onClick={onClick}
    >
      <h4 style={{ margin: 0, fontSize: '1.1rem' }}>{title}</h4>
      <div style={{ margin: '0.5rem 0 0 0', fontSize: '0.95rem' }}>
        {content}
      </div>
    </animated.div>
  );
}