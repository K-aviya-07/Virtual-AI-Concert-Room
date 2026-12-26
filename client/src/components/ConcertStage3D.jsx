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

function VenueSet({ environment }) {
  const sets = {
    festival: { floor: '#24113c', trim: '#f472b6', accent: '#a855f7' },
    stadium: { floor: '#08213b', trim: '#38bdf8', accent: '#2563eb' },
    beach: { floor: '#4a2b19', trim: '#fbbf24', accent: '#fb923c' },
    rooftop: { floor: '#21152f', trim: '#e879f9', accent: '#c084fc' },
    club: { floor: '#062d2a', trim: '#2dd4bf', accent: '#10b981' }
  };
  const c = sets[environment] || sets.festival;
  return <>
    <mesh rotation={[-Math.PI / 2, 0, 0]} position={[0, -0.015, 0]}>
      <circleGeometry args={[7, 64]} />
      <meshStandardMaterial color={c.floor} metalness={0.35} roughness={0.72} />
    </mesh>
    <mesh rotation={[-Math.PI / 2, 0, 0]} position={[0, 0.12, 0]}>
      <ringGeometry args={[3.7, 3.85, 64]} />
      <meshBasicMaterial color={c.trim} />
    </mesh>
    {environment === 'stadium' && <>
      {[0, 1, 2].map((n) => <mesh key={n} rotation={[0, 0, 0]} position={[0, 1.2 + n * 0.72, -3.8 - n * 0.18]}>
        <torusGeometry args={[4.2 + n * 0.25, 0.09, 8, 64, Math.PI]} />
        <meshStandardMaterial color={c.trim} emissive={c.trim} emissiveIntensity={1.4} />
      </mesh>)}
      {[-1, 1].map((side) => <mesh key={side} position={[side * 4.2, 2.2, -1.8]}>
        <boxGeometry args={[0.22, 4.4, 0.22]} />
        <meshStandardMaterial color={c.accent} emissive={c.accent} emissiveIntensity={1.2} />
      </mesh>)}
    </>}
    {environment === 'beach' && <>
      <mesh position={[3.7, 3.4, -4.5]}><sphereGeometry args={[0.8, 24, 24]} /><meshBasicMaterial color="#fbbf24" /></mesh>
      {[-3.5, -2.2, 2.4, 3.6].map((x, i) => <mesh key={i} position={[x, 0.8, -4.1]}>
        <coneGeometry args={[0.35, 2.3, 8]} /><meshStandardMaterial color="#9a6b3f" />
      </mesh>)}
    </>}
    {environment === 'rooftop' && <>
      {[-4.2, -3, -1.8, 1.8, 3, 4.2].map((x, i) => <mesh key={i} position={[x, 1.2 + (i % 3) * 0.5, -4.5]}>
        <boxGeometry args={[0.8, 2.4 + (i % 3) * 0.8, 0.7]} />
        <meshStandardMaterial color="#172554" emissive={c.accent} emissiveIntensity={0.28} />
      </mesh>)}
    </>}
    {environment === 'club' && <>
      {[-3.8, -2.5, 2.5, 3.8].map((x) => <mesh key={x} position={[x, 2.1, -3.3]} rotation={[0, 0, x * 0.08]}>
        <boxGeometry args={[0.12, 4.2, 0.12]} /><meshStandardMaterial color={c.trim} emissive={c.trim} emissiveIntensity={3} />
      </mesh>)}
    </>}
    {environment === 'festival' && <>
      {[-4, 4].map((x) => <group key={x} position={[x, 1.5, -2.5]}>
        <mesh><boxGeometry args={[0.22, 3.4, 0.22]} /><meshStandardMaterial color="#312e81" emissive={c.accent} emissiveIntensity={1.1} /></mesh>
        <mesh position={[0, 1.85, 0]}><boxGeometry args={[1.1, 0.18, 0.18]} /><meshStandardMaterial color={c.trim} emissive={c.trim} emissiveIntensity={2} /></mesh>
      </group>)}
    </>}
  </>;
}

function readLocalAvatar(value) {
  if (typeof value !== 'string' || !value.startsWith('local-avatar:')) return null;
  try { return JSON.parse(value.slice('local-avatar:'.length)); } catch { return null; }
}

export default function ConcertStage3D({ users, isPlaying, environment = 'festival', lightSticks = [] }) {
  const palette = ['#6366f1', '#ec4899', '#10b981', '#f59e0b', '#8b5cf6'];
  return (
    <div className="w-full rounded-2xl overflow-hidden bg-gradient-to-b from-indigo-950 via-slate-900 to-black border border-indigo-500/30 relative" style={{ height: "clamp(300px, 42vh, 440px)" }}>
      <Canvas camera={{ position: [0, 2.1, 6.1], fov: 48 }}><color attach="background" args={[environment === "beach" ? "#4b2b19" : environment === "stadium" ? "#03152b" : environment === "club" ? "#021b19" : environment === "rooftop" ? "#160d2a" : "#09051c"]} />
        <fog attach="fog" args={[environment === 'beach' ? '#9a5b32' : environment === 'stadium' ? '#07172b' : environment === 'club' ? '#062d2a' : '#160d2a', 8, 19]} />
        <StageLights isPlaying={isPlaying} environment={environment} />
        <VenueSet environment={environment} />
        {lightSticks.slice(-16).map((stick, index) => {
          const x = -3.1 + (index % 8) * 0.88;
          const z = 2.4 + Math.floor(index / 8) * 0.42;
          return <group key={stick.id || index} position={[x, 0.72, z]} rotation={[0, 0, (index % 2 ? -1 : 1) * 0.12]}>
            <mesh><cylinderGeometry args={[0.065, 0.065, 0.95, 12]} /><meshStandardMaterial color={stick.color || '#22d3ee'} emissive={stick.color || '#22d3ee'} emissiveIntensity={5} toneMapped={false} /></mesh>
            <pointLight color={stick.color || '#22d3ee'} intensity={2.2} distance={2.8} decay={2} />
          </group>;
        })}
        <Sparkles count={isPlaying ? 120 : 30} scale={8} size={isPlaying ? 3 : 1.5} speed={isPlaying ? 1.5 : 0.3} color="#a855f7" />
        <mesh rotation={[-Math.PI / 2, 0, 0]} position={[0, 0, 0]}><cylinderGeometry args={[3.6, 3.8, 0.2, 64]} /><meshStandardMaterial color={environment === 'beach' ? '#6b4228' : environment === 'stadium' ? '#102b45' : environment === 'club' ? '#063b37' : '#0f172a'} metalness={0.65} roughness={0.28} /></mesh>
        <mesh rotation={[-Math.PI / 2, 0, 0]} position={[0, 0.11, 0]}><ringGeometry args={[3.4, 3.55, 64]} /><meshBasicMaterial color={environment === 'beach' ? '#fbbf24' : environment === 'stadium' ? '#38bdf8' : environment === 'club' ? '#2dd4bf' : environment === 'rooftop' ? '#e879f9' : '#ec4899'} /></mesh>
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
      <div className="absolute top-3 left-3 bg-black/70 backdrop-blur-md px-3 py-1.5 rounded-full text-xs font-bold text-indigo-200">{isPlaying ? '🕺 AI Avatars Dancing Live to Beat' : '⏸️ Stage Idle — Play a Song to Dance'}</div>
      <div className="absolute top-3 right-3 bg-black/70 backdrop-blur-md border border-white/15 px-3 py-1.5 rounded-full text-[11px] font-extrabold uppercase tracking-wider text-cyan-200">{environment} venue · {lightSticks.length} light sticks</div>
    </div>
  );
}
