// ============================================================
//  SCENE — wrapper du Canvas React Three Fiber.
//  Met en scène le ChaletModel avec un éclairage chaleureux "lumière de
//  montagne au lever du jour", un sol doux et des contrôles orbitaux.
//
//  Performance : dpr plafonné, ombres légères, frameloop "demand" possible.
//  Le Canvas est suspendu (Suspense) le temps du chargement des matériaux.
// ============================================================

import { Suspense, useRef } from 'react'
import { Canvas } from '@react-three/fiber'
import {
  Environment,
  OrbitControls,
  ContactShadows,
  Float,
  Html,
  useProgress,
} from '@react-three/drei'
import ChaletModel from './ChaletModel'

// Indicateur de chargement minimaliste affiché dans le Canvas
function Loader() {
  const { progress } = useProgress()
  return (
    <Html center>
      <div className="text-xs uppercase tracking-luxe text-bronze">
        {Math.round(progress)}%
      </div>
    </Html>
  )
}

export default function Scene({
  autoRotate = true,
  enableControls = true,
  className = '',
}) {
  // Position normalisée de la souris partagée avec le modèle (parallax)
  const pointer = useRef({ x: 0, y: 0 })

  const handlePointerMove = (e) => {
    const { innerWidth, innerHeight } = window
    pointer.current.x = (e.clientX / innerWidth) * 2 - 1
    pointer.current.y = -((e.clientY / innerHeight) * 2 - 1)
  }

  return (
    <div
      className={className}
      onPointerMove={handlePointerMove}
      // Améliore l'accessibilité tactile sans bloquer le scroll de la page
      style={{ touchAction: 'pan-y' }}
    >
      <Canvas
        shadows
        dpr={[1, 1.8]} // plafonne la résolution pour préserver la performance
        camera={{ position: [5.5, 2.2, 6], fov: 38 }}
        gl={{ antialias: true, alpha: true }}
      >
        {/* Éclairage chaleureux type aube alpine */}
        <ambientLight intensity={0.6} />
        <directionalLight
          position={[6, 8, 4]}
          intensity={1.6}
          color="#fff2dd"
          castShadow
          shadow-mapSize={[1024, 1024]}
        />
        <directionalLight position={[-6, 3, -4]} intensity={0.4} color="#dCE7f0" />

        <Suspense fallback={<Loader />}>
          {/* Float ajoute un balancement organique très léger */}
          <Float speed={1} rotationIntensity={0.15} floatIntensity={0.3}>
            <ChaletModel autoRotate={autoRotate} pointer={pointer} />
          </Float>

          {/* Reflets doux via un environnement clair */}
          <Environment preset="dawn" />
        </Suspense>

        {/* Ombre portée douce au sol pour ancrer le modèle */}
        <ContactShadows
          position={[0, -1.35, 0]}
          opacity={0.35}
          scale={12}
          blur={2.6}
          far={4}
          color="#5a4a36"
        />

        {enableControls && (
          <OrbitControls
            enablePan={false}
            enableZoom
            minDistance={5}
            maxDistance={11}
            minPolarAngle={Math.PI / 4}
            maxPolarAngle={Math.PI / 2.05}
            autoRotate={false}
            makeDefault
          />
        )}
      </Canvas>
    </div>
  )
}
