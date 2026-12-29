import { useEffect, useMemo, useRef } from "react";
import { useFrame, useThree } from "@react-three/fiber";
import * as THREE from "three";
import { RoomEnvironment } from "three/examples/jsm/environments/RoomEnvironment.js";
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

// tekstur material prosedural (dibuat di browser, tanpa file gambar)
type Jenis = "batu" | "marmer" | "genteng" | "kayu" | "rumput" | "paving";
function buatTekstur(jenis: Jenis, ulang: [number, number]) {
  const n = 1024;
  const c = document.createElement("canvas");
  c.width = c.height = n;
  const g = c.getContext("2d")!;
  let benih = 7;
  const acak = () => (benih = (benih * 16807) % 2147483647) / 2147483647;
  const abu = (v: number, a = 1) => `rgba(${v},${v},${v},${a})`;
  g.fillStyle = abu(225);
  g.fillRect(0, 0, n, n);
  if (jenis === "batu" || jenis === "paving") {
    const t = jenis === "batu" ? 128 : 256;
    for (let y = 0; y < n; y += t)
      for (let x = -t; x < n; x += t * 2) {
        const gx = x + ((y / t) % 2) * t;
        g.fillStyle = abu(205 + acak() * 45);
        g.fillRect(gx + 3, y + 3, t * 2 - 6, t - 6);
      }
  }
  if (jenis === "genteng")
    for (let y = 0; y < n; y += 64)
      for (let x = 0; x < n; x += 48) {
        const grad = g.createLinearGradient(x, 0, x + 48, 0);
        const v = 180 + acak() * 60;
        grad.addColorStop(0, abu(v - 80));
        grad.addColorStop(0.5, abu(v + 15));
        grad.addColorStop(1, abu(v - 80));
        g.fillStyle = grad;
        g.fillRect(x, y, 46, 58);
      }
  if (jenis === "kayu")
    for (let x = 0; x < n; x += 3) {
      g.fillStyle = abu(165 + Math.sin(x / 23 + acak()) * 45 + acak() * 35);
      g.fillRect(x, 0, 3, n);
    }
  if (jenis === "marmer") {
    for (let i = 0; i < 40; i++) {
      let x = acak() * n,
        y = acak() * n;
      g.strokeStyle = abu(150, 0.25);
      g.lineWidth = acak() * 3;
      g.beginPath();
      g.moveTo(x, y);
      for (let j = 0; j < 12; j++) g.lineTo((x += acak() * 60 - 15), (y += acak() * 60 - 30));
      g.stroke();
    }
    g.fillStyle = abu(170, 0.6);
    for (let i = 0; i <= n; i += 256) {
      g.fillRect(i, 0, 3, n);
      g.fillRect(0, i, n, 3);
    }
  }
  // noda, bintik, dan pelapukan
  const jumlah = jenis === "rumput" ? 60000 : 14000;
  for (let i = 0; i < jumlah; i++) {
    g.fillStyle = abu(
      jenis === "rumput" ? 90 + acak() * 165 : 60 + acak() * 195,
      jenis === "rumput" ? 0.7 : 0.14,
    );
    g.fillRect(
      acak() * n,
      acak() * n,
      2 + acak() * 3,
      jenis === "rumput" ? 4 + acak() * 10 : 2 + acak() * 3,
    );
  }
  const t = new THREE.CanvasTexture(c);
  t.wrapS = t.wrapT = THREE.RepeatWrapping;
  t.repeat.set(...ulang);
  t.colorSpace = THREE.SRGBColorSpace;
  t.anisotropy = 8;
  return t;
}

// material dipilih dari warna dasarnya: [jenis, roughness, metalness]
const BAHAN: Record<string, [Jenis | null, number, number]> = {
  e8dcc0: ["batu", 0.85, 0],
  e8e2d4: ["batu", 0.85, 0],
  c9a227: [null, 0.3, 0.85],
  eeeae0: ["marmer", 0.18, 0],
  f4efe0: ["marmer", 0.3, 0],
  a4472f: ["genteng", 0.65, 0],
  "5a3b28": ["kayu", 0.55, 0],
  "6b4530": ["kayu", 0.55, 0],
  "5c8a62": ["rumput", 1, 0],
  "3f6b4f": ["rumput", 1, 0],
  "1f4a5c": [null, 0.04, 0.9],
  b9c0c4: [null, 0.25, 0.85],
  "2e7d4f": [null, 0.3, 0.5],
  a89f8e: ["paving", 0.8, 0],
  d9d2c0: ["batu", 0.8, 0],
};

type V = [number, number, number];
function Balok({ p, u, c }: { p: V; u: V; c: string }) {
  return (
    <mesh position={p}>
      <boxGeometry args={u} />
      <meshStandardMaterial color={c} />
    </mesh>
  );
}
function Tiang({ p, r, t, c = "#f4efe0" }: { p: V; r: number; t: number; c?: string }) {
  return (
    <group position={p}>
      <mesh position-y={t / 2}>
        <cylinderGeometry args={[r * 0.85, r, t, 20]} />
        <meshStandardMaterial color={c} />
      </mesh>
      <Balok p={[0, 0.05, 0]} u={[r * 3, 0.1, r * 3]} c="#d9d2c0" />
      <Balok p={[0, t, 0]} u={[r * 3, 0.08, r * 3]} c="#d9d2c0" />
    </group>
  );
}

// kosen, teras bertiang, umpak, dan bubungan tiap bangunan
function Detail() {
  return (
    <>
      {AREA.map((a) => {
        const depan = a.d / 2;
        const masjid = a.id === "masjid";
        return (
          <group key={a.id} position={[a.x, 0, a.z]}>
            <Balok p={[0, 0.08, 0]} u={[a.w + 0.25, 0.16, a.d + 0.25]} c="#d9d2c0" />
            <Balok p={[0, a.h - 0.06, 0]} u={[a.w + 0.14, 0.09, a.d + 0.14]} c="#d9d2c0" />
            {masjid
              ? [-1.88, -1.12, -0.38, 0.38, 1.12, 1.88].map((x) => (
                  <Tiang key={x} p={[x, 0, depan + 0.16]} r={0.065} t={a.h - 0.15} />
                ))
              : [-0.46, -0.16, 0.16, 0.46].map((f) => (
                  <Tiang key={f} p={[f * a.w, 0, depan + 0.45]} r={0.055} t={a.h - 0.1} />
                ))}
            {!masjid && (
              <>
                <Balok p={[0, a.h, depan + 0.28]} u={[a.w + 0.15, 0.08, 0.6]} c="#a4472f" />
                <Balok p={[0, a.h + 0.82, 0]} u={[0.1, 0.1, 0.2]} c="#5a3b28" />
                {[-0.3, 0.3].map((f) => (
                  <group key={f} position={[f * a.w, a.h * 0.6, depan + 0.03]}>
                    {[-0.27, 0.27].map((y) => (
                      <Balok key={y} p={[0, y, 0]} u={[0.5, 0.05, 0.07]} c="#5a3b28" />
                    ))}
                    {[-0.22, 0, 0.22].map((x) => (
                      <Balok key={x} p={[x, 0, 0]} u={[0.035, 0.52, 0.05]} c="#5a3b28" />
                    ))}
                  </group>
                ))}
              </>
            )}
          </group>
        );
      })}
    </>
  );
}

// jalan setapak, pagar keliling, semak, dan palem
function Lingkungan() {
  const palem: [number, number][] = [
    [-3.6, -2],
    [3.6, -2],
    [-3.6, 4.6],
    [3.6, 4.6],
    [-7.8, 1],
    [7.8, 1],
  ];
  return (
    <>
      <Balok p={[0, 0.02, 5.2]} u={[1.6, 0.03, 8]} c="#a89f8e" />
      <Balok p={[0, 0.021, 4.2]} u={[11, 0.03, 0.9]} c="#a89f8e" />
      {[
        [0, -8, 18, 0.2],
        [-9, 0.5, 0.2, 17],
        [9, 0.5, 0.2, 17],
        [-5, 9, 8, 0.2],
        [5, 9, 8, 0.2],
      ].map(([x, z, w, d]) => (
        <group key={`${x}${z}`}>
          <Balok p={[x!, 0.4, z!]} u={[w!, 0.8, d!]} c="#e8e2d4" />
          <Balok p={[x!, 0.84, z!]} u={[w! + 0.1, 0.08, d! + 0.1]} c="#d9d2c0" />
        </group>
      ))}
      {[-1, 1].map((i) => (
        <group key={i} position={[i * 1, 0, 9]}>
          <Balok p={[0, 0.8, 0]} u={[0.4, 1.6, 0.4]} c="#d9d2c0" />
          <Balok p={[0, 1.66, 0]} u={[0.52, 0.12, 0.52]} c="#2e7d4f" />
        </group>
      ))}
      {Array.from({ length: 34 }, (_, i) => {
        const sisi = i % 2 ? 1 : -1;
        return (
          <mesh
            key={i}
            position={[sisi * (8.6 - (i % 3) * 0.08), 0.22, -7.4 + Math.floor(i / 2) * 0.95]}
            scale={[1, 0.75, 1]}
            userData={{ tembus: true }}
          >
            <icosahedronGeometry args={[0.32 + (i % 5) * 0.025, 2]} />
            <meshStandardMaterial color={i % 3 ? "#3f7a3c" : "#56903f"} flatShading />
          </mesh>
        );
      })}
      {palem.map(([x, z]) => (
        <group key={`${x}${z}`} position={[x, 0, z]}>
          <Tiang p={[0, 0, 0]} r={0.09} t={2.1} c="#6b4530" />
          {Array.from({ length: 9 }, (_, i) => (
            <group key={i} position-y={2.15} rotation-y={(i / 9) * Math.PI * 2}>
              <mesh
                position={[0.45, -0.08, 0]}
                rotation-z={-0.35}
                scale={[1, 0.06, 0.22]}
                userData={{ tembus: true }}
              >
                <sphereGeometry args={[0.55, 12, 8]} />
                <meshStandardMaterial color="#3f7a3c" />
              </mesh>
            </group>
          ))}
        </group>
      ))}
    </>
  );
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

export function Efek({ masuk, waktu }: { masuk: string | null; waktu: { current: number } }) {
  const tambahan = useRef<THREE.Group>(null);
  const tekstur = useRef<Partial<Record<Jenis, THREE.CanvasTexture>>>({});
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
    gl.toneMappingExposure = 0.85;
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

  // peta lingkungan untuk pantulan material PBR
  useEffect(() => {
    const pm = new THREE.PMREMGenerator(gl);
    const env = pm.fromScene(new RoomEnvironment(), 0.04);
    scene.environment = env.texture;
    scene.environmentIntensity = 0.35;
    return () => {
      scene.environment = null;
      env.dispose();
      pm.dispose();
    };
  }, [gl, scene]);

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
      const bahan = BAHAN[m.color.getHexString()];
      if (bahan) {
        const [jenis, halus, logam] = bahan;
        m.roughness = halus;
        m.metalness = logam;
        if (jenis) {
          const ulang: [number, number] =
            jenis === "rumput" ? [24, 24] : jenis === "paving" ? [2, 8] : [2, 2];
          const t = (tekstur.current[jenis] ??= buatTekstur(jenis, ulang));
          m.map = m.bumpMap = t;
          m.bumpScale = 1.5;
          m.roughnessMap = null;
        }
      }
      tambahShader(m, mesh.userData["tembus"] ? 0.5 : 0);
    });
  }, [masuk, scene, bump, kasar]);

  useFrame(() => {
    // 09 distance fog mengikuti warna langit
    if (scene.background instanceof THREE.Color) kabut.color.copy(scene.background);
    scene.fog = kabut;
    // detail ikut muncul bersama bangunan saat intro
    const g = tambahan.current;
    if (g) {
      const k = THREE.MathUtils.smoothstep(waktu.current, 2.8, 4.2);
      g.visible = k > 0;
      g.scale.y = Math.max(k, 0.001);
    }
    olah.render();
  }, 1);

  return (
    <>
      <primitive object={kolam} />
      <group ref={tambahan}>
        <Detail />
        <Lingkungan />
      </group>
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
