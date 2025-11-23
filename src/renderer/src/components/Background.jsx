import React, { useRef, useEffect } from 'react'
import { Canvas, useFrame, useThree, extend } from '@react-three/fiber'
import { shaderMaterial, OrbitControls } from '@react-three/drei'
import * as THREE from 'three'
import { EffectComposer, Bloom } from '@react-three/postprocessing'

// --- GLSL Simplex noise with proper overloads ---
const NOISE = `
float mod289(float x){return x - floor(x * (1.0 / 289.0)) * 289.0;}
vec2 mod289(vec2 x){return x - floor(x * (1.0 / 289.0)) * 289.0;}
vec3 mod289(vec3 x){return x - floor(x * (1.0 / 289.0)) * 289.0;}
vec4 mod289(vec4 x){return x - floor(x * (1.0 / 289.0)) * 289.0;}

vec4 permute(vec4 x){return mod289(((x*34.0)+1.0)*x);}
vec3 permute(vec3 x){return mod289(((x*34.0)+1.0)*x);}
float permute(float x){return mod289(((x*34.0)+1.0)*x);}

vec4 taylorInvSqrt(vec4 r){return 1.79284291400159 - 0.85373472095314 * r;}

float snoise(vec3 v){
  const vec2  C = vec2(1.0/6.0, 1.0/3.0);
  const vec4  D = vec4(0.0, 0.5, 1.0, 2.0);

  vec3 i  = floor(v + dot(v, C.yyy));
  vec3 x0 = v - i + dot(i, C.xxx);

  vec3 g = step(x0.yzx, x0.xyz);
  vec3 l = 1.0 - g;
  vec3 i1 = min( g.xyz, l.zxy );
  vec3 i2 = max( g.xyz, l.zxy );

  vec3 x1 = x0 - i1 + C.xxx;
  vec3 x2 = x0 - i2 + C.yyy;
  vec3 x3 = x0 - D.yyy;

  i = mod289(i);
  vec4 p = permute( permute( permute(
             i.z + vec4(0.0, i1.z, i2.z, 1.0 ))
           + i.y + vec4(0.0, i1.y, i2.y, 1.0 ))
           + i.x + vec4(0.0, i1.x, i2.x, 1.0 ));

  float n_ = 1.0/7.0;
  vec3 ns = n_ * D.wyz - D.xzx;

  vec4 j = p - 49.0 * floor(p * ns.z * ns.z);

  vec4 x_ = floor(j * ns.z);
  vec4 y_ = floor(j - 7.0 * x_);

  vec4 x = x_ * ns.x + ns.y;
  vec4 y = y_ * ns.x + ns.y;
  vec4 h = 1.0 - abs(x) - abs(y);

  vec4 b0 = vec4(x.xy, y.xy);
  vec4 b1 = vec4(x.zw, y.zw);

  vec4 s0 = floor(b0)*2.0 + 1.0;
  vec4 s1 = floor(b1)*2.0 + 1.0;
  vec4 sh = -step(h, vec4(0.0));

  vec4 a0 = b0.xzyw + s0.xzyw * sh.xxyy;
  vec4 a1 = b1.xzyw + s1.xzyw * sh.zzww;

  vec3 p0 = vec3(a0.x, a0.y, h.x);
  vec3 p1 = vec3(a0.z, a0.w, h.y);
  vec3 p2 = vec3(a1.x, a1.y, h.z);
  vec3 p3 = vec3(a1.z, a1.w, h.w);

  vec4 norm = taylorInvSqrt(vec4(dot(p0,p0), dot(p1,p1), dot(p2,p2), dot(p3,p3)));
  p0 *= norm.x; p1 *= norm.y; p2 *= norm.z; p3 *= norm.w;

  vec4 m = max(0.6 - vec4(dot(x0,x0), dot(x1,x1), dot(x2,x2), dot(x3,x3)), 0.0);
  m = m * m;
  return 42.0 * dot(m*m, vec4(dot(p0,x0), dot(p1,x1), dot(p2,x2), dot(p3,x3)));
}
`

// --- ShaderMaterial ---
const WaveMaterial = shaderMaterial(
  {
    uTime: 0,
    uMouse: new THREE.Vector2(0, 0),
    uResolution: new THREE.Vector2(1, 1),
    uColor1: new THREE.Color('#0b0b0b'),
    uColor2: new THREE.Color('#ff4040'),
    uIntensity: 1.0
  },
  `
  precision highp float;
  uniform float uTime;
  uniform vec2 uMouse;
  uniform vec2 uResolution;
  varying vec2 vUv;
  varying float vNoise;
  ${NOISE}
  void main(){
    vUv = uv;
    vec3 pos = position;
    float n = snoise(vec3(uv * 6.0, uTime * 0.25));
    float md = distance(uv, uMouse);
    float influence = exp(-md * 12.0);
    float r = snoise(vec3((uv - uMouse)*10.0, uTime*1.2));
    float height = n * 0.6 + r * 0.6 * influence;
    pos.z += height * 0.6;
    vNoise = height;
    gl_Position = projectionMatrix * modelViewMatrix * vec4(pos, 1.0);
  }
  `,
  `
  precision highp float;
  uniform vec3 uColor1;
  uniform vec3 uColor2;
  uniform float uIntensity;
  varying vec2 vUv;
  varying float vNoise;
  void main(){
    float g = smoothstep(0.0, 1.0, vUv.x);
    vec3 base = mix(uColor1, uColor2, g * 0.5 + 0.2 * vUv.y);
    float lines = smoothstep(0.15, 0.25, abs(vNoise)) * 1.6;
    float streak = smoothstep(0.18, 0.22, abs(vNoise));
    vec3 color = base + uColor2 * (lines * 0.9 + streak * 1.4) * uIntensity;
    float vign = smoothstep(0.9, 0.2, distance(vUv, vec2(0.5)));
    color *= 1.0 - (1.0 - vign) * 0.4;
    gl_FragColor = vec4(color, 1.0);
  }
  `
)
extend({ WaveMaterial })

function Wave({ segments = 200, width = 12, height = 8 }) {
  const ref = useRef()
  const { size } = useThree()
  useEffect(() => {
    if (ref.current) ref.current.uResolution = new THREE.Vector2(size.width, size.height)
  }, [size])
  useFrame((_, delta) => {
    if (ref.current) ref.current.uTime += delta
  })
  return (
    <mesh rotation={[-Math.PI / 2, 0, 0]} position={[0, -0.7, 0]}>
      <planeGeometry args={[width, height, segments, segments]} />
      <waveMaterial ref={ref} uIntensity={1.1} />
    </mesh>
  )
}

export const Background = () => {
  const mouse = useRef(new THREE.Vector2(0.5, 0.5))
  const materialRef = useRef()

  useEffect(() => {
    const onMove = (e) => {
      const x = e.touches ? e.touches[0].clientX : e.clientX
      const y = e.touches ? e.touches[0].clientY : e.clientY
      mouse.current.set(x / window.innerWidth, 1 - y / window.innerHeight)
      if (materialRef.current) materialRef.current.uMouse = mouse.current
    }
    window.addEventListener('pointermove', onMove)
    window.addEventListener('touchmove', onMove, { passive: true })
    return () => {
      window.removeEventListener('pointermove', onMove)
      window.removeEventListener('touchmove', onMove)
    }
  }, [])

  function Scene() {
    const matRef = useRef()
    useEffect(() => {
      materialRef.current = matRef.current
    }, [])
    useFrame(() => {
      if (matRef.current)
        matRef.current.uIntensity = 1.0 + Math.sin(performance.now() * 0.001) * 0.08
    })

    return (
      <>
        <ambientLight intensity={0.7} />
        <directionalLight position={[5, 5, 5]} intensity={0.2} />
        <Wave segments={220} width={14} height={9} />
        <mesh rotation={[-Math.PI / 2, 0, 0]} position={[0, -0.69, 0]}>
          <planeGeometry args={[14, 9, 220, 220]} />
          <shaderMaterial
            ref={matRef}
            transparent
            uniforms={{
              uTime: { value: 0 },
              uMouse: { value: mouse.current }
            }}
            vertexShader={`
              precision highp float;
              uniform float uTime;
              uniform vec2 uMouse;
              varying vec2 vUv;
              ${NOISE}
              void main() {
                vUv = uv;
                vec3 pos = position;
                float n = snoise(vec3(uv * 8.0, uTime * 0.2));
                float md = distance(uv, uMouse);
                float influence = exp(-md * 14.0);
                float r = snoise(vec3((uv - uMouse) * 8.0, uTime));
                float height = n * 0.28 + r * 0.6 * influence;
                pos.z += height * 0.18;
                gl_Position = projectionMatrix * modelViewMatrix * vec4(pos, 1.0);
              }
            `}
            fragmentShader={`
              precision highp float;
              uniform float uTime;
              varying vec2 vUv;
              void main() {
                float v = abs(sin(vUv.x * 60.0 + uTime * 0.9));
                float line = smoothstep(0.95, 0.99, v);
                vec3 c = vec3(1.0, 0.14, 0.14) * line;
                gl_FragColor = vec4(c, line);
              }
            `}
          />
        </mesh>
        <OrbitControls enableZoom={false} enablePan={false} enableRotate={false} />
      </>
    )
  }

  return (
    <div style={{ position: 'fixed', inset: 0, background: '#030305' }}>
      <Canvas gl={{ antialias: true, alpha: false }} camera={{ position: [0, 3, 8], fov: 40 }}>
        <color attach="background" args={[0.02, 0.02, 0.03]} />
        <Scene />
        <EffectComposer>
          <Bloom luminanceThreshold={0.2} luminanceSmoothing={0.9} intensity={1.4} kernelSize={3} />
        </EffectComposer>
      </Canvas>
    </div>
  )
}

export default Background
