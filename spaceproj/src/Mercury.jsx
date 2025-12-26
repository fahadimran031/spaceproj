import { useRef } from 'react';
import { useLoader, useFrame } from '@react-three/fiber';
import { useSpring, a } from '@react-spring/three';
import * as THREE from 'three';

export default function Mercury({ animatedPosition = [0, -3.5, 0], textureUrl = '/mercury.jpg' }) {
  const meshRef = useRef();
  const texture = useLoader(THREE.TextureLoader, textureUrl);

  useFrame(() => {
    meshRef.current.rotation.x += 0.002;
    meshRef.current.rotation.y += 0.002;
    // meshRef.current.rotation.x += 0.002;
  });

  const { position } = useSpring({
    position: animatedPosition,
    config: { tension: 80, friction: 20 }
  });

  return (
    <a.group position={position}>
      <mesh ref={meshRef} scale={[4, 4, 4]}>
        <sphereGeometry args={[1, 32, 32]} />
        <meshStandardMaterial
          map={texture}
          roughness={0.7}
          metalness={0.1}
        />
      </mesh>
      <mesh scale={[4, 4, 4]}>
        <sphereGeometry args={[1, 32, 32]} />
        <meshBasicMaterial
          color={0x88aaff}
          transparent
          opacity={0.1}
          side={THREE.BackSide}
        />
      </mesh>
    </a.group>
  );
}