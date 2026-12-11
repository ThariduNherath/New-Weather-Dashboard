"use client";
import { useMemo, useRef } from "react";
import * as THREE from "three";
import { Canvas, useFrame } from "@react-three/fiber";
import { useTexture, Stars } from "@react-three/drei";

const R = 1.6;
const IMG = "https://cdn.jsdelivr.net/npm/three-globe/example/img/";

const atmV = `varying vec3 n; void main(){ n = normalize(normalMatrix * normal); gl_Position = projectionMatrix * modelViewMatrix * vec4(position,1.); }`;
const atmF = `varying vec3 n; uniform vec3 c; void main(){ float i = pow(clamp(-n.z / 0.42, 0., 1.), 2.5); gl_FragColor = vec4(c, i * .9); }`;

const cloudV = `varying vec3 p; varying vec3 n; void main(){ p = position; n = normalize(normalMatrix * normal); gl_Position = projectionMatrix * modelViewMatrix * vec4(position,1.); }`;
const cloudF = `
varying vec3 p; varying vec3 n; uniform float t, th; uniform vec3 col;
float h(vec3 x){ return fract(sin(dot(x, vec3(12.9898,78.233,37.719))) * 43758.5453); }
float no(vec3 x){ vec3 i = floor(x), f = fract(x); f = f*f*(3.-2.*f);
  return mix(mix(mix(h(i),h(i+vec3(1,0,0)),f.x), mix(h(i+vec3(0,1,0)),h(i+vec3(1,1,0)),f.x), f.y),
             mix(mix(h(i+vec3(0,0,1)),h(i+vec3(1,0,1)),f.x), mix(h(i+vec3(0,1,1)),h(i+vec3(1,1,1)),f.x), f.y), f.z); }
float fbm(vec3 x){ float a=.5, s=0.; for(int i=0;i<5;i++){ s+=a*no(x); x*=2.1; a*=.5; } return s; }
void main(){
  float d = fbm(p * 3. + vec3(t*.06, 0., t*.03));
  float a = smoothstep(th, th + .22, d);
  float l = .5 + .5 * max(dot(n, normalize(vec3(.5,.4,.8))), 0.);
  gl_FragColor = vec4(col * l, a * .85);
}`;

function Globe({ lat, lon, kind, day }) {
  const sway = useRef(), cl = useRef();
  const [dayT, nightT] = useTexture([IMG + "earth-day.jpg", IMG + "earth-night.jpg"]);
  dayT.colorSpace = nightT.colorSpace = THREE.SRGBColorSpace;
  const wet = kind === "rain" || kind === "storm";
  const cu = useMemo(() => ({
    t: { value: 0 },
    th: { value: kind === "clear" ? 0.62 : kind === "storm" ? 0.3 : wet ? 0.35 : kind === "snow" ? 0.4 : 0.44 },
    col: { value: new THREE.Color(kind === "storm" ? "#4b5563" : wet ? "#7b8799" : day ? "#ffffff" : "#9aa7c0") },
  }), [kind, day]);
  const au = useMemo(() => ({ c: { value: new THREE.Color(kind === "storm" ? "#8b5cf6" : day ? "#5eb0ff" : "#4f6bff") } }), [kind, day]);

  useFrame(({ clock }) => {
    const t = clock.elapsedTime;
    sway.current.rotation.y = Math.sin(t * 0.2) * 0.1;
    cl.current.rotation.y = t * 0.02;
    cu.t.value = t;
  });
  return (
    <group ref={sway}>
      <group rotation={[(lat * Math.PI) / 180, 0, 0]}>
        <mesh rotation={[0, (-(lon + 90) * Math.PI) / 180, 0]}>
          <sphereGeometry args={[R, 96, 96]} />
          <meshStandardMaterial map={day ? dayT : null} color={day ? "#fff" : "#222a3d"} emissiveMap={nightT} emissive={day ? "#000" : "#ffd9a0"} emissiveIntensity={day ? 0 : 1.3} roughness={0.85} />
        </mesh>
        <mesh ref={cl} scale={1.025}>
          <sphereGeometry args={[R, 96, 96]} />
          <shaderMaterial vertexShader={cloudV} fragmentShader={cloudF} uniforms={cu} transparent depthWrite={false} />
        </mesh>
      </group>
      <mesh scale={1.1}>
        <sphereGeometry args={[R, 64, 64]} />
        <shaderMaterial vertexShader={atmV} fragmentShader={atmF} uniforms={au} side={THREE.BackSide} blending={THREE.AdditiveBlending} transparent depthWrite={false} />
      </mesh>
      <Pin />
    </group>
  );
}

function Pin() {
  const r = useRef();
  useFrame(({ clock }) => {
    const k = (clock.elapsedTime % 1.8) / 1.8;
    r.current.scale.setScalar(1 + k * 3); r.current.material.opacity = 0.9 * (1 - k);
  });
  return (
    <group position={[0, 0, R + 0.04]}>
      <mesh><sphereGeometry args={[0.035, 16, 16]} /><meshBasicMaterial color="#fff" /></mesh>
      <mesh ref={r}><ringGeometry args={[0.05, 0.065, 40]} /><meshBasicMaterial color="#38bdf8" transparent side={THREE.DoubleSide} /></mesh>
    </group>
  );
}

function Fall({ n, color, size, speed }) {
  const ref = useRef();
  const pos = useMemo(() => {
    const a = new Float32Array(n * 3);
    for (let i = 0; i < n; i++) { a[i * 3] = (Math.random() - 0.5) * 4.6; a[i * 3 + 1] = Math.random() * 4.4 - 2.2; a[i * 3 + 2] = 1.9 + Math.random() * 0.8; }
    return a;
  }, [n]);
  useFrame((_, d) => {
    const at = ref.current.geometry.attributes.position;
    for (let i = 0; i < n; i++) { let y = at.array[i * 3 + 1] - d * speed; if (y < -2.2) y = 2.2; at.array[i * 3 + 1] = y; }
    at.needsUpdate = true;
  });
  return (
    <points ref={ref}>
      <bufferGeometry><bufferAttribute attach="attributes-position" array={pos} count={n} itemSize={3} /></bufferGeometry>
      <pointsMaterial color={color} size={size} transparent opacity={0.7} depthWrite={false} />
    </points>
  );
}

function Flash() {
  const r = useRef();
  useFrame(() => { r.current.intensity = Math.random() < 0.015 ? 12 : r.current.intensity * 0.85; });
  return <pointLight ref={r} position={[0, 1, 3]} color="#c4b5fd" intensity={0} />;
}

export default function Hero3D({ kind, day, lat, lon }) {
  const wet = kind === "rain" || kind === "storm";
  return (
    <Canvas camera={{ position: [0, 0, 5.6], fov: 45 }} dpr={[1, 2]} gl={{ alpha: true }}>
      <ambientLight intensity={day ? 0.5 : 0.25} />
      <directionalLight position={[3, 2, 5]} intensity={day ? 2.2 : 0.6} />
      {!day && <Stars radius={30} depth={20} count={600} factor={3} fade />}
      <Globe lat={lat} lon={lon} kind={kind} day={day} />
      {wet && <Fall n={140} color="#a8ccff" size={0.02} speed={4} />}
      {kind === "snow" && <Fall n={100} color="#ffffff" size={0.045} speed={0.6} />}
      {kind === "storm" && <Flash />}
    </Canvas>
  );
}