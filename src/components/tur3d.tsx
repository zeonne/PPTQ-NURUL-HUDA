import { useEffect, useRef, useState } from "react";
import { Canvas, useFrame } from "@react-three/fiber";
import * as THREE from "three";

import { MasjidDalam, MasjidLuar } from "@/components/masjid";
import { AREA, type Area } from "@/lib/area";

const v = (x: number, y: number, z: number) => new THREE.Vector3(x, y, z);

// [posisi kamera, titik pandang]
const JALUR = [
  [v(0, 16, 8), v(0, 0, 0)],
  [v(0, 4, 13), v(0, 1, -2)],
  [v(1, 4, 7), v(-5, 1, 0)],
  [v(-1, 4, 7), v(5, 1, 0)],
  [v(0, 3, 4), v(0, 1, -4)],
] as const;

const POHON = [
  [-7, 5],
  [7, 5],
  [-7, -4],
  [7, -4],
  [-2.5, 4],
  [2.5, 4],
] as const;

function Bangunan({ a }: { a: Area }) {
  const depan = a.d / 2 + 0.01;
  return (
    <group position={[a.x, 0, a.z]}>
      <mesh position-y={a.h / 2}>
        <boxGeometry args={[a.w, a.h, a.d]} />
        <meshStandardMaterial color={a.warna} />
      </mesh>
      <mesh position={[0, 0.45, depan]}>
        <planeGeometry args={[0.55, 0.9]} />
        <meshStandardMaterial color="#5a3b28" />
      </mesh>
      {[-0.3, 0.3].map((f) => (
        <mesh key={f} position={[f * a.w, a.h * 0.6, depan]}>
          <planeGeometry args={[0.4, 0.5]} />
          <meshStandardMaterial color="#1f4a5c" />
        </mesh>
      ))}
      {a.id === "masjid" ? (
        <>
          <mesh position-y={a.h}>
            <sphereGeometry args={[1.1, 32, 16, 0, Math.PI * 2, 0, Math.PI / 2]} />
            <meshStandardMaterial color="#1f8a5b" />
          </mesh>
          <mesh position-y={a.h + 1.3}>
            <coneGeometry args={[0.08, 0.5, 12]} />
            <meshStandardMaterial color="#c9a227" />
          </mesh>
          <mesh position={[a.w / 2 + 0.35, 1.8, 0]}>
            <cylinderGeometry args={[0.2, 0.25, 3.6, 16]} />
            <meshStandardMaterial color="#e8e2d4" />
          </mesh>
          <mesh position={[a.w / 2 + 0.35, 3.95, 0]}>
            <coneGeometry args={[0.32, 0.7, 16]} />
            <meshStandardMaterial color="#1f8a5b" />
          </mesh>
        </>
      ) : (
        // limas: diputar 45 derajat, lalu diregangkan sesuai ukuran bangunan
        <group position-y={a.h + 0.4} scale={[(a.w + 0.3) / 1.414, 1, (a.d + 0.3) / 1.414]}>
          <mesh rotation-y={Math.PI / 4}>
            <coneGeometry args={[1, 0.8, 4]} />
            <meshStandardMaterial color="#a4472f" flatShading />
          </mesh>
        </group>
      )}
    </group>
  );
}

type Vek = [number, number, number];

function Kotak({ p, u, c }: { p: Vek; u: Vek; c: string }) {
  return (
    <mesh position={p}>
      <boxGeometry args={u} />
      <meshStandardMaterial color={c} />
    </mesh>
  );
}

// ruang dalam: tanpa atap dan dinding depan
function Interior({ a }: { a: Area }) {
  const { w, d, h } = a;
  const baris = [-0.32, -0.08, 0.16].map((f) => f * d);
  return (
    <group position={[a.x, 0, a.z]}>
      <Kotak p={[0, 0.05, 0]} u={[w, 0.06, d]} c="#b98756" />
      <Kotak p={[0, h / 2, -d / 2]} u={[w, h, 0.08]} c={a.warna} />
      <Kotak p={[-w / 2, h / 2, 0]} u={[0.08, h, d]} c={a.warna} />
      <Kotak p={[w / 2, h / 2, 0]} u={[0.08, h, d]} c={a.warna} />

      {a.id === "masjid" && (
        <>
          {[-0.9, -0.3, 0.3, 0.9].map((z) => (
            <Kotak key={z} p={[0, 0.09, z]} u={[w - 0.3, 0.02, 0.42]} c="#1f6b4a" />
          ))}
          <Kotak p={[0, 0.65, -d / 2 + 0.07]} u={[0.9, 1.3, 0.04]} c="#5a3b28" />
          <mesh position={[0, 1.3, -d / 2 + 0.09]}>
            <circleGeometry args={[0.45, 24, 0, Math.PI]} />
            <meshStandardMaterial color="#5a3b28" />
          </mesh>
          <Kotak p={[1.1, 0.25, -d / 2 + 0.35]} u={[0.45, 0.4, 0.4]} c="#c9a227" />
        </>
      )}

      {a.id === "asrama" &&
        baris.map((z) =>
          [-1, 1].map((sisi) => (
            <group key={`${z}${sisi}`} position={[sisi * (w / 2 - 0.4), 0, z]}>
              <Kotak p={[0, 0.22, 0]} u={[0.6, 0.2, 0.95]} c="#2f6b8a" />
              <Kotak p={[0, 0.37, -0.32]} u={[0.45, 0.1, 0.22]} c="#ffffff" />
            </group>
          )),
        )}
      {a.id === "asrama" && <Kotak p={[0, 0.55, -d / 2 + 0.25]} u={[1.2, 1, 0.35]} c="#6b4530" />}

      {a.id === "kelas" && (
        <>
          <Kotak p={[0, 0.95, -d / 2 + 0.07]} u={[1.6, 0.7, 0.04]} c="#f6f6f0" />
          {baris.map((z) =>
            [-0.55, 0.55].map((x) => (
              <group key={`${z}${x}`} position={[x, 0, z + 0.3]}>
                <Kotak p={[0, 0.42, 0]} u={[0.7, 0.06, 0.4]} c="#d9a86c" />
                <Kotak p={[0, 0.21, 0]} u={[0.08, 0.4, 0.08]} c="#333333" />
                <Kotak p={[0, 0.25, 0.4]} u={[0.35, 0.06, 0.3]} c="#c9542f" />
              </group>
            )),
          )}
        </>
      )}
    </group>
  );
}

function Adegan({
  progress,
  pilih,
  dalam,
}: {
  progress: { current: number };
  pilih: Area | null;
  dalam: boolean;
}) {
  const bangunan = useRef<THREE.Group>(null);
  const naik = useRef(window.matchMedia("(prefers-reduced-motion: reduce)").matches ? 1 : 0);
  const s = useRef({ pos: v(0, 0, 0), aim: v(0, 0, 0), lihat: v(0, 0, 0) });

  useFrame(({ camera }, dt) => {
    naik.current = Math.min(naik.current + dt / 2.5, 1);
    bangunan.current?.scale.setY(Math.max(naik.current, 0.01));

    const { pos, aim, lihat } = s.current;
    if (pilih && dalam) {
      // tetap di dalam dinding
      pos.set(pilih.x, pilih.h * 0.95, pilih.z + pilih.d / 2 - 0.15);
      aim.set(pilih.x, 0.2, pilih.z - pilih.d / 6);
    } else if (pilih) {
      pos.set(pilih.x + 3, 5, pilih.z + 7);
      aim.set(pilih.x, 0.8, pilih.z);
    } else {
      const p = progress.current * (JALUR.length - 1);
      const i = Math.min(Math.floor(p), JALUR.length - 2);
      pos.lerpVectors(JALUR[i]![0], JALUR[i + 1]![0], p - i);
      aim.lerpVectors(JALUR[i]![1], JALUR[i + 1]![1], p - i);
    }
    const k = 1 - Math.exp(-4 * dt);
    camera.position.lerp(pos, k);
    lihat.lerp(aim, k);
    camera.lookAt(lihat);
  });

  return (
    <>
      <hemisphereLight args={["#fff4dd", "#123d2c", 1.4]} />
      <directionalLight position={[6, 8, 4]} intensity={1.4} />
      <mesh rotation-x={-Math.PI / 2}>
        <planeGeometry args={[18, 16]} />
        <meshStandardMaterial color="#3f6b4f" />
      </mesh>
      {AREA.map((a) => (
        <mesh key={a.id} position={[a.x, 0.02, a.z]} rotation-x={-Math.PI / 2}>
          <planeGeometry args={[a.w + 0.4, a.d + 0.4]} />
          <meshBasicMaterial color="#f6f0e2" />
        </mesh>
      ))}
      <group ref={bangunan}>
        {AREA.map((a) => {
          const masuk = dalam && pilih?.id === a.id;
          if (a.id === "masjid") {
            return masuk ? <MasjidDalam key={a.id} a={a} /> : <MasjidLuar key={a.id} a={a} />;
          }
          return masuk ? <Interior key={a.id} a={a} /> : <Bangunan key={a.id} a={a} />;
        })}
        {POHON.map(([x, z]) => (
          <group key={`${x},${z}`} position={[x, 0, z]}>
            <mesh position-y={0.35}>
              <cylinderGeometry args={[0.1, 0.14, 0.7, 8]} />
              <meshStandardMaterial color="#5a3b28" />
            </mesh>
            <mesh position-y={1.05}>
              <icosahedronGeometry args={[0.55, 1]} />
              <meshStandardMaterial color="#5fa35a" flatShading />
            </mesh>
          </group>
        ))}
      </group>
    </>
  );
}

export default function Tur3D() {
  const wadah = useRef<HTMLDivElement>(null);
  const progress = useRef(0);
  const [pilih, setPilih] = useState<Area | null>(null);
  const [dalam, setDalam] = useState(false);

  useEffect(() => {
    const hitung = () => {
      if (!wadah.current) return;
      const r = wadah.current.getBoundingClientRect();
      const t = -r.top / (r.height - window.innerHeight);
      progress.current = Math.min(Math.max(t, 0), 1);
    };
    const saatScroll = () => {
      hitung();
      setPilih(null);
      setDalam(false);
    };
    hitung();
    window.addEventListener("scroll", saatScroll, { passive: true });
    return () => window.removeEventListener("scroll", saatScroll);
  }, []);

  return (
    <div ref={wadah} className="h-[400vh] bg-[#043927]">
      <div className="sticky top-0 h-screen">
        <Canvas camera={{ position: [0, 18, 10], fov: 55 }} dpr={[1, 2]}>
          <Adegan progress={progress} pilih={pilih} dalam={dalam} />
        </Canvas>
        <div className="absolute bottom-24 left-4 right-4 max-w-md rounded-2xl bg-[#043927]/90 p-4 text-white">
          <div className="flex flex-wrap gap-2">
            {AREA.map((a) => (
              <button
                key={a.id}
                type="button"
                aria-pressed={pilih?.id === a.id}
                onClick={() => {
                  setPilih(a);
                  setDalam(false);
                }}
                className="rounded-full border border-[#c9a227] px-4 py-1.5 text-sm aria-pressed:bg-[#c9a227] aria-pressed:text-[#043927]"
              >
                {a.nama}
              </button>
            ))}
          </div>
          {pilih && (
            <button
              type="button"
              onClick={() => setDalam(!dalam)}
              className="mt-2 rounded-full bg-white px-4 py-1.5 text-sm font-medium text-[#043927]"
            >
              {dalam ? "Keluar" : "Masuk"}
            </button>
          )}
          <p className="mt-2 text-sm">
            {pilih ? pilih.ket : "Scroll untuk berkeliling, atau pilih area."}
          </p>
        </div>
      </div>
    </div>
  );
}
