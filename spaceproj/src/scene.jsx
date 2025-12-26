// src/Scene.jsx
import { Canvas } from '@react-three/fiber'
import { OrbitControls } from '@react-three/drei'
import RotatingBox from './RotatingBox'

export default function Scene() {
  return (
    <Canvas
      style={{ height: '500px' }}
      gl={{ preserveDrawingBuffer: true }}
      onCreated={({ gl }) => {
        gl.setClearColor('white')  // sets white background color
      }}
    >
  
    <ambientLight />
      <pointLight position={[10, 10, 10]} />
      <RotatingBox />
      <OrbitControls />
    
</Canvas>

    
    
  )
}
