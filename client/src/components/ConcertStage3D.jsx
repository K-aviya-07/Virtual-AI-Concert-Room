import React, { useRef, useMemo, Suspense } from 'react';
import { Canvas, useFrame } from '@react-three/fiber';
import { OrbitControls, useGLTF, Text, Sparkles, ContactShadows } from '@react-three/drei';

function ReadyPlayerMeDancer({ url, position, name, isPlaying }) {
  const { scene } = useGLTF(url);
  const clonedScene = useMemo(() => scene.clone(), [scene]);
  const groupRef = useRef();
  useFrame(({ clock }) => {
    const t = clock.getElapsedTime();
    if (!groupRef.current) return;
    if (isPlaying) {
      groupRef.current.position.y = Math.abs(Math.sin(t * 6)) * 0.22;
      groupRef.current.rotation.y = Math.sin(t * 2.5) * 0.35;
      groupRef.current.rotation.z = Math.cos(t * 5) * 0.08;
    } else {
      groupRef.current.position.y = Math.sin(t * 1.5) * 0.03;
      groupRef.current.rotation.y = Math.sin(t * 0.8) * 0.1;
      groupRef.current.rotation.z = 0;
    }
  });
  return <group position={position}><group ref={groupRef}><primitive object={clonedScene} scale={1.15} /></group><Text position={[0, 2.35, 0]} fontSize={0.18} color="#a5b4fc" anchorX="center" anchorY="middle">{name}</Text></group>;
}

function StylizedFallbackDancer({ position, name, isPlaying, color = '#6366f1', skinColor = '#fde68a', hairColor = '#1f2937', hairStyle = 'short' }) {
  const groupRef = useRef();
  const leftArmRef = useRef();
  const rightArmRef = useRef();
  useFrame(({ clock }) => {
    const t = clock.getElapsedTime();
    if (!groupRef.current) return;
    if (isPlaying) {
      groupRef.current.position.y = Math.abs(Math.sin(t * 6.5)) * 0.28;
      groupRef.current.rotation.y = Math.sin(t * 3) * 0.45;
      if (leftArmRef.current) leftArmRef.current.rotation.z = Math.sin(t * 7) * 0.8 + 0.6;
      if (rightArmRef.current) rightArmRef.current.rotation.z = -Math.sin(t * 7) * 0.8 - 0.6;
    } else {
      groupRef.current.position.y = Math.sin(t * 2) * 0.04;
      groupRef.current.rotation.y = 0;
      if (leftArmRef.current) leftArmRef.current.rotation.z = 0.2;
      if (rightArmRef.current) rightArmRef.current.rotation.z = -0.2;
    }
  });
  return (
    <group position={position}><group ref={groupRef}>
      <mesh position={[0, 1.65, 0]}><sphereGeometry args={[0.26, 32, 32]} /><meshStandardMaterial color={skinColor} /></mesh>
      <mesh position={[0, hairStyle === 'long' ? 1.58 : 1.82, 0]}><sphereGeometry args={[hairStyle === 'curly' ? 0.29 : 0.265, 20, 16]} /><meshStandardMaterial color={hairColor} /></mesh>
      {hairStyle === 'long' && <><mesh position={[-0.22, 1.42, 0]}><capsuleGeometry args={[0.07, 0.38, 8, 12]} /><meshStandardMaterial color={hairColor} /></mesh><mesh position={[0.22, 1.42, 0]}><capsuleGeometry args={[0.07, 0.38, 8, 12]} /><meshStandardMaterial color={hairColor} /></mesh></>}
      <mesh position={[0, 1.68, 0.22]}><boxGeometry args={[0.34, 0.09, 0.08]} /><meshStandardMaterial color="#38bdf8" emissive="#0284c7" emissiveIntensity={1.5} /></mesh>
      <mesh position={[0, 1.05, 0]}><capsuleGeometry args={[0.24, 0.55, 16, 32]} /><meshStandardMaterial color={color} /></mesh>
      <mesh ref={leftArmRef} position={[-0.36, 1.2, 0]}><capsuleGeometry args={[0.07, 0.45, 8, 16]} /><meshStandardMaterial color={color} /></mesh>
      <mesh ref={rightArmRef} position={[0.36, 1.2, 0]}><capsuleGeometry args={[0.07, 0.45, 8, 16]} /><meshStandardMaterial color={color} /></mesh>
      <mesh position={[-0.13, 0.4, 0]}><capsuleGeometry args={[0.08, 0.55, 8, 16]} /><meshStandardMaterial color="#1e293b" /></mesh>
      <mesh position={[0.13, 0.4, 0]}><capsuleGeometry args={[0.08, 0.55, 8, 16]} /><meshStandardMaterial color="#1e293b" /></mesh>
    </group><Text position={[0, 2.25, 0]} fontSize={0.18} color="#e0e7ff" anchorX="center" anchorY="middle">{name}</Text></group>
  );
}

function StageLights({ isPlaying, environment }) {
  const palettes = { festival: ['#ec4899', '#6366f1'], stadium: ['#38bdf8', '#2563eb'], beach: ['#fbbf24', '#fb923c'], rooftop: ['#c084fc', '#f472b6'], club: ['#34d399', '#06b6d4'] };
  const colors = palettes[environment] || palettes.festival;
  const light1 = useRef();
  const light2 = useRef();
  useFrame(({ clock }) => {
    const t = clock.getElapsedTime();
    if (light1.current && light2.current) {
      light1.current.position.x = Math.sin(t * (isPlaying ? 3 : 0.5)) * 4;
      light2.current.position.x = -Math.sin(t * (isPlaying ? 3 : 0.5)) * 4;
      const pulse = isPlaying ? 27 + Math.abs(Math.sin(t * 5.5)) * 22 : 12;
      light1.current.intensity = pulse;
      light2.current.intensity = pulse * (isPlaying ? 0.88 : 1);
    }
  });
  return <><ambientLight intensity={0.6} /><pointLight ref={light1} position={[3, 5, 3]} intensity={12} color={colors[0]} /><pointLight ref={light2} position={[-3, 5, 3]} intensity={isPlaying ? 35 : 12} color={colors[1]} /><spotLight position={[0, 7, 2]} angle={0.5} penumbra={1} intensity={25} color="#38bdf8" /></>;
}

function readLocalAvatar(value) {
  if (typeof value !== 'string' || !value.startsWith('local-avatar:')) return null;
  try { return JSON.parse(value.slice('local-avatar:'.length)); } catch { return null; }
}

export default function ConcertStage3D({ users, isPlaying, environment = 'festival', lightSticks = [] }) {
  const palette = ['#6366f1', '#ec4899', '#10b981', '#f59e0b', '#8b5cf6'];
  return (
    <div className="w-full h-full rounded-2xl overflow-hidden bg-gradient-to-b from-indigo-950 via-slate-900 to-black border border-indigo-500/30 relative">
      <Canvas camera={{ position: [0, 2.1, 5.2], fov: 48 }}><color attach="background" args={[environment === "beach" ? "#21162a" : environment === "stadium" ? "#07172b" : environment === "club" ? "#061c1b" : "#09091c"]} />
        <StageLights isPlaying={isPlaying} environment={environment} />
        {lightSticks.slice(-12).map((stick, index) => <mesh key={stick.id || index} position={[-2.8 + (index % 6) * 1.1, 0.7 + (Math.floor(index / 6) * 0.25), -1.6]}><cylinderGeometry args={[0.035, 0.035, 0.75, 8]} /><meshStandardMaterial color={stick.color || "#22d3ee"} emissive={stick.color || "#22d3ee"} emissiveIntensity={3} /></mesh>)}
        <Sparkles count={isPlaying ? 120 : 30} scale={8} size={isPlaying ? 3 : 1.5} speed={isPlaying ? 1.5 : 0.3} color="#a855f7" />
        <mesh rotation={[-Math.PI / 2, 0, 0]} position={[0, 0, 0]}><cylinderGeometry args={[3.6, 3.8, 0.2, 64]} /><meshStandardMaterial color="#0f172a" metalness={0.8} roughness={0.2} /></mesh>
        <mesh rotation={[-Math.PI / 2, 0, 0]} position={[0, 0.11, 0]}><ringGeometry args={[3.4, 3.55, 64]} /><meshBasicMaterial color={isPlaying ? '#ec4899' : '#6366f1'} /></mesh>
        {users.map((u, idx) => {
          const pos = [(idx - (users.length - 1) / 2) * 1.45, 0.1, 0];
          const custom = readLocalAvatar(u.avatarUrl);
          if (custom) return <StylizedFallbackDancer key={u.id} position={pos} name={u.name} isPlaying={isPlaying} color={custom.outfitColor || palette[idx % palette.length]} skinColor={custom.skinColor || '#fde68a'} hairColor={custom.hairColor || '#1f2937'} hairStyle={custom.hairStyle || 'short'} />;
          if (u.avatarUrl) return <Suspense key={u.id} fallback={<StylizedFallbackDancer position={pos} name={u.name} isPlaying={isPlaying} color={palette[idx % palette.length]} />}><ReadyPlayerMeDancer url={u.avatarUrl} position={pos} name={u.name} isPlaying={isPlaying} /></Suspense>;
          return <StylizedFallbackDancer key={u.id} position={pos} name={u.name} isPlaying={isPlaying} color={palette[idx % palette.length]} />;
        })}
        <ContactShadows opacity={0.6} scale={10} blur={2} far={4} />
        <OrbitControls enablePan={false} maxPolarAngle={Math.PI / 2.05} minDistance={3} maxDistance={8} />
      </Canvas>
      <div className="absolute top-3 left-3 bg-black/60 backdrop-blur-md px-3 py-1.5 rounded-full text-xs font-medium text-indigo-300">{isPlaying ? '🕺 AI Avatars Dancing Live to Beat' : '⏸️ Stage Idle — Play a Song to Dance'}</div>
    </div>
  );
}
