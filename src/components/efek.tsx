import { useEffect, useMemo, useRef } from "react";
import { useFrame, useThree } from "@react-three/fiber";
import * as THREE from "three";
import { AREA } from "@/lib/area";
import { Reflector } from "three/examples/jsm/objects/Reflector.js";
import { EffectComposer } from "three/examples/jsm/postprocessing/EffectComposer.js";
import { RenderPass } from "three/examples/jsm/postprocessing/RenderPass.js";
import { UnrealBloomPass } from "three/examples/jsm/postprocessing/UnrealBloomPass.js";
import { OutputPass } from "three/examples/jsm/postprocessing/OutputPass.js";

// 01 Procedural noise: dipakai untuk bump (02) dan roughness (03)
function buatNoise(dasar: number, ragam: number) {
  const n = 128;
  const acak = (x: number, y: number) => {
    const s = Math.sin((x % 64) * 127.1 + (y % 64) * 311.7) * 43758.5453;
    return s - Math.floor(s);
  };
  const halus = (x: number, y: number) => {
    const i = Math.floor(x),
      j = Math.floor(y),
      u = x - i,
      w = y - j;
    const atas = THREE.MathUtils.lerp(acak(i, j), acak(i + 1, j), u);
    const bawah = THREE.MathUtils.lerp(acak(i, j + 1), acak(i + 1, j + 1), u);
    return THREE.MathUtils.lerp(atas, bawah, w);
  };
  const data = new Uint8Array(n * n * 4);
  for (let y = 0; y < n; y++)
    for (let x = 0; x < n; x++) {
      const v = dasar + (halus(x / 4, y / 4) * 0.65 + halus(x / 2, y / 2) * 0.35 - 0.5) * ragam;
      data.fill(Math.min(255, v * 255), (y * n + x) * 4, (y * n + x) * 4 + 4);
    }
  const t = new THREE.DataTexture(data, n, n);
  t.wrapS = t.wrapT = THREE.RepeatWrapping;
  t.repeat.set(3, 3);
  t.magFilter = THREE.LinearFilter;
  t.needsUpdate = true;
  return t;
}

// 04 ambient occlusion (tiruan): gelap lembut di kaki bangunan
function buatBayanganKaki() {
  const c = document.createElement("canvas");
  c.width = c.height = 128;
  const g = c.getContext("2d")!;
  g.shadowColor = "rgba(0,0,0,0.75)";
  g.shadowBlur = 18;
  g.shadowOffsetX = 200;
  g.fillStyle = "#000";
  g.fillRect(-176, 24, 80, 80);
  return new THREE.CanvasTexture(c);
}

// 08 Fresnel rim di semua material, 06 subsurface (tiruan) untuk daun dan payung
function tambahShader(m: THREE.MeshStandardMaterial, tembus: number) {
  m.onBeforeCompile = (shader) => {
    shader.uniforms["uTembus"] = { value: tembus };
    shader.fragmentShader =
      "uniform float uTembus;\n" +
      shader.fragmentShader.replace(
        "#include <opaque_fragment>",
        `float tepi = pow(1.0 - saturate(dot(normal, geometryViewDir)), 3.0);
        outgoingLight += vec3(0.55, 0.7, 0.9) * tepi * 0.18;
        #if NUM_DIR_LIGHTS > 0
          float belakang = pow(saturate(dot(geometryViewDir, -directionalLights[0].direction) * 0.5 + 0.5), 3.0);
          outgoingLight += diffuseColor.rgb * directionalLights[0].color * belakang * uTembus;
        #endif
        #include <opaque_fragment>`,
      );
  };
  m.needsUpdate = true;
}

export function Efek({ masuk }: { masuk: string | null }) {
  const { gl, scene, camera, size } = useThree();
  const bump = useMemo(() => buatNoise(0.5, 1), []);
  const kasar = useMemo(() => buatNoise(0.85, 0.5), []);
  const sudah = useRef(new WeakSet<THREE.Material>());
  const kabut = useMemo(() => new THREE.Fog("#bfe0ea", 24, 65), []);

  // 07 Planar reflection: kolam di pelataran masjid
  const kolam = useMemo(() => {
    const r = new Reflector(new THREE.PlaneGeometry(2.4, 1.6), {
      color: 0x7fa8b0,
      textureWidth: 512,
      textureHeight: 512,
    });
    r.rotation.x = -Math.PI / 2;
    r.position.set(0, 0.09, -0.5);
    return r;
  }, []);

  // 10 bloom, 11 ACES (diterapkan oleh OutputPass)
  const ao = useMemo(buatBayanganKaki, []);
  const olah = useMemo(() => {
    gl.toneMapping = THREE.ACESFilmicToneMapping;
    gl.shadowMap.type = THREE.PCFShadowMap;
    const c = new EffectComposer(gl);
    c.addPass(new RenderPass(scene, camera));
    c.addPass(new UnrealBloomPass(new THREE.Vector2(256, 256), 0.35, 0.4, 0.92));
    c.addPass(new OutputPass());
    return c;
  }, [gl, scene, camera]);

  useEffect(() => {
    olah.setPixelRatio(gl.getPixelRatio());
    olah.setSize(size.width, size.height);
  }, [olah, gl, size]);

  // diulang saat masuk/keluar karena ada benda baru
  useEffect(() => {
    scene.traverse((o) => {
      const mesh = o as THREE.Mesh;
      const m = mesh.material as THREE.MeshStandardMaterial | undefined;
      if (!mesh.isMesh || !m?.isMeshStandardMaterial) return;
      mesh.castShadow = mesh.receiveShadow = true; // 05 directional shadow
      if (sudah.current.has(m)) return;
      sudah.current.add(m);
      m.bumpMap = bump;
      m.bumpScale = 0.5;
      m.roughnessMap = kasar;
      tambahShader(m, mesh.userData["tembus"] ? 0.5 : 0);
    });
  }, [masuk, scene, bump, kasar]);

  useFrame(() => {
    // 09 distance fog mengikuti warna langit
    if (scene.background instanceof THREE.Color) kabut.color.copy(scene.background);
    scene.fog = kabut;
    olah.render();
  }, 1);

  return (
    <>
      <primitive object={kolam} />
      {AREA.map((a) => (
        <mesh key={a.id} position={[a.x, 0.075, a.z]} rotation-x={-Math.PI / 2}>
          <planeGeometry args={[a.w * 1.6, a.d * 1.6]} />
          <meshBasicMaterial map={ao} transparent depthWrite={false} />
        </mesh>
      ))}
      {[-1.7, 1.7].flatMap((x) =>
        [-1.9, 0.8].map((z) => (
          <group key={`${x}${z}`} position={[x, 0, z]}>
            <mesh position-y={0.45}>
              <cylinderGeometry args={[0.03, 0.04, 0.9, 8]} />
              <meshStandardMaterial color="#333333" />
            </mesh>
            <mesh position-y={0.97}>
              <sphereGeometry args={[0.1, 16, 12]} />
              <meshStandardMaterial color="#fff0c0" emissive="#ffc34d" emissiveIntensity={3} />
            </mesh>
          </group>
        )),
      )}
    </>
  );
}
