// ============================================================
//  CHALET MODEL — modèle 3D procédural d'un chalet alpin contemporain.
//  Construit entièrement avec des primitives React Three Fiber (aucun
//  asset externe requis → lancement immédiat). Formes géométriques épurées :
//  socle de pierre, volume de bois, toiture monopente et grandes baies vitrées.
//
//  Le groupe réagit légèrement à la position de la souris (parallax doux)
//  pour une interaction premium sans nuire à la performance.
// ============================================================

import { useRef } from 'react'
import { useFrame } from '@react-three/fiber'
import { MeshTransmissionMaterial } from '@react-three/drei'
import * as THREE from 'three'

export default function ChaletModel({ autoRotate = true, pointer }) {
  const group = useRef()

  // Animation par frame : rotation auto + parallax doux vers la souris.
  useFrame((state, delta) => {
    if (!group.current) return

    // Rotation automatique lente
    if (autoRotate) {
      group.current.rotation.y += delta * 0.18
    }

    // Inclinaison subtile pilotée par la souris (amortie via lerp)
    const px = pointer?.current?.x ?? 0
    const py = pointer?.current?.y ?? 0
    group.current.rotation.x = THREE.MathUtils.lerp(
      group.current.rotation.x,
      py * 0.12,
      0.05
    )
    if (!autoRotate) {
      group.current.rotation.y = THREE.MathUtils.lerp(
        group.current.rotation.y,
        px * 0.5,
        0.05
      )
    }

    // Léger flottement vertical
    group.current.position.y = Math.sin(state.clock.elapsedTime * 0.6) * 0.06
  })

  return (
    <group ref={group} dispose={null}>
      {/* ---------- Socle en pierre sèche ---------- */}
      <mesh position={[0, -1.05, 0]} castShadow receiveShadow>
        <boxGeometry args={[4.2, 0.5, 2.8]} />
        <meshStandardMaterial color="#cfc7b8" roughness={0.95} metalness={0} />
      </mesh>

      {/* ---------- Volume principal en bois chaleureux ---------- */}
      <mesh position={[-0.6, 0, 0]} castShadow receiveShadow>
        <boxGeometry args={[2.6, 1.6, 2.4]} />
        <meshStandardMaterial color="#a9855f" roughness={0.7} metalness={0.05} />
      </mesh>

      {/* Bandes de bardage (rythme vertical du bois) */}
      {[-1.5, -1.1, -0.7, -0.3, 0.1].map((x, i) => (
        <mesh key={i} position={[x, 0, 1.21]} castShadow>
          <boxGeometry args={[0.06, 1.6, 0.04]} />
          <meshStandardMaterial color="#8a6a45" roughness={0.8} />
        </mesh>
      ))}

      {/* ---------- Aile vitrée contemporaine (verre transmissif) ---------- */}
      <mesh position={[1.15, -0.1, 0]} castShadow>
        <boxGeometry args={[1.6, 1.4, 2.2]} />
        <MeshTransmissionMaterial
          thickness={0.4}
          roughness={0.05}
          transmission={1}
          ior={1.2}
          chromaticAberration={0.02}
          backside
          color="#eaf1f2"
        />
      </mesh>

      {/* Cadre bronze de la grande baie */}
      <mesh position={[1.97, -0.1, 0]}>
        <boxGeometry args={[0.04, 1.45, 2.25]} />
        <meshStandardMaterial color="#9A7B4C" roughness={0.35} metalness={0.8} />
      </mesh>

      {/* ---------- Toiture monopente épurée ---------- */}
      <mesh position={[0.1, 0.95, 0]} rotation={[0, 0, -0.12]} castShadow>
        <boxGeometry args={[4.6, 0.12, 2.7]} />
        <meshStandardMaterial color="#2c2a26" roughness={0.6} metalness={0.2} />
      </mesh>

      {/* ---------- Terrasse en porte-à-faux ---------- */}
      <mesh position={[2.1, -0.78, 0]} castShadow receiveShadow>
        <boxGeometry args={[1.4, 0.08, 2.6]} />
        <meshStandardMaterial color="#b89b7a" roughness={0.85} />
      </mesh>

      {/* Garde-corps fin de la terrasse */}
      <mesh position={[2.78, -0.5, 0]}>
        <boxGeometry args={[0.03, 0.5, 2.55]} />
        <meshStandardMaterial color="#1C1A17" roughness={0.4} metalness={0.6} />
      </mesh>

      {/* ---------- Cheminée discrète ---------- */}
      <mesh position={[-1.3, 1.4, 0.5]} castShadow>
        <boxGeometry args={[0.35, 0.9, 0.35]} />
        <meshStandardMaterial color="#3E3A34" roughness={0.7} />
      </mesh>
    </group>
  )
}
