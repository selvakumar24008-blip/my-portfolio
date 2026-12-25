"use client";

import React, { useRef, useState, useEffect } from "react";
import { Canvas, useFrame } from "@react-three/fiber";
import { Float, MeshDistortMaterial, Icosahedron, Torus } from "@react-three/drei";
import type * as THREE from "three";

function Sculpture({ accentColor }: { accentColor: string }) {
  const groupRef = useRef<THREE.Group>(null);
  const wireRef = useRef<THREE.Mesh>(null);
  const ringRef = useRef<THREE.Mesh>(null);

  useFrame((state, delta) => {
    if (groupRef.current) {
      groupRef.current.rotation.y += delta * 0.18;
      groupRef.current.rotation.x = state.pointer.y * 0.25;
      groupRef.current.rotation.z = state.pointer.x * 0.15;
    }
    if (wireRef.current) {
      wireRef.current.rotation.y -= delta * 0.12;
      wireRef.current.rotation.x += delta * 0.08;
    }
    if (ringRef.current) {
      ringRef.current.rotation.z += delta * 0.15;
    }
  });

  return (
    <Float speed={1.6} rotationIntensity={0.35} floatIntensity={0.65}>
      <group ref={groupRef}>
        <Icosahedron args={[1.35, 3]}>
          <MeshDistortMaterial
            color={accentColor}
            emissive={accentColor}
            emissiveIntensity={0.28}
            roughness={0.18}
            metalness={0.85}
            distort={0.28}
            speed={1.4}
            transparent
            opacity={0.92}
          />
        </Icosahedron>

        <Icosahedron ref={wireRef} args={[1.95, 1]}>
          <meshBasicMaterial
            color={accentColor}
            wireframe
            transparent
            opacity={0.22}
          />
        </Icosahedron>

        <Torus ref={ringRef} args={[2.35, 0.025, 16, 120]} rotation={[Math.PI / 2.4, 0.25, 0]}>
          <meshStandardMaterial
            color="#ffffff"
            emissive={accentColor}
            emissiveIntensity={0.65}
            roughness={0.2}
            metalness={0.9}
          />
        </Torus>
      </group>
    </Float>
  );
}

class SceneErrorBoundary extends React.Component<
  { fallback: React.ReactNode; children: React.ReactNode },
  { hasError: boolean }
> {
  constructor(props: { fallback: React.ReactNode; children: React.ReactNode }) {
    super(props);
    this.state = { hasError: false };
  }
  static getDerivedStateFromError() {
    return { hasError: true };
  }
  render() {
    if (this.state.hasError) return this.props.fallback;
    return this.props.children;
  }
}

export function HeroScene3D({ accentColor = "#39FF14" }: { accentColor?: string }) {
  const [mounted, setMounted] = useState(false);

  useEffect(() => {
    setMounted(true);
  }, []);

  const fallback = (
    <div
      className="h-full w-full rounded-full opacity-40 blur-3xl"
      style={{
        background: `radial-gradient(circle, ${accentColor} 0%, transparent 70%)`,
      }}
    />
  );

  if (!mounted) return fallback;

  return (
    <SceneErrorBoundary fallback={fallback}>
      <div className="h-full w-full" aria-hidden="true">
        <Canvas
          camera={{ position: [0, 0, 5.8], fov: 42 }}
          dpr={[1, 1.5]}
          gl={{ alpha: true, antialias: true, powerPreference: "high-performance" }}
        >
          <ambientLight intensity={0.45} />
          <directionalLight position={[4, 5, 5]} intensity={1.8} color="#ffffff" />
          <pointLight position={[-4, -3, 2]} intensity={2.2} color={accentColor} />
          <Sculpture accentColor={accentColor} />
        </Canvas>
      </div>
    </SceneErrorBoundary>
  );
}
