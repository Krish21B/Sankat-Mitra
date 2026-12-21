
import { useEffect, useRef } from "react";

import {
  ArcRotateCamera,
  Color3,
  Color4,
  DirectionalLight,
  Engine,
  GlowLayer,
  HemisphericLight,
  MeshBuilder,
  Scene,
  StandardMaterial,
  Texture,
  Vector3,
} from "@babylonjs/core";

export default function CinematicEarth() {
  const canvasRef = useRef(null);

  useEffect(() => {
    const canvas = canvasRef.current;
    if (!canvas) return undefined;

    const engine = new Engine(
      canvas,
      true,
      {
        preserveDrawingBuffer: false,
        stencil: true,
        antialias: true,
      },
      true
    );

    engine.setHardwareScalingLevel(
      Math.max(1, window.devicePixelRatio / 1.5)
    );

    const scene = new Scene(engine);
    scene.clearColor = new Color4(0, 0, 0, 0);

    const reducedMotion = window.matchMedia(
      "(prefers-reduced-motion: reduce)"
    ).matches;

    const camera = new ArcRotateCamera(
      "earthCamera",
      -Math.PI / 2,
      Math.PI / 2.15,
      6.4,
      Vector3.Zero(),
      scene
    );

    camera.attachControl(canvas, true);
    camera.lowerRadiusLimit = 5.4;
    camera.upperRadiusLimit = 7.5;
    camera.wheelDeltaPercentage = 0.01;
    camera.panningSensibility = 0;
    camera.minZ = 0.1;

    const hemisphere = new HemisphericLight(
      "earthAmbient",
      new Vector3(0, 1, 0),
      scene
    );

    hemisphere.intensity = 0.85;
    hemisphere.diffuse = new Color3(0.65, 0.78, 1);
    hemisphere.groundColor = new Color3(0.04, 0.08, 0.16);

    const sun = new DirectionalLight(
      "earthSun",
      new Vector3(-1, -0.4, -1),
      scene
    );

    sun.position = new Vector3(5, 3, -6);
    sun.intensity = 1.5;

    // Earth sphere
    const earth = MeshBuilder.CreateSphere(
      "earth",
      {
        diameter: 3.7,
        segments: 64,
      },
      scene
    );

    const earthMaterial = new StandardMaterial(
      "earthMaterial",
      scene
    );

    earthMaterial.diffuseColor = new Color3(
      0.18,
      0.38,
      0.62
    );

    earthMaterial.specularColor = new Color3(
      0.12,
      0.2,
      0.3
    );

    earthMaterial.specularPower = 48;

    const earthTexture = new Texture(
      "https://assets.babylonjs.com/textures/earth.jpg",
      scene,
      false,
      false,
      Texture.TRILINEAR_SAMPLINGMODE,
      () => {
        earthMaterial.diffuseTexture = earthTexture;
      },
      () => {
        // Keep the blue material if the remote texture fails.
      }
    );

    earth.material = earthMaterial;

    // Atmosphere shell
    const atmosphere = MeshBuilder.CreateSphere(
      "earthAtmosphere",
      {
        diameter: 3.92,
        segments: 48,
      },
      scene
    );

    const atmosphereMaterial = new StandardMaterial(
      "atmosphereMaterial",
      scene
    );

    atmosphereMaterial.emissiveColor = new Color3(
      0.08,
      0.32,
      0.75
    );

    atmosphereMaterial.diffuseColor = new Color3(
      0.04,
      0.12,
      0.3
    );

    atmosphereMaterial.alpha = 0.1;
    atmosphereMaterial.backFaceCulling = false;
    atmosphereMaterial.disableDepthWrite = true;

    atmosphere.material = atmosphereMaterial;

    // Orbital ring
    const orbit = MeshBuilder.CreateTorus(
      "earthOrbit",
      {
        diameter: 5.05,
        thickness: 0.012,
        tessellation: 128,
      },
      scene
    );

    orbit.rotation.x = Math.PI * 0.35;
    orbit.rotation.y = Math.PI * 0.08;

    const orbitMaterial = new StandardMaterial(
      "orbitMaterial",
      scene
    );

    orbitMaterial.emissiveColor = new Color3(
      0.75,
      0.12,
      0.2
    );

    orbitMaterial.diffuseColor = new Color3(
      0.45,
      0.08,
      0.12
    );

    orbit.material = orbitMaterial;

    // Orbital marker
    const satellite = MeshBuilder.CreateSphere(
      "orbitMarker",
      {
        diameter: 0.105,
        segments: 16,
      },
      scene
    );

    const satelliteMaterial = new StandardMaterial(
      "orbitMarkerMaterial",
      scene
    );

    satelliteMaterial.emissiveColor = new Color3(
      1,
      0.18,
      0.25
    );

    satellite.material = satelliteMaterial;

    // Subtle atmospheric glow
    const glow = new GlowLayer("earthGlow", scene);
    glow.intensity = 0.45;
    glow.blurKernelSize = 32;

    // Earth and orbital animation
    scene.onBeforeRenderObservable.add(() => {
      const delta = engine.getDeltaTime() / 1000;

      if (!reducedMotion) {
        earth.rotation.y += delta * 0.055;
        orbit.rotation.z += delta * 0.035;
      }

      const time = performance.now() * 0.001;

      satellite.position.set(
        Math.cos(time * 0.45) * 2.52,
        Math.sin(time * 0.45) * 0.65,
        Math.sin(time * 0.45) * 2.35
      );
    });

    engine.runRenderLoop(() => {
      scene.render();
    });

    const handleResize = () => {
      engine.resize();
    };

    window.addEventListener("resize", handleResize);

    return () => {
      window.removeEventListener(
        "resize",
        handleResize
      );

      scene.dispose();
      engine.dispose();
    };
  }, []);

  return (
    <canvas
      ref={canvasRef}
      aria-label="Animated three-dimensional Earth visualization"
      role="img"
      className="h-full w-full touch-pan-y outline-none"
    />
  );
}
