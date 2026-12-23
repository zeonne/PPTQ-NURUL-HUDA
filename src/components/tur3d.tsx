import { useEffect, useMemo, useRef, useState } from "react";
import { Canvas, useFrame } from "@react-three/fiber";
import * as THREE from "three";

import { MasjidDalam, MasjidLuar } from "@/components/masjid";
import { AREA, type Area } from "@/lib/area";

type V3 = [number, number, number];
const vec = (x: number, y: number, z: number) => new THREE.Vector3(x, y, z);

// A slower, wider establishing move keeps the full mosque readable before the closer views.
const CAMERA_PATH = [
  [vec(0, 23, 29), vec(0, 2.2, 1)],
  [vec(0, 11, 20), vec(0, 2.2, 0)],
  [vec(14, 8.5, 10), vec(0, 2.4, 0)],
  [vec(-14, 8, 10), vec(0, 2.2, 0)],
  [vec(0, 6.2, 13), vec(0, 2.1, -1.5)],
] as const;

const PALMS: V3[] = [
  [-12, 0, 7],
  [12, 0, 7],
  [-12, 0, -7],
  [12, 0, -7],
  [-9, 0, 12],
  [9, 0, 12],
  [-9, 0, -12],
  [9, 0, -12],
];

function Solid({
  p,
  size,
  color,
  roughness = 0.82,
}: {
  p: V3;
  size: V3;
  color: string;
  roughness?: number;
}) {
  return (
    <mesh position={p} castShadow receiveShadow>
      <boxGeometry args={size} />
      <meshStandardMaterial color={color} roughness={roughness} />
    </mesh>
  );
}

function GenericBuilding({ a }: { a: Area }) {
  const front = a.d / 2 + 0.03;
  return (
    <group position={[a.x, 0, a.z]}>
      <Solid p={[0, 0.18, 0]} size={[a.w + 0.28, 0.36, a.d + 0.28]} color="#b9a98e" />
      <Solid p={[0, a.h / 2 + 0.36, 0]} size={[a.w, a.h, a.d]} color={a.warna} />
      <Solid p={[0, a.h + 0.42, 0]} size={[a.w + 0.2, 0.12, a.d + 0.2]} color="#e5dac7" />
      <Solid p={[0, 0.6, front]} size={[0.72, 1.2, 0.045]} color="#4e3c2b" />
      {[-0.32, 0.32].map((f) => (
        <group key={f} position={[f * a.w, a.h * 0.62, front + 0.025]}>
          <Solid p={[0, 0, 0]} size={[0.58, 0.72, 0.035]} color="#6d9398" roughness={0.3} />
          <Solid p={[0, 0, 0.025]} size={[0.045, 0.78, 0.025]} color="#d5c9b7" />
          <Solid p={[0, 0, 0.025]} size={[0.62, 0.045, 0.025]} color="#d5c9b7" />
        </group>
      ))}
      <group position-y={a.h + 0.7} scale={[(a.w + 0.3) / 1.414, 1, (a.d + 0.3) / 1.414]}>
        <mesh rotation-y={Math.PI / 4} castShadow>
          <coneGeometry args={[1, 0.72, 4]} />
          <meshStandardMaterial color="#a64f37" roughness={0.82} />
        </mesh>
      </group>
    </group>
  );
}

function GenericInterior({ a }: { a: Area }) {
  const { w, d, h } = a;
  const rows = [-0.32, -0.08, 0.16].map((f) => f * d);
  return (
    <group position={[a.x, 0, a.z]}>
      <Solid p={[0, 0.05, 0]} size={[w, 0.1, d]} color="#dfd1b7" />
      <Solid p={[0, h / 2, -d / 2]} size={[w, h, 0.1]} color={a.warna} />
      <Solid p={[-w / 2, h / 2, 0]} size={[0.1, h, d]} color={a.warna} />
      <Solid p={[w / 2, h / 2, 0]} size={[0.1, h, d]} color={a.warna} />
      {a.id === "asrama" &&
        rows.map((z) =>
          [-1, 1].map((side) => (
            <group key={`${z}${side}`} position={[side * (w / 2 - 0.4), 0, z]}>
              <Solid p={[0, 0.22, 0]} size={[0.6, 0.2, 0.95]} color="#426f81" />
              <Solid p={[0, 0.37, -0.32]} size={[0.45, 0.1, 0.22]} color="#f5f0e7" />
            </group>
          )),
        )}
      {a.id === "kelas" && (
        <>
          <Solid p={[0, 0.95, -d / 2 + 0.07]} size={[1.6, 0.7, 0.05]} color="#f4f3e9" />
          {rows.map((z) =>
            [-0.55, 0.55].map((x) => (
              <group key={`${z}${x}`} position={[x, 0, z + 0.3]}>
                <Solid p={[0, 0.42, 0]} size={[0.7, 0.06, 0.4]} color="#cda36f" />
                <Solid p={[0, 0.21, 0]} size={[0.08, 0.4, 0.08]} color="#554b3d" />
              </group>
            )),
          )}
        </>
      )}
    </group>
  );
}

function PalmFrond({ angle, length }: { angle: number; length: number }) {
  const geometry = useMemo(() => {
    const points = [
      new THREE.Vector3(0, 0, 0),
      new THREE.Vector3(Math.sin(angle) * length * 0.35, -0.08, Math.cos(angle) * length * 0.35),
      new THREE.Vector3(Math.sin(angle) * length * 0.72, -0.32, Math.cos(angle) * length * 0.72),
      new THREE.Vector3(Math.sin(angle) * length, -0.62, Math.cos(angle) * length),
    ];
    const curve = new THREE.CatmullRomCurve3(points);
    return new THREE.TubeGeometry(curve, 10, 0.018, 5, false);
  }, [angle, length]);

  return (
    <mesh geometry={geometry} castShadow>
      <meshStandardMaterial color="#3f754a" roughness={0.9} />
    </mesh>
  );
}

function Palm({ x, z }: { x: number; z: number }) {
  return (
    <group position={[x, 0, z]}>
      <mesh position-y={1.45} castShadow>
        <cylinderGeometry args={[0.12, 0.23, 2.9, 10]} />
        <meshStandardMaterial color="#80634b" roughness={0.96} />
      </mesh>
      <group position-y={2.72}>
        {Array.from({ length: 10 }, (_, i) => (
          <group key={i} rotation-y={(i / 10) * Math.PI * 2}>
            <PalmFrond angle={0} length={1.45} />
          </group>
        ))}
      </group>
    </group>
  );
}

function StoneGround() {
  return (
    <group>
      <mesh rotation-x={-Math.PI / 2} receiveShadow>
        <planeGeometry args={[56, 56]} />
        <meshStandardMaterial color="#d9d6ce" roughness={0.34} metalness={0.04} />
      </mesh>
      {Array.from({ length: 57 }, (_, i) => (
        <mesh key={`tilex${i}`} position={[-28 + i, 0.012, 0]} rotation-x={-Math.PI / 2}>
          <planeGeometry args={[0.012, 56]} />
          <meshBasicMaterial color="#c4c0b7" />
        </mesh>
      ))}
      {Array.from({ length: 57 }, (_, i) => (
        <mesh key={`tilez${i}`} position={[0, 0.013, -28 + i]} rotation-x={-Math.PI / 2}>
          <planeGeometry args={[56, 0.012]} />
          <meshBasicMaterial color="#c4c0b7" />
        </mesh>
      ))}
    </group>
  );
}

function DistantCity() {
  const buildings = [
    [-22, 2.8, -18, 5, 5.6, 4],
    [-16, 3.5, -20, 4.5, 7, 5],
    [-9, 2.5, -22, 5, 5, 4],
    [0, 3.2, -22, 6, 6.4, 5],
    [8, 2.6, -21, 5, 5.2, 4],
    [17, 3.5, -18, 6, 7, 5],
    [23, 2.7, -14, 4.8, 5.4, 4],
  ] as const;
  return (
    <group>
      {buildings.map(([x, y, z, w, h, d], i) => (
        <group key={i}>
          <mesh position={[x, h / 2, z]} castShadow>
            <boxGeometry args={[w, h, d]} />
            <meshStandardMaterial color={i % 2 ? "#bba98f" : "#cabb9f"} roughness={0.9} />
          </mesh>
          {Array.from({ length: Math.max(2, Math.floor(w / 1.2)) }, (_, j) => (
            <mesh
              key={j}
              position={[
                x - w / 2 + (j + 0.5) * (w / Math.max(2, Math.floor(w / 1.2))),
                1.5,
                z + d / 2 + 0.012,
              ]}
            >
              <planeGeometry args={[0.42, 0.55]} />
              <meshStandardMaterial color="#827f78" roughness={0.4} />
            </mesh>
          ))}
        </group>
      ))}
    </group>
  );
}

function Scene({
  progress,
  selected,
  inside,
}: {
  progress: { current: number };
  selected: Area | null;
  inside: boolean;
}) {
  const buildingGroup = useRef<THREE.Group>(null);
  const reveal = useRef(0);
  const cameraState = useRef({
    position: vec(0, 23, 29),
    target: vec(0, 2, 0),
    look: vec(0, 2, 0),
  });

  useFrame(({ camera }, delta) => {
    reveal.current = Math.min(reveal.current + delta / 2.8, 1);
    const scale = THREE.MathUtils.smoothstep(reveal.current, 0, 1);
    buildingGroup.current?.scale.set(
      0.985 + scale * 0.015,
      Math.max(scale, 0.01),
      0.985 + scale * 0.015,
    );

    const { position, target, look } = cameraState.current;
    if (selected && inside) {
      position.set(selected.x, Math.max(2.2, selected.h * 0.9), selected.z + selected.d / 2 - 0.1);
      target.set(selected.x, 1.05, selected.z - selected.d / 3);
    } else if (selected) {
      position.set(
        selected.x + 6.5,
        Math.max(5.5, selected.h * 1.25),
        selected.z + selected.d + 6.5,
      );
      target.set(selected.x, 2.0, selected.z);
    } else {
      const p = progress.current * (CAMERA_PATH.length - 1);
      const index = Math.min(Math.floor(p), CAMERA_PATH.length - 2);
      const local = p - index;
      position.lerpVectors(CAMERA_PATH[index]![0], CAMERA_PATH[index + 1]![0], local);
      target.lerpVectors(CAMERA_PATH[index]![1], CAMERA_PATH[index + 1]![1], local);
    }
    const smooth = 1 - Math.exp(-2.7 * delta);
    camera.position.lerp(position, smooth);
    look.lerp(target, smooth);
    camera.lookAt(look);
  });

  return (
    <>
      <color attach="background" args={["#cbd9df"]} />
      <fog attach="fog" args={["#cbd9df", 34, 78]} />
      <hemisphereLight args={["#fffaf0", "#827b6c", 1.75]} />
      <ambientLight intensity={0.28} />
      <directionalLight
        position={[18, 28, 12]}
        intensity={2.25}
        castShadow
        shadow-mapSize-width={2048}
        shadow-mapSize-height={2048}
        shadow-camera-left={-30}
        shadow-camera-right={30}
        shadow-camera-top={30}
        shadow-camera-bottom={-30}
        shadow-bias={-0.00015}
      />
      <directionalLight position={[-15, 12, -10]} intensity={0.55} color="#e5e8f1" />
      <StoneGround />
      <DistantCity />

      <group ref={buildingGroup}>
        {AREA.map((area) => {
          const isInside = inside && selected?.id === area.id;
          if (area.id === "masjid") {
            return isInside ? (
              <MasjidDalam key={area.id} a={area} />
            ) : (
              <MasjidLuar key={area.id} a={area} />
            );
          }
          return isInside ? (
            <GenericInterior key={area.id} a={area} />
          ) : (
            <GenericBuilding key={area.id} a={area} />
          );
        })}
        {PALMS.map(([x, , z]) => (
          <Palm key={`${x}-${z}`} x={x} z={z} />
        ))}
      </group>
    </>
  );
}

export default function Tur3D() {
  const wrapper = useRef<HTMLDivElement>(null);
  const progress = useRef(0);
  const [selected, setSelected] = useState<Area | null>(null);
  const [inside, setInside] = useState(false);

  useEffect(() => {
    const updateProgress = () => {
      if (!wrapper.current) return;
      const rect = wrapper.current.getBoundingClientRect();
      const denominator = Math.max(1, rect.height - window.innerHeight);
      progress.current = Math.min(Math.max(-rect.top / denominator, 0), 1);
    };
    const onScroll = () => updateProgress();
    updateProgress();
    window.addEventListener("scroll", onScroll, { passive: true });
    return () => window.removeEventListener("scroll", onScroll);
  }, []);

  const showArea = (area: Area) => {
    setSelected(area);
    setInside(false);
  };

  return (
    <div ref={wrapper} className="relative h-[420vh] bg-[#d9d6ce]">
      <div className="sticky top-0 h-screen overflow-hidden">
        <Canvas
          shadows
          dpr={[1, 1.8]}
          gl={{
            antialias: true,
            toneMapping: THREE.ACESFilmicToneMapping,
            toneMappingExposure: 1.12,
          }}
          camera={{ position: [0, 23, 29], fov: 42, near: 0.1, far: 160 }}
        >
          <Scene progress={progress} selected={selected} inside={inside} />
        </Canvas>

        <div className="absolute bottom-5 left-4 right-4 mx-auto max-w-3xl rounded-[1.35rem] border border-white/25 bg-[#183a31]/90 p-4 text-white shadow-2xl shadow-black/25 backdrop-blur-xl sm:bottom-7 sm:p-5">
          <div className="mb-2 flex items-center justify-between gap-3">
            <div>
              <div className="text-[10px] font-semibold uppercase tracking-[0.24em] text-[#e0c17c] sm:text-xs">
                Virtual Heritage Experience
              </div>
              <div className="mt-1 text-lg font-semibold tracking-wide sm:text-xl">
                Kompleks Masjid Nabawi
              </div>
            </div>
            <div className="hidden rounded-full border border-white/15 px-3 py-1 text-[10px] tracking-widest text-white/60 sm:block">
              3D INTERACTIVE TOUR
            </div>
          </div>

          <div className="flex flex-wrap gap-2">
            {AREA.map((area) => (
              <button
                key={area.id}
                type="button"
                aria-pressed={selected?.id === area.id}
                onClick={() => showArea(area)}
                className="rounded-full border border-[#d6bd79]/55 bg-white/[0.04] px-3 py-1.5 text-xs font-medium text-white/90 transition hover:border-[#e5cb8d] hover:bg-white/10 aria-pressed:border-[#e5cb8d] aria-pressed:bg-[#e5cb8d] aria-pressed:text-[#193b31] sm:text-sm"
              >
                {area.nama}
              </button>
            ))}
          </div>

          {selected && (
            <div className="mt-3 flex flex-wrap items-center gap-2">
              <button
                type="button"
                onClick={() => setInside((value) => !value)}
                className="rounded-full bg-[#f0e5ca] px-4 py-1.5 text-xs font-semibold text-[#193b31] transition hover:bg-white sm:text-sm"
              >
                {inside ? "Kembali ke eksterior" : "Masuk ke interior"}
              </button>
              <button
                type="button"
                onClick={() => {
                  setSelected(null);
                  setInside(false);
                }}
                className="rounded-full border border-white/25 px-4 py-1.5 text-xs text-white/80 transition hover:bg-white/10 sm:text-sm"
              >
                Lihat keseluruhan
              </button>
            </div>
          )}

          <p className="mt-3 text-xs leading-relaxed text-white/80 sm:text-sm">
            {selected
              ? selected.ket
              : "Geser halaman untuk menikmati beberapa sudut kompleks, atau pilih area untuk melihatnya lebih dekat."}
          </p>
          <p className="mt-1 text-[10px] leading-relaxed text-white/45">
            Rekonstruksi visual konseptual berbasis elemen arsitektur yang terlihat; bukan model
            ukur resmi atau replika presisi.
          </p>
        </div>
      </div>
    </div>
  );
}
