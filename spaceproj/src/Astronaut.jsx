import React, { useEffect, useRef } from 'react';
import * as THREE from 'three';
import { GLTFLoader } from 'three/examples/jsm/loaders/GLTFLoader';

export default function Astronaut({ scene }) {
  useEffect(() => {
    const loader = new GLTFLoader();
    
    // Load the astronaut model
    loader.load(
      '/models/astronaut.glb', // You'll provide this path
      (gltf) => {
        const model = gltf.scene;
        model.scale.set(0.5, 0.5, 0.5); // Adjust scale as needed
        model.position.set(50, 0, 50); // Position it away from planets
        
        // Add animation if the model has it
        const mixer = new THREE.AnimationMixer(model);
        if (gltf.animations.length) {
          const action = mixer.clipAction(gltf.animations[0]);
          action.play();
        }
        
        scene.add(model);
      },
      undefined,
      (error) => {
        console.error('Error loading astronaut:', error);
      }
    );
  }, [scene]);

  return null;
}