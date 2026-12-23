import { useEffect, useRef, useState } from "react";
import { Canvas, useFrame } from "@react-three/fiber";
import * as THREE from "three";
import { AREA, type Area } from "../data/area";

const v = (x: number, y: number, z: number) => new THREE.Vector3(x, y, z);
// [posisi kamera, titik pandang]
const JALUR = [
  [v(0, 16, 6), v(0, 0, 0)],
  [v(0, 3, 11), v(0, 1, -2)],
  [v(-1, 3, 4), v(-5, 1, 0)],
  [v(1, 3, 4), v(5, 1, 0)],
  [v(0, 3, 3), v(0, 1, -4)],
];

function Adegan({ progress, pilih }: { progress: { current: number }; pilih: Area | null }) {
  const bangunan = useRef<THREE.Group>(null);
  const naik = useRef(matchMedia("(prefers-reduced-motion: reduce)").matches ? 1 : 0);
  const s = useRef({ pos: v(0, 0, 0), aim: v(0, 0, 0), lihat: v(0, 0, 0) });

  useFrame(({ camera }, dt) => {
    naik.current = Math.min(naik.current + dt / 2.5, 1);
    bangunan.current!.scale.y = Math.max(naik.current, 0.01);
    const { pos, aim, lihat } = s.current;
    if (pilih) {
      pos.set(pilih.x + 3, 5, pilih.z + 6);
      aim.set(pilih.x, 0.8, pilih.z);
    } else {
      const p = progress.current * (JALUR.length - 1);
      const i = Math.min(Math.floor(p), JALUR.length - 2);
      pos.lerpVectors(JALUR[i][0], JALUR[i + 1][0], p - i);
      aim.lerpVectors(JALUR[i][1], JALUR[i + 1][1], p - i);
    }
    const k = 1 - Math.exp(-4 * dt);
    camera.position.lerp(pos, k);
    lihat.lerp(aim, k);
    camera.lookAt(lihat);
  });

  return (
    <>
      <hemisphereLight args={["#fff4dd", "#123d2c", 1.2]} />
      <directionalLight position={[6, 8, 4]} intensity={1.2} />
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
        {AREA.map((a) => (
          <mesh key={a.id} position={[a.x, a.h / 2, a.z]}>
            <boxGeometry args={[a.w, a.h, a.d]} />
            <meshStandardMaterial color={a.warna} />
          </mesh>
        ))}
      </group>
    </>
  );
}

export default function Tur3D() {
  const wadah = useRef<HTMLDivElement>(null);
  const progress = useRef(0);
  const [pilih, setPilih] = useState<Area | null>(null);

  useEffect(() => {
    const hitung = () => {
      const r = wadah.current!.getBoundingClientRect();
      progress.current = Math.min(Math.max(-r.top / (r.height - innerHeight), 0), 1);
    };
    const saatScroll = () => {
      hitung();
      setPilih(null);
    };
    hitung();
    addEventListener("scroll", saatScroll, { passive: true });
    return () => removeEventListener("scroll", saatScroll);
  }, []);

  return (
    <div ref={wadah} style={{ height: "400vh", background: "#043927" }}>
      <div style={{ position: "sticky", top: 0, height: "100vh" }}>
        <Canvas camera={{ position: [0, 18, 6], fov: 55 }}>
          <Adegan progress={progress} pilih={pilih} />
        </Canvas>
        <div
          style={{
            position: "absolute",
            left: 16,
            right: 16,
            bottom: 90,
            color: "#fff",
            background: "#043927dd",
            padding: 14,
            borderRadius: 12,
            maxWidth: 420,
          }}
        >
          <div style={{ display: "flex", gap: 8, flexWrap: "wrap" }}>
            {AREA.map((a) => (
              <button
                key={a.id}
                onClick={() => setPilih(a)}
                aria-pressed={pilih?.id === a.id}
                style={{ border: "1px solid #c9a227", borderRadius: 8, padding: "6px 12px" }}
              >
                {a.nama}
              </button>
            ))}
          </div>
          <p>{pilih ? pilih.ket : "Scroll untuk berkeliling, atau pilih area."}</p>
        </div>
      </div>
    </div>
  );
}
