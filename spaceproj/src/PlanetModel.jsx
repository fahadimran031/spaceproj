import React, { useRef } from 'react';
import { useLoader, useFrame } from '@react-three/fiber';
import { TextureLoader } from 'three';

export default function PlanetModel({ textureUrl }) {
  const colorMap = useLoader(TextureLoader, textureUrl);
  const meshRef = useRef();

  useFrame(() => {
    if (meshRef.current) {
      meshRef.current.rotation.y -= 0.003; 
      meshRef.current.rotation.x -= 0.003; // Adjust speed as needed
    }
  });

  return (
    <mesh ref={meshRef}>
      <sphereGeometry args={[3, 64, 64]} />
      <meshStandardMaterial map={colorMap} />
    </mesh>
  );
}