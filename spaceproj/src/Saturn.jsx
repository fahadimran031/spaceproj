import React, { useRef } from 'react';
import { useLoader, useFrame } from '@react-three/fiber';
import * as THREE from 'three';

export default function Saturn({ animatedPosition = [0, 0, 0], textureUrl }) {
  const meshRef = useRef();
  const ringRef = useRef();
  const planetTexture = useLoader(THREE.TextureLoader, textureUrl);

  // Auto-rotate Saturn and its rings
  useFrame(() => {
    if (meshRef.current) meshRef.current.rotation.y += 0.005;
    if (ringRef.current) ringRef.current.rotation.z += 0.003;
  });

  return (
    <group position={animatedPosition}>
      {/* Saturn sphere */}
      <mesh ref={meshRef}>
        <sphereGeometry args={[1, 32, 32]} />
        <meshStandardMaterial 
          map={planetTexture} 
          roughness={0.7} 
          metalness={0.1} 
        />
      </mesh>
      
      {/* Saturn rings */}
      <mesh ref={ringRef} rotation={[Math.PI / 2, 0, 0]} scale={[4, 4, 4]}>
        <ringGeometry args={[1.2, 2.5, 64]} />
        <meshStandardMaterial 
          color="yellow"
          side={THREE.DoubleSide}
          transparent={true}
          opacity={0.8}
        />
      </mesh>
    </group>
  );
}