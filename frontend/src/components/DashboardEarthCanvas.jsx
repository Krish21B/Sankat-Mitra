import { Suspense, useEffect, useMemo, useRef } from "react";
import { Canvas, useFrame } from "@react-three/fiber";
import { Stars, useTexture } from "@react-three/drei";
import * as THREE from "three";

const EARTH_TEXTURES = {
  earth: "https://threejs.org/examples/textures/planets/earth_atmos_2048.jpg",
  bump: "https://threejs.org/examples/textures/planets/earth_normal_2048.jpg",
  clouds: "https://threejs.org/examples/textures/planets/earth_clouds_1024.png",
};

const FALLBACK_VERTEX_SHADER = /* glsl */ `
  varying vec2 vUv;
  varying vec3 vNormalView;
  varying vec3 vPositionView;

  void main() {
    vUv = uv;
    vec4 mvPosition = modelViewMatrix * vec4(position, 1.0);
    vPositionView = mvPosition.xyz;
    vNormalView = normalize(normalMatrix * normal);
    gl_Position = projectionMatrix * mvPosition;
  }
`;

const FALLBACK_FRAGMENT_SHADER = /* glsl */ `
  varying vec2 vUv;
  varying vec3 vNormalView;
  varying vec3 vPositionView;
  uniform float uOpacity;

  float landShape(vec2 p, vec2 center, vec2 scale, float angle) {
    vec2 q = p - center;
    float c = cos(angle);
    float s = sin(angle);
    q = mat2(c, -s, s, c) * q;
    q /= scale;
    float d = length(q);
    return 1.0 - smoothstep(0.78, 1.08, d);
  }

  float continents(vec2 p) {
    float land = 0.0;
    land = max(land, landShape(p, vec2(0.205, 0.66), vec2(0.105, 0.20), -0.22));
    land = max(land, landShape(p, vec2(0.285, 0.39), vec2(0.055, 0.16), 0.25));
    land = max(land, landShape(p, vec2(0.49, 0.68), vec2(0.17, 0.12), 0.12));
    land = max(land, landShape(p, vec2(0.565, 0.49), vec2(0.085, 0.21), -0.20));
    land = max(land, landShape(p, vec2(0.755, 0.68), vec2(0.115, 0.16), -0.16));
    land = max(land, landShape(p, vec2(0.825, 0.40), vec2(0.065, 0.10), 0.08));
    land = max(land, landShape(p, vec2(0.035, 0.57), vec2(0.075, 0.17), 0.0));
    land = max(land, landShape(p, vec2(0.965, 0.57), vec2(0.075, 0.17), 0.0));
    return land;
  }

  float hash(vec2 p) {
    return fract(sin(dot(p, vec2(127.1, 311.7))) * 43758.5453);
  }

  void main() {
    float land = continents(vUv);
    float detail = hash(floor(vUv * vec2(110.0, 55.0)));

    vec3 ocean = mix(vec3(0.012, 0.065, 0.16), vec3(0.025, 0.24, 0.43), vUv.y);
    vec3 landColor = mix(vec3(0.13, 0.29, 0.18), vec3(0.48, 0.43, 0.27), detail);
    landColor = mix(landColor, vec3(0.72, 0.70, 0.58), smoothstep(0.78, 0.98, vUv.y));
    vec3 color = mix(ocean, landColor, smoothstep(0.40, 0.62, land));

    float clouds = hash(floor(vUv * vec2(150.0, 78.0)));
    color = mix(color, vec3(0.82, 0.88, 0.94), smoothstep(0.82, 0.97, clouds) * 0.20);

    vec3 normal = normalize(vNormalView);
    vec3 lightDirection = normalize(vec3(-0.55, 0.35, 0.78));
    float diffuse = 0.28 + 0.82 * max(dot(normal, lightDirection), 0.0);
    float nightSide = smoothstep(-0.35, 0.25, dot(normal, lightDirection));
    color *= diffuse * mix(0.58, 1.0, nightSide);

    gl_FragColor = vec4(color, uOpacity);
  }
`;

const GLOW_VERTEX_SHADER = /* glsl */ `
  varying vec3 vNormalView;
  varying vec3 vViewPosition;

  void main() {
    vec4 mvPosition = modelViewMatrix * vec4(position, 1.0);
    vViewPosition = -mvPosition.xyz;
    vNormalView = normalize(normalMatrix * normal);
    gl_Position = projectionMatrix * mvPosition;
  }
`;

const GLOW_FRAGMENT_SHADER = /* glsl */ `
  varying vec3 vNormalView;
  varying vec3 vViewPosition;

  void main() {
    vec3 normal = normalize(vNormalView);
    vec3 viewDirection = normalize(vViewPosition);
    float fresnel = pow(1.0 - max(dot(normal, viewDirection), 0.0), 2.6);
    float alpha = fresnel * 0.34;

    gl_FragColor = vec4(vec3(0.20, 0.53, 0.95), alpha);
  }
`;

function GlobeGlow() {
  return (
    <mesh scale={1.075} renderOrder={2}>
      <sphereGeometry args={[2.05, 48, 48]} />

      <shaderMaterial
        vertexShader={GLOW_VERTEX_SHADER}
        fragmentShader={GLOW_FRAGMENT_SHADER}
        transparent
        blending={THREE.AdditiveBlending}
        side={THREE.BackSide}
        depthWrite={false}
      />
    </mesh>
  );
}

function EarthFallback({ materialRef }) {
  const uniforms = useMemo(
    () => ({
      uOpacity: { value: 1 },
    }),
    []
  );

  return (
    <mesh renderOrder={0}>
      <sphereGeometry args={[2.05, 64, 64]} />

      <shaderMaterial
        ref={materialRef}
        uniforms={uniforms}
        vertexShader={FALLBACK_VERTEX_SHADER}
        fragmentShader={FALLBACK_FRAGMENT_SHADER}
        transparent
        depthWrite
      />
    </mesh>
  );
}

function Earth({ fallbackMaterialRef, cloudRef }) {
  const [earthMap, normalMap, cloudMap] = useTexture([
    EARTH_TEXTURES.earth,
    EARTH_TEXTURES.bump,
    EARTH_TEXTURES.clouds,
  ]);

  const earthMaterialRef = useRef(null);
  const cloudMaterialRef = useRef(null);
  const blendRef = useRef(0);

  useEffect(() => {
    earthMap.colorSpace = THREE.SRGBColorSpace;
    cloudMap.colorSpace = THREE.SRGBColorSpace;

    earthMap.anisotropy = 4;
    normalMap.anisotropy = 4;
    cloudMap.anisotropy = 4;

    earthMap.needsUpdate = true;
    normalMap.needsUpdate = true;
    cloudMap.needsUpdate = true;
  }, [earthMap, normalMap, cloudMap]);

  useFrame((_, delta) => {
    blendRef.current = Math.min(
      1,
      blendRef.current + Math.min(delta, 0.033) * 0.7
    );

    const opacity = blendRef.current;

    if (earthMaterialRef.current) {
      earthMaterialRef.current.opacity = opacity;
    }

    if (cloudMaterialRef.current) {
      cloudMaterialRef.current.opacity = opacity * 0.3;
    }

    if (fallbackMaterialRef.current) {
      fallbackMaterialRef.current.uniforms.uOpacity.value =
        1 - opacity;
    }

    if (cloudRef.current) {
      cloudRef.current.rotation.y +=
        Math.min(delta, 0.033) * 0.045;
    }
  });

  return (
    <>
      <mesh renderOrder={1}>
        <sphereGeometry args={[2.055, 96, 96]} />

        <meshPhongMaterial
          ref={earthMaterialRef}
          map={earthMap}
          bumpMap={normalMap}
          bumpScale={0.035}
          specular={new THREE.Color("#315b87")}
          shininess={16}
          transparent
          opacity={0}
          depthWrite={false}
        />
      </mesh>

      <group ref={cloudRef}>
        <mesh>
          <sphereGeometry args={[2.075, 48, 48]} />

          <meshPhongMaterial
            ref={cloudMaterialRef}
            map={cloudMap}
            transparent
            opacity={0}
            depthWrite={false}
          />
        </mesh>
      </group>
    </>
  );
}

function EarthScene() {
  const earthRef = useRef(null);
  const cloudRef = useRef(null);
  const fallbackMaterialRef = useRef(null);

  useFrame((_, delta) => {
    if (earthRef.current) {
      earthRef.current.rotation.y +=
        Math.min(delta, 0.033) * 0.075;
    }
  });

  return (
    <>
      <ambientLight intensity={1.35} />

      <directionalLight
        position={[-5, 4, 7]}
        intensity={3.2}
        color="#ffffff"
      />

      <pointLight
        position={[4, -2, -4]}
        intensity={25}
        color="#267cff"
        distance={18}
      />

      <Stars
        radius={85}
        depth={55}
        count={700}
        factor={3}
        saturation={0.2}
        fade
        speed={0.2}
      />

      <group ref={earthRef} position={[1.65, 0, 0]}>
        <EarthFallback materialRef={fallbackMaterialRef} />

        <Suspense fallback={null}>
          <Earth
            fallbackMaterialRef={fallbackMaterialRef}
            cloudRef={cloudRef}
          />
        </Suspense>

        <GlobeGlow />

        {/* Original blue orbit */}
        <mesh rotation={[1.15, 0.3, -0.35]}>
          <torusGeometry args={[2.72, 0.006, 8, 180]} />

          <meshBasicMaterial
            color="#8abaff"
            transparent
            opacity={0.5}
          />
        </mesh>

        {/* Original red orbit */}
        <mesh rotation={[0.45, 1.05, 0.8]}>
          <torusGeometry args={[2.92, 0.004, 8, 180]} />

          <meshBasicMaterial
            color="#ed3939"
            transparent
            opacity={0.38}
          />
        </mesh>
      </group>
    </>
  );
}

export default function DashboardEarthCanvas() {
  return (
    <div
      className="h-full w-full"
      aria-hidden="true"
      style={{ pointerEvents: "none" }}
    >
      <Canvas
        camera={{ position: [0, 0, 8], fov: 38 }}
        dpr={[1, 1.15]}
        frameloop="always"
        gl={{
          antialias: false,
          alpha: true,
          powerPreference: "high-performance",
          stencil: false,
          depth: true,
        }}
        onCreated={({ gl }) => {
          gl.setClearColor(0x000000, 0);
          gl.outputColorSpace = THREE.SRGBColorSpace;
        }}
      >
        <EarthScene />
      </Canvas>
    </div>
  );
}