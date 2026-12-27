// Masjid bergaya Masjid Nabawi: kubah hijau, menara, lengkungan, payung, pilar, lampu gantung.
import type { Area } from "@/lib/area";

type V = [number, number, number];
const KREM = "#e8dcc0",
  EMAS = "#c9a227",
  HIJAU = "#2e7d4f";

function B({ p, u, c }: { p: V; u: V; c: string }) {
  return (
    <mesh position={p}>
      <boxGeometry args={u} />
      <meshStandardMaterial color={c} />
    </mesh>
  );
}

function S({
  p,
  a,
  b,
  t,
  c,
  n = 20,
}: {
  p: V;
  a: number;
  b: number;
  t: number;
  c: string;
  n?: number;
}) {
  return (
    <mesh position={p}>
      <cylinderGeometry args={[a, b, t, n]} />
      <meshStandardMaterial color={c} />
    </mesh>
  );
}

function Kubah({ p, r, c }: { p: V; r: number; c: string }) {
  return (
    <group position={p}>
      <S p={[0, r * 0.2, 0]} a={r * 1.02} b={r * 1.02} t={r * 0.4} c={KREM} n={8} />
      <mesh position-y={r * 0.4} scale-y={1.15}>
        <sphereGeometry args={[r, 32, 16, 0, Math.PI * 2, 0, Math.PI / 2]} />
        <meshStandardMaterial color={c} metalness={0.3} roughness={0.45} />
      </mesh>
      <S p={[0, r * 1.75, 0]} a={0} b={r * 0.07} t={r * 0.5} c={EMAS} />
    </group>
  );
}

// lengkungan: bidang pintu + setengah lingkaran + bingkai emas
function Lengkung({ p, l, t, c }: { p: V; l: number; t: number; c: string }) {
  return (
    <group position={p}>
      <mesh position-y={t / 2}>
        <planeGeometry args={[l, t]} />
        <meshStandardMaterial color={c} />
      </mesh>
      <mesh position-y={t}>
        <circleGeometry args={[l / 2, 20, 0, Math.PI]} />
        <meshStandardMaterial color={c} />
      </mesh>
      <mesh position={[0, t, 0.01]}>
        <torusGeometry args={[l / 2, 0.035, 8, 20, Math.PI]} />
        <meshStandardMaterial color={EMAS} />
      </mesh>
    </group>
  );
}

function Menara({ x, z }: { x: number; z: number }) {
  return (
    <group position={[x, 0, z]}>
      <B p={[0, 0.8, 0]} u={[0.45, 1.6, 0.45]} c={KREM} />
      <S p={[0, 2.4, 0]} a={0.18} b={0.2} t={1.6} c={KREM} n={8} />
      <S p={[0, 3.75, 0]} a={0.13} b={0.15} t={1.1} c={KREM} />
      {[1.65, 3.2, 4.3].map((y) => (
        <S key={y} p={[0, y, 0]} a={0.32} b={0.22} t={0.14} c={EMAS} n={8} />
      ))}
      <Kubah p={[0, 4.35, 0]} r={0.16} c={HIJAU} />
    </group>
  );
}

function Payung({ x, z }: { x: number; z: number }) {
  return (
    <group position={[x, 0, z]}>
      <S p={[0, 0.7, 0]} a={0.05} b={0.08} t={1.4} c={KREM} />
      <mesh position-y={1.55} rotation-y={Math.PI / 4} userData={{ tembus: true }}>
        <cylinderGeometry args={[0.85, 0.08, 0.35, 4, 1, true]} />
        <meshStandardMaterial color="#f4efe0" side={2} flatShading />
      </mesh>
    </group>
  );
}

export function MasjidLuar({ a }: { a: Area }) {
  const { w, d, h } = a;
  const depan = d / 2 + 0.01;
  return (
    <group position={[a.x, 0, a.z]}>
      <B p={[0, h / 2, 0]} u={[w, h, d]} c={KREM} />
      <B p={[0, h + 0.06, 0]} u={[w + 0.15, 0.12, d + 0.15]} c={EMAS} />
      {[-1.5, -0.75, 0, 0.75, 1.5].map((x) => (
        <Lengkung key={x} p={[x, 0, depan]} l={0.55} t={x === 0 ? 1.45 : 1.15} c="#5a3b28" />
      ))}
      <Kubah p={[0.8, h, -0.4]} r={0.75} c={HIJAU} />
      <Kubah p={[-1, h, -0.6]} r={0.45} c="#b9c0c4" />
      {[-1, 1].flatMap((i) =>
        [-1, 1].map((j) => <Menara key={`${i}${j}`} x={i * (w / 2 + 0.3)} z={j * (d / 2)} />),
      )}
      {/* pelataran marmer dan payung */}
      <B p={[0, 0.04, d / 2 + 1.9]} u={[7, 0.03, 3.6]} c="#eeeae0" />
      {[-2.6, 2.6].flatMap((x) =>
        [1, 2.7].map((z) => <Payung key={`${x}${z}`} x={x} z={d / 2 + z} />),
      )}
    </group>
  );
}

export function MasjidDalam({ a }: { a: Area }) {
  const { w, d, h } = a;
  return (
    <group position={[a.x, 0, a.z]}>
      <B p={[0, 0.05, 0]} u={[w, 0.06, d]} c="#eeeae0" />
      {[-0.9, -0.3, 0.3, 0.9].map((z) => (
        <B key={z} p={[0, 0.09, z]} u={[w - 0.2, 0.02, 0.45]} c="#8c2f2f" />
      ))}
      <B p={[0, h / 2, -d / 2]} u={[w, h, 0.08]} c={KREM} />
      <B p={[-w / 2, h / 2, 0]} u={[0.08, h, d]} c={KREM} />
      <B p={[w / 2, h / 2, 0]} u={[0.08, h, d]} c={KREM} />
      {/* mihrab dan mimbar */}
      <Lengkung p={[0, 0.08, -d / 2 + 0.06]} l={0.8} t={1.1} c="#1f4a3a" />
      {[0, 1, 2, 3].map((i) => (
        <B
          key={i}
          p={[1.05, 0.12 + i * 0.09, -0.75 - i * 0.18]}
          u={[0.45, 0.18 + i * 0.18, 0.18]}
          c="#6b4530"
        />
      ))}
      <Kubah p={[1.05, 1.1, -1.3]} r={0.16} c={HIJAU} />
      {/* pilar dengan lengkungan belang */}
      {[-1.3, 1.3].map((x) =>
        [-0.8, 0.4].map((z) => (
          <group key={`${x}${z}`} position={[x, 0, z]}>
            <S p={[0, 0.8, 0]} a={0.09} b={0.11} t={1.6} c="#f4efe0" />
            <S p={[0, 1.6, 0]} a={0.17} b={0.1} t={0.14} c={EMAS} n={8} />
          </group>
        )),
      )}
      {[-0.8, 0.4].map((z) =>
        Array.from({ length: 13 }, (_, i) => {
          const t = (i / 12) * Math.PI;
          return (
            <mesh
              key={`${z}${i}`}
              position={[-Math.cos(t) * 1.3, 1.65 + Math.sin(t) * 0.6, z]}
              rotation-z={Math.PI / 2 - t}
            >
              <boxGeometry args={[0.34, 0.16, 0.14]} />
              <meshStandardMaterial color={i % 2 ? "#333333" : "#f4efe0"} />
            </mesh>
          );
        }),
      )}
      {[-0.8, 0.4].map((z) => (
        <group key={z} position={[0, 2.05, z]}>
          <S p={[0, 0.45, 0]} a={0.01} b={0.01} t={0.5} c={EMAS} />
          <mesh rotation-x={Math.PI / 2}>
            <torusGeometry args={[0.15, 0.015, 8, 24]} />
            <meshStandardMaterial color={EMAS} emissive="#ffcc55" emissiveIntensity={0.5} />
          </mesh>
          <pointLight intensity={1.5} distance={3} color="#ffdf99" />
        </group>
      ))}
    </group>
  );
}
