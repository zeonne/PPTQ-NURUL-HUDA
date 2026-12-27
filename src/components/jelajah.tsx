import { useEffect, useRef, useState, type ReactNode } from "react";
import { createPortal } from "react-dom";
import { Canvas, useFrame, useThree, type ThreeEvent } from "@react-three/fiber";
import * as THREE from "three";

// Teks masih CONTOH. Ganti dengan data asli pondok.
const BENDA = {
  mushaf: {
    judul: "Program Tahfizh",
    isi: "Contoh: jelaskan target hafalan, metode setoran, dan jadwal murajaah di sini.",
  },
  jadwal: {
    judul: "Jadwal Harian",
    isi: "Contoh: isi urutan kegiatan santri dari Subuh sampai malam di sini.",
  },
  mimbar: { judul: "Kajian", isi: "Contoh: isi jadwal kajian dan nama pengajar di sini." },
  psb: {
    judul: "Pendaftaran Santri",
    isi: "Contoh: isi syarat, waktu, dan kontak pendaftaran di sini.",
  },
  mihrab: {
    judul: "Profil Pondok",
    isi: "PPTQ Nurul Huda, pesantren tahfizh Al-Qur'an di Magetan. Lengkapi profil singkatnya di sini.",
  },
};
type Id = keyof typeof BENDA;
type V = [number, number, number];

function B({ p, u, c, nyala = 0 }: { p: V; u: V; c: string; nyala?: number }) {
  return (
    <mesh position={p} castShadow receiveShadow>
      <boxGeometry args={u} />
      <meshStandardMaterial color={c} emissive={c} emissiveIntensity={nyala} roughness={0.75} />
    </mesh>
  );
}

function Titik({
  id,
  p,
  pilih,
  children,
}: {
  id: Id;
  p: V;
  pilih: (id: Id) => void;
  children: ReactNode;
}) {
  const tanda = useRef<THREE.Mesh>(null);
  useFrame(({ clock }) => {
    if (!tanda.current) return;
    tanda.current.rotation.y = clock.elapsedTime * 1.5;
    tanda.current.position.y = p[1] + Math.sin(clock.elapsedTime * 2) * 0.08;
  });
  const klik = (e: ThreeEvent<MouseEvent>) => {
    e.stopPropagation();
    if (e.delta < 6) pilih(id);
  };
  return (
    <group onClick={klik}>
      {children}
      <mesh ref={tanda} position={p}>
        <octahedronGeometry args={[0.16]} />
        <meshStandardMaterial color="#ffd56b" emissive="#ffb300" emissiveIntensity={0.8} />
      </mesh>
    </group>
  );
}

function Kipas({ p }: { p: V }) {
  const putar = useRef<THREE.Group>(null);
  useFrame((_, dt) => {
    if (putar.current) putar.current.rotation.y += dt * 5;
  });
  return (
    <group position={p}>
      <B p={[0, 0.45, 0]} u={[0.05, 0.9, 0.05]} c="#444444" />
      <group ref={putar}>
        <B p={[0, 0, 0]} u={[1.5, 0.03, 0.16]} c="#6b4530" />
        <B p={[0, 0, 0]} u={[0.16, 0.03, 1.5]} c="#6b4530" />
      </group>
    </group>
  );
}

type Gerak = { yaw: number; pitch: number; tuju: THREE.Vector3; tombol: Set<string> };

function Ruang({ gerak, pilih }: { gerak: { current: Gerak }; pilih: (id: Id) => void }) {
  const camera = useThree((s) => s.camera);
  useFrame((_, dt) => {
    const g = gerak.current;
    const tekan = (a: string, b: string) => (g.tombol.has(a) || g.tombol.has(b) ? 1 : 0);
    const maju = tekan("w", "arrowup") - tekan("s", "arrowdown");
    const samping = tekan("d", "arrowright") - tekan("a", "arrowleft");
    const langkah = Math.min(dt, 0.05) * 2.8;
    if (maju || samping) {
      g.tuju.x += (-Math.sin(g.yaw) * maju + Math.cos(g.yaw) * samping) * langkah;
      g.tuju.z += (-Math.cos(g.yaw) * maju - Math.sin(g.yaw) * samping) * langkah;
    }
    g.tuju.x = THREE.MathUtils.clamp(g.tuju.x, -4.3, 4.3);
    g.tuju.z = THREE.MathUtils.clamp(g.tuju.z, -4.6, 5.5);
    camera.position.lerp(g.tuju, 1 - Math.exp(-5 * dt));
    camera.rotation.set(g.pitch, g.yaw, 0, "YXZ");
  });

  const jalan = (e: ThreeEvent<MouseEvent>) => {
    if (e.delta < 6) gerak.current.tuju.set(e.point.x, 1.6, e.point.z);
  };

  return (
    <>
      <color attach="background" args={["#1a140d"]} />
      <hemisphereLight args={["#fffaf0", "#b09070", 2]} />
      <directionalLight position={[8, 6, 2]} intensity={1.4} color="#ffe2b0" />
      <mesh rotation-x={-Math.PI / 2} onClick={jalan} receiveShadow>
        <planeGeometry args={[10, 12]} />
        <meshStandardMaterial color="#a53a3a" roughness={1} />
      </mesh>
      {[-4, -2.6, -1.2, 0.2, 1.6, 3, 4.4].map((z) => (
        <B key={z} p={[0, 0.005, z]} u={[9.6, 0.01, 0.1]} c="#d9b45a" />
      ))}
      {/* motif karpet */}
      {[-3.3, -1.9, -0.5, 0.9, 2.3, 3.7].flatMap((z) =>
        Array.from({ length: 9 }, (_, i) => (
          <mesh
            key={`${z}${i}`}
            position={[-4 + i, 0.012, z]}
            rotation={[-Math.PI / 2, 0, Math.PI / 4]}
          >
            <ringGeometry args={[0.14, 0.2, 4]} />
            <meshStandardMaterial color="#d9b45a" />
          </mesh>
        )),
      )}
      {/* jam dinding */}
      <group position={[-2.4, 3.4, -5.86]}>
        <mesh>
          <circleGeometry args={[0.45, 32]} />
          <meshStandardMaterial color="#ffffff" />
        </mesh>
        <mesh>
          <torusGeometry args={[0.46, 0.05, 10, 32]} />
          <meshStandardMaterial color="#6b4530" />
        </mesh>
        <B p={[0, 0.13, 0.03]} u={[0.04, 0.3, 0.02]} c="#222222" />
        <B p={[0.09, 0, 0.03]} u={[0.22, 0.05, 0.02]} c="#222222" />
      </group>
      <B p={[0, 2.5, -6]} u={[10, 5, 0.2]} c="#e9dfc6" />
      <B p={[0, 2.5, 6]} u={[10, 5, 0.2]} c="#e9dfc6" />
      <B p={[0, 1.5, 5.88]} u={[1.8, 3, 0.05]} c="#5a3b28" />
      <B p={[0, 5, 0]} u={[10, 0.2, 12]} c="#d8cbac" />
      {[-5, 5].map((x) => (
        <group key={x}>
          <B p={[x, 2.5, 0]} u={[0.2, 5, 12]} c="#e9dfc6" />
          <B p={[x * 0.978, 0.5, 0]} u={[0.04, 1, 12]} c="#2f6b52" />
          {[-3.6, -0.6, 2.4].map((z) => (
            <group key={z}>
              <B p={[x * 0.976, 2.6, z]} u={[0.05, 2, 1.2]} c="#cfe8ff" nyala={0.7} />
              <B p={[x * 0.968, 2.6, z]} u={[0.04, 2, 0.07]} c="#5a3b28" />
              <B p={[x * 0.968, 2.6, z]} u={[0.04, 0.07, 1.2]} c="#5a3b28" />
            </group>
          ))}
        </group>
      ))}
      {[-2.6, 2.6].flatMap((x) =>
        [-2.2, 2].map((z) => (
          <group key={`${x}${z}`} position={[x, 0, z]}>
            <mesh position-y={2.5} castShadow>
              <cylinderGeometry args={[0.2, 0.24, 5, 20]} />
              <meshStandardMaterial color="#f4efe0" />
            </mesh>
            <B p={[0, 0.15, 0]} u={[0.65, 0.3, 0.65]} c="#c9a227" />
            <B p={[0, 4.75, 0]} u={[0.7, 0.3, 0.7]} c="#c9a227" />
          </group>
        )),
      )}
      {[-1.8, 2].map((z) => (
        <group key={z} position={[0, 3.9, z]}>
          <mesh rotation-x={Math.PI / 2}>
            <torusGeometry args={[0.6, 0.04, 10, 40]} />
            <meshStandardMaterial color="#c9a227" emissive="#ffcc55" emissiveIntensity={0.6} />
          </mesh>
          <pointLight intensity={6} distance={7} color="#ffd590" />
        </group>
      ))}
      <Kipas p={[-2.6, 3.9, 0]} />
      <Kipas p={[2.6, 3.9, 0]} />

      <Titik id="mihrab" p={[0, 3.6, -5.5]} pilih={pilih}>
        <B p={[0, 1.15, -5.85]} u={[1.8, 2.3, 0.1]} c="#1f4a3a" />
        <mesh position={[0, 2.3, -5.8]}>
          <circleGeometry args={[0.9, 32, 0, Math.PI]} />
          <meshStandardMaterial color="#1f4a3a" />
        </mesh>
        <mesh position={[0, 2.3, -5.76]}>
          <torusGeometry args={[0.95, 0.08, 10, 32, Math.PI]} />
          <meshStandardMaterial color="#c9a227" metalness={0.4} roughness={0.4} />
        </mesh>
      </Titik>

      <Titik id="mimbar" p={[2.2, 2.9, -5]} pilih={pilih}>
        {[0, 1, 2, 3].map((i) => (
          <B
            key={i}
            p={[2.2, 0.15 + i * 0.15, -4.3 - i * 0.35]}
            u={[1, 0.3 + i * 0.3, 0.35]}
            c="#6b4530"
          />
        ))}
        <B p={[2.2, 1.9, -5.6]} u={[1, 1.3, 0.12]} c="#8a5a36" />
        {/* ukiran mimbar */}
        {[1.55, 1.9, 2.25].map((y) => (
          <mesh key={y} position={[2.2, y, -5.53]}>
            <torusGeometry args={[0.13, 0.025, 8, 8]} />
            <meshStandardMaterial color="#e0b84a" />
          </mesh>
        ))}
      </Titik>

      <Titik id="mushaf" p={[-4.4, 2, -4.4]} pilih={pilih}>
        <B p={[-4.65, 0.75, -4.4]} u={[0.4, 1.5, 1.6]} c="#6b4530" />
        {[0.5, 0.95, 1.4].flatMap((y) =>
          Array.from({ length: 10 }, (_, i) => (
            <B
              key={`${y}${i}`}
              p={[-4.42, y, -5.05 + i * 0.145]}
              u={[0.08, 0.3, 0.11]}
              c={i % 3 ? "#1f6b4a" : "#8c2f2f"}
            />
          )),
        )}
      </Titik>

      <Titik id="jadwal" p={[4.6, 2.9, 0.9]} pilih={pilih}>
        <B p={[4.86, 1.8, 0.9]} u={[0.06, 1.3, 1.5]} c="#6b4530" />
        <B p={[4.82, 1.8, 0.9]} u={[0.04, 1.1, 1.3]} c="#f8f4e8" />
        {[2.15, 1.95, 1.75, 1.55, 1.35].map((y) => (
          <B key={y} p={[4.79, y, 0.9]} u={[0.02, 0.05, 1]} c="#555555" />
        ))}
      </Titik>

      <Titik id="psb" p={[-3.2, 1.5, 3.6]} pilih={pilih}>
        <B p={[-3.2, 0.62, 3.6]} u={[1.3, 0.08, 0.7]} c="#a9774a" />
        {[-0.55, 0.55].map((x) => (
          <B key={x} p={[-3.2 + x, 0.3, 3.6]} u={[0.08, 0.6, 0.6]} c="#6b4530" />
        ))}
        <B p={[-3.3, 0.68, 3.6]} u={[0.3, 0.03, 0.42]} c="#ffffff" />
      </Titik>
    </>
  );
}

export default function JelajahMasjid({ onKeluar }: { onKeluar: () => void }) {
  const [buka, setBuka] = useState<Id | null>(null);
  const gerak = useRef<Gerak>({
    yaw: 0,
    pitch: 0,
    tuju: new THREE.Vector3(0, 1.6, 4.8),
    tombol: new Set(),
  });
  const geser = useRef<{ x: number; y: number } | null>(null);

  useEffect(() => {
    const lama = document.body.style.overflow;
    document.body.style.overflow = "hidden";
    const turun = (e: KeyboardEvent) => {
      if (e.key === "Escape") onKeluar();
      if (e.key.startsWith("Arrow")) e.preventDefault();
      gerak.current.tombol.add(e.key.toLowerCase());
    };
    const naik = (e: KeyboardEvent) => gerak.current.tombol.delete(e.key.toLowerCase());
    window.addEventListener("keydown", turun);
    window.addEventListener("keyup", naik);
    return () => {
      document.body.style.overflow = lama;
      window.removeEventListener("keydown", turun);
      window.removeEventListener("keyup", naik);
    };
  }, [onKeluar]);

  return createPortal(
    <div
      className="fixed inset-0 z-[100] touch-none select-none bg-[#1a140d]"
      onPointerDown={(e) => {
        geser.current = { x: e.clientX, y: e.clientY };
      }}
      onPointerUp={() => (geser.current = null)}
      onPointerLeave={() => (geser.current = null)}
      onPointerMove={(e) => {
        if (!geser.current) return;
        const g = gerak.current;
        g.yaw += (e.clientX - geser.current.x) * 0.004;
        g.pitch = THREE.MathUtils.clamp(g.pitch + (e.clientY - geser.current.y) * 0.003, -0.7, 0.7);
        geser.current = { x: e.clientX, y: e.clientY };
      }}
    >
      <Canvas shadows camera={{ position: [0, 1.6, 5.5], fov: 70 }} dpr={[1, 1.75]}>
        <Ruang gerak={gerak} pilih={setBuka} />
      </Canvas>
      <button
        type="button"
        onClick={onKeluar}
        className="absolute left-4 top-4 rounded-full bg-white px-4 py-2 text-sm font-semibold text-[#043927]"
      >
        ← Keluar masjid
      </button>
      {buka ? (
        <div className="absolute inset-x-4 bottom-4 mx-auto max-w-md rounded-3xl border border-white/20 bg-[#35544a]/95 p-5 text-white shadow-2xl">
          <h2 className="text-xl font-bold text-white">{BENDA[buka].judul}</h2>
          <p className="mt-2 text-sm leading-relaxed text-white/85">{BENDA[buka].isi}</p>
          <button
            type="button"
            onClick={() => setBuka(null)}
            className="mt-3 rounded-full bg-white px-4 py-1.5 text-sm font-medium text-[#043927]"
          >
            Tutup
          </button>
        </div>
      ) : (
        <p className="pointer-events-none absolute inset-x-4 bottom-4 mx-auto max-w-sm rounded-full bg-black/55 px-4 py-2 text-center text-xs text-white">
          Geser untuk melihat · ketuk lantai untuk berjalan · ketuk benda bertanda emas
        </p>
      )}
    </div>,
    document.body,
  );
}
