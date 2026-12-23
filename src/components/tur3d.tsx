import { useEffect, useRef, useState } from "react";
import { Canvas, useFrame } from "@react-three/fiber";
import * as THREE from "three";

import { MasjidDalam, MasjidLuar } from "@/components/masjid";
import { AREA, type Area } from "@/lib/area";

const vec = (x: number, y: number, z: number) => new THREE.Vector3(x, y, z);

// Kamera dibuat mendekat perlahan, lalu mengitari bangunan dan halaman.
const JALUR = [
  [vec(0, 17, 15), vec(0, 0.5, 0)],
  [vec(0, 6, 13), vec(0, 1.2, 0)],
  [vec(10, 5.5, 5), vec(0, 1.1, 0)],
  [vec(-10, 5.5, 4), vec(0, 1.1, 0)],
  [vec(0, 4.2, 7), vec(0, 1.1, -2)],
] as const;

const PALMS = [
  [-8, 6],
  [8, 6],
  [-8, -5],
  [8, -5],
  [-6, 1],
  [6, 1],
] as const;

type V3 = [number, number, number];

function Solid({ p, size, color }: { p: V3; size: V3; color: string }) {
  return (
    <mesh position={p} castShadow receiveShadow>
      <boxGeometry args={size} />
      <meshStandardMaterial color={color} roughness={0.82} />
    </mesh>
  );
}

function GenericBuilding({ a }: { a: Area }) {
  const front = a.d / 2 + 0.02;
  return (
    <group position={[a.x, 0, a.z]}>
      <Solid p={[0, a.h / 2, 0]} size={[a.w, a.h, a.d]} color={a.warna} />
      <Solid p={[0, a.h + 0.06, 0]} size={[a.w + 0.2, 0.12, a.d + 0.2]} color="#d8c9a9" />
      <Solid p={[0, 0.48, front]} size={[0.62, 0.96, 0.035]} color="#604630" />
      {[-0.28, 0.28].map((f) => (
        <mesh key={f} position={[f * a.w, a.h * 0.62, front]}>
          <planeGeometry args={[0.42, 0.52]} />
          <meshStandardMaterial color="#6f9ca4" roughness={0.35} />
        </mesh>
      ))}
      <group position-y={a.h + 0.32} scale={[(a.w + 0.3) / 1.414, 1, (a.d + 0.3) / 1.414]}>
        <mesh rotation-y={Math.PI / 4} castShadow>
          <coneGeometry args={[1, 0.72, 4]} />
          <meshStandardMaterial color="#a4472f" roughness={0.85} />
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
      <Solid p={[0, 0.05, 0]} size={[w, 0.08, d]} color="#d5b98e" />
      <Solid p={[0, h / 2, -d / 2]} size={[w, h, 0.08]} color={a.warna} />
      <Solid p={[-w / 2, h / 2, 0]} size={[0.08, h, d]} color={a.warna} />
      <Solid p={[w / 2, h / 2, 0]} size={[0.08, h, d]} color={a.warna} />

      {a.id === "asrama" &&
        rows.map((z) =>
          [-1, 1].map((side) => (
            <group key={`${z}${side}`} position={[side * (w / 2 - 0.4), 0, z]}>
              <Solid p={[0, 0.22, 0]} size={[0.6, 0.2, 0.95]} color="#2f6b8a" />
              <Solid p={[0, 0.37, -0.32]} size={[0.45, 0.1, 0.22]} color="#ffffff" />
            </group>
          )),
        )}
      {a.id === "kelas" && (
        <>
          <Solid p={[0, 0.95, -d / 2 + 0.07]} size={[1.6, 0.7, 0.04]} color="#f6f6f0" />
          {rows.map((z) =>
            [-0.55, 0.55].map((x) => (
              <group key={`${z}${x}`} position={[x, 0, z + 0.3]}>
                <Solid p={[0, 0.42, 0]} size={[0.7, 0.06, 0.4]} color="#d9a86c" />
                <Solid p={[0, 0.21, 0]} size={[0.08, 0.4, 0.08]} color="#333333" />
              </group>
            )),
          )}
        </>
      )}
    </group>
  );
}

function Palm({ x, z }: { x: number; z: number }) {
  return (
    <group position={[x, 0, z]}>
      <mesh position-y={1.35} castShadow>
        <cylinderGeometry args={[0.12, 0.2, 2.7, 8]} />
        <meshStandardMaterial color="#806044" roughness={0.95} />
      </mesh>
      {Array.from({ length: 8 }, (_, i) => {
        const angle = (i / 8) * Math.PI * 2;
        return (
          <group key={i} position={[0, 2.55, 0]} rotation-y={angle} rotation-z={-0.45}>
            <mesh position={[0, 0.52, 0]} rotation-z={0.28} castShadow>
              <coneGeometry args={[0.12, 1.2, 5]} />
              <meshStandardMaterial color="#39744a" roughness={0.9} />
            </mesh>
          </group>
        );
      })}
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
    position: vec(0, 17, 15),
    target: vec(0, 0, 0),
    look: vec(0, 0, 0),
  });

  useFrame(({ camera }, delta) => {
    reveal.current = Math.min(reveal.current + delta / 2.2, 1);
    buildingGroup.current?.scale.setY(Math.max(reveal.current, 0.01));

    const { position, target, look } = cameraState.current;
    if (selected && inside) {
      position.set(selected.x, Math.max(1.8, selected.h * 0.88), selected.z + selected.d / 2 - 0.2);
      target.set(selected.x, 0.55, selected.z - selected.d / 5);
    } else if (selected) {
      position.set(selected.x + 4.8, 5.2, selected.z + 7.5);
      target.set(selected.x, 1.1, selected.z);
    } else {
      const p = progress.current * (JALUR.length - 1);
      const index = Math.min(Math.floor(p), JALUR.length - 2);
      position.lerpVectors(JALUR[index]![0], JALUR[index + 1]![0], p - index);
      target.lerpVectors(JALUR[index]![1], JALUR[index + 1]![1], p - index);
    }
    const smooth = 1 - Math.exp(-3.5 * delta);
    camera.position.lerp(position, smooth);
    look.lerp(target, smooth);
    camera.lookAt(look);
  });

  return (
    <>
      <color attach="background" args={["#d9e2e4"]} />
      <fog attach="fog" args={["#d9e2e4", 22, 48]} />
      <hemisphereLight args={["#fffaf0", "#807c70", 1.65]} />
      <directionalLight
        position={[10, 16, 8]}
        intensity={2.0}
        castShadow
        shadow-mapSize-width={2048}
        shadow-mapSize-height={2048}
      />
      <ambientLight intensity={0.32} />

      {/* Pale stone plaza, closer to the marble surroundings of the Prophet's Mosque. */}
      <mesh rotation-x={-Math.PI / 2} receiveShadow>
        <planeGeometry args={[34, 30]} />
        <meshStandardMaterial color="#d9d4c8" roughness={0.92} />
      </mesh>
      {Array.from({ length: 35 }, (_, i) => (
        <mesh key={`tileX${i}`} position={[-17 + i, 0.012, 0]} rotation-x={-Math.PI / 2}>
          <planeGeometry args={[0.012, 30]} />
          <meshBasicMaterial color="#c5beaf" />
        </mesh>
      ))}
      {Array.from({ length: 31 }, (_, i) => (
        <mesh key={`tileZ${i}`} position={[0, 0.013, -15 + i]} rotation-x={-Math.PI / 2}>
          <planeGeometry args={[34, 0.012]} />
          <meshBasicMaterial color="#c5beaf" />
        </mesh>
      ))}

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
        {PALMS.map(([x, z]) => (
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
    const onScroll = () => {
      updateProgress();
      setSelected(null);
      setInside(false);
    };
    updateProgress();
    window.addEventListener("scroll", onScroll, { passive: true });
    return () => window.removeEventListener("scroll", onScroll);
  }, []);

  return (
    <div ref={wrapper} className="h-[400vh] bg-[#d9e2e4]">
      <div className="sticky top-0 h-screen">
        <Canvas shadows camera={{ position: [0, 17, 15], fov: 48 }} dpr={[1, 1.75]}>
          <Scene progress={progress} selected={selected} inside={inside} />
        </Canvas>
        <div className="absolute bottom-6 left-4 right-4 mx-auto max-w-2xl rounded-2xl border border-white/20 bg-[#173b32]/90 p-4 text-white shadow-xl backdrop-blur-md">
          <div className="mb-2 text-xs font-semibold uppercase tracking-[0.18em] text-[#e3c77d]">
            Tur 3D • Kompleks Masjid Nabawi
          </div>
          <div className="flex flex-wrap gap-2">
            {AREA.map((area) => (
              <button
                key={area.id}
                type="button"
                aria-pressed={selected?.id === area.id}
                onClick={() => {
                  setSelected(area);
                  setInside(false);
                }}
                className="rounded-full border border-[#d6bd79]/70 px-3 py-1.5 text-sm transition hover:bg-white/10 aria-pressed:bg-[#d6bd79] aria-pressed:text-[#173b32]"
              >
                {area.nama}
              </button>
            ))}
          </div>
          {selected && (
            <button
              type="button"
              onClick={() => setInside((value) => !value)}
              className="mt-3 rounded-full bg-[#f2ead8] px-4 py-1.5 text-sm font-semibold text-[#173b32] hover:bg-white"
            >
              {inside ? "Lihat eksterior" : "Lihat interior"}
            </button>
          )}
          <p className="mt-2 text-sm leading-relaxed text-white/85">
            {selected
              ? selected.ket
              : "Geser halaman untuk melihat kompleks dari beberapa sudut, atau pilih area untuk mendekat."}
          </p>
          <p className="mt-1 text-[11px] text-white/55">
            Visualisasi 3D konseptual, bukan model ukur resmi atau rekonstruksi presisi bangunan.
          </p>
        </div>
      </div>
    </div>
  );
}
