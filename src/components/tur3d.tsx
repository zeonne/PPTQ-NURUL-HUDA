import { useCallback, useEffect, useMemo, useRef, useState, type ReactNode } from "react";
import { Canvas, useFrame, useThree } from "@react-three/fiber";
import * as THREE from "three";
import { OrbitControls } from "three/examples/jsm/controls/OrbitControls.js";

import { MasjidDalam, MasjidLuar } from "@/components/masjid";
import JelajahMasjid from "@/components/jelajah";
import { Efek } from "@/components/efek";
import { AREA, type Area } from "@/lib/area";

const v = (x: number, y: number, z: number) => new THREE.Vector3(x, y, z);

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

const INTRO = 5.8;
const BAB = [
  {
    id: "",
    judul: "Selamat datang",
    ket: "Scroll untuk berkeliling pondok.",
    pos: v(0, 15, 14),
    aim: v(0, 0, -1),
    fov: 50,
    langit: "#bfe0ea",
    sinar: "#fff1d6",
    kuat: 1.6,
  },
  {
    id: "masjid",
    judul: "Masjid",
    ket: "Pusat ibadah dan halaqah.",
    pos: v(3, 4, 6),
    aim: v(0, 1.6, -4),
    fov: 46,
    langit: "#8ecbe8",
    sinar: "#ffffff",
    kuat: 1.9,
  },
  {
    id: "asrama",
    judul: "Asrama",
    ket: "Tempat tinggal santri.",
    pos: v(1, 5, 8),
    aim: v(-5, 0.8, 1),
    fov: 40,
    langit: "#f2c98a",
    sinar: "#ffc477",
    kuat: 1.7,
  },
  {
    id: "kelas",
    judul: "Ruang kelas",
    ket: "Belajar diniyah dan umum.",
    pos: v(-1, 5, 8),
    aim: v(5, 0.8, 1),
    fov: 40,
    langit: "#d97f5f",
    sinar: "#ff9459",
    kuat: 1.4,
  },
  {
    id: "",
    judul: "Sampai jumpa",
    ket: "Silakan datang langsung ke pondok.",
    pos: v(-9, 9, 15),
    aim: v(0, 0.5, -1),
    fov: 48,
    langit: "#142447",
    sinar: "#9db8ff",
    kuat: 0.8,
  },
];
const INFO = [
  [
    "Gambaran umum",
    "Mengenal lingkungan pondok.",
    "Mulai dari pandangan atas. Di sini terlihat posisi masjid, asrama, dan ruang kelas beserta halaman di sekitarnya.",
  ],
  [
    "Pusat ibadah",
    "Masjid, jantung kegiatan.",
    "Tempat salat berjamaah, halaqah Al-Qur'an, dan kajian. Dekati lalu tekan Masuk untuk melihat ruang salat, mihrab, dan mimbar.",
  ],
  [
    "Tempat tinggal",
    "Asrama santri.",
    "Tempat santri beristirahat, merapikan perlengkapan, dan belajar hidup mandiri bersama teman sekamar.",
  ],
  [
    "Kegiatan belajar",
    "Ruang kelas.",
    "Tempat pelajaran diniyah dan umum berlangsung, dilengkapi meja, kursi, dan papan tulis.",
  ],
  [
    "Penutup",
    "Sampai jumpa di pondok.",
    "Tur ini hanya ilustrasi. Untuk melihat suasana aslinya, silakan berkunjung atau hubungi pengurus.",
  ],
] as const;

const jalurPos = new THREE.CatmullRomCurve3(
  BAB.map((b) => b.pos),
  false,
  "centripetal",
);
const jalurAim = new THREE.CatmullRomCurve3(
  BAB.map((b) => b.aim),
  false,
  "centripetal",
);
const tahap = (t: number, a: number, b: number) => THREE.MathUtils.smoothstep(t, a, b);

// lipatan origami: berengsel di sisi belakang bangunan
function Lipat({
  a,
  urut,
  waktu,
  children,
}: {
  a: Area;
  urut: number;
  waktu: { current: number };
  children: ReactNode;
}) {
  const engsel = useRef<THREE.Group>(null);
  const z = a.z - a.d / 2;
  useFrame(() => {
    const g = engsel.current;
    if (!g) return;
    const k = tahap(waktu.current, 1.5 + urut * 0.35, 2.7 + urut * 0.35);
    g.visible = k > 0;
    g.rotation.x = (k - 1) * (Math.PI / 2);
  });
  return (
    <group position={[0, 0, z]}>
      <group ref={engsel}>
        <group position={[0, 0, -z]}>{children}</group>
      </group>
    </group>
  );
}

type Props = {
  progress: { current: number };
  waktu: { current: number };
  masuk: string | null;
  orbit: boolean;
  label: { current: Record<string, HTMLDivElement | null> };
};

function Adegan({ progress, waktu, masuk, orbit, label }: Props) {
  const { camera, gl, scene, size } = useThree();
  const kota = useRef<THREE.Group>(null);
  const kebun = useRef<THREE.Group>(null);
  const matahari = useRef<THREE.DirectionalLight>(null);
  const kontrol = useRef<OrbitControls | null>(null);
  const lihat = useRef(v(0, 0, 0));
  const tanah = useRef<{ m: THREE.MeshStandardMaterial; asli: THREE.Color }[] | null>(null);
  const warna = useRef({
    tanah: new THREE.Color("#c9b99a"),
    langit: new THREE.Color(),
    sinar: new THREE.Color(),
    pos: v(0, 0, 0),
    aim: v(0, 0, 0),
  });

  const garis = useMemo(() => {
    const titik: THREE.Vector3[] = [];
    AREA.forEach((a) => {
      const s = [
        v(-a.w / 2, 0, -a.d / 2),
        v(a.w / 2, 0, -a.d / 2),
        v(a.w / 2, 0, a.d / 2),
        v(-a.w / 2, 0, a.d / 2),
      ];
      s.forEach((p, i) => {
        for (let j = 0; j < 30; j++)
          for (const u of [j / 30, (j + 1) / 30])
            titik.push(
              p
                .clone()
                .lerp(s[(i + 1) % 4]!, u)
                .add(v(a.x, 0.08, a.z)),
            );
      });
    });
    return new THREE.BufferGeometry().setFromPoints(titik);
  }, []);

  useEffect(() => {
    if (!orbit) return;
    const c = new OrbitControls(camera, gl.domElement);
    c.target.copy(lihat.current);
    c.minDistance = 5;
    c.maxDistance = 30;
    c.maxPolarAngle = Math.PI / 2.15;
    kontrol.current = c;
    return () => {
      c.dispose();
      kontrol.current = null;
    };
  }, [orbit, camera, gl]);

  useFrame((_, dt) => {
    waktu.current = Math.min(waktu.current + Math.min(dt, 0.05), INTRO);
    const t = waktu.current;
    const w = warna.current;
    garis.setDrawRange(0, Math.floor(tahap(t, 0, 1.5) * garis.attributes["position"]!.count));

    // tanah liat dulu, lalu berubah ke warna asli
    if (!tanah.current && kota.current) {
      const daftar: { m: THREE.MeshStandardMaterial; asli: THREE.Color }[] = [];
      kota.current.traverse((o) => {
        const m = (o as THREE.Mesh).material as THREE.MeshStandardMaterial | undefined;
        if (m?.color) daftar.push({ m, asli: m.color.clone() });
      });
      tanah.current = daftar;
    }
    if (t < INTRO)
      tanah.current?.forEach(({ m, asli }) => m.color.copy(w.tanah).lerp(asli, tahap(t, 3.2, 4.6)));
    else tanah.current?.forEach(({ m, asli }) => m.color.copy(asli));

    kebun.current?.children.forEach((pohon, i) =>
      pohon.scale.setScalar(Math.max(tahap(t, 4.3 + i * 0.12, 5.1 + i * 0.12), 0.001)),
    );

    // suasana waktu mengikuti scroll
    const p = progress.current * (BAB.length - 1);
    const i = Math.min(Math.floor(p), BAB.length - 2);
    const a = BAB[i]!;
    const b = BAB[i + 1]!;
    const u = p - i;
    w.langit.set(a.langit).lerp(new THREE.Color(b.langit), u);
    w.sinar.set(a.sinar).lerp(new THREE.Color(b.sinar), u);
    scene.background = w.langit;
    if (matahari.current) {
      matahari.current.color.copy(w.sinar);
      matahari.current.intensity = THREE.MathUtils.lerp(a.kuat, b.kuat, u);
    }

    AREA.forEach((r) => {
      const el = label.current[r.id];
      if (!el) return;
      const titik = v(r.x, r.id === "masjid" ? 3.8 : r.h + 1.4, r.z);
      const jarak = camera.position.distanceTo(titik);
      const fokus = kontrol.current
        ? jarak < 12
        : jarak < 14 && Math.hypot(lihat.current.x - r.x, lihat.current.z - r.z) < 2;
      titik.project(camera);
      const tampak = t >= INTRO && !masuk && fokus && titik.z < 1;
      el.style.transform = `translate(${((titik.x + 1) / 2) * size.width}px, ${((1 - titik.y) / 2) * size.height}px)`;
      el.dataset["tampak"] = String(tampak);
    });

    if (kontrol.current) {
      kontrol.current.update();
      return;
    }

    let fov = THREE.MathUtils.lerp(a.fov, b.fov, u);
    const ruang = AREA.find((x) => x.id === masuk);
    if (t < INTRO - 1.5) {
      w.pos.set(0, 19, 3);
      w.aim.set(0, 0, -0.5);
    } else if (ruang) {
      w.pos.set(ruang.x, ruang.h * 0.62, ruang.z + ruang.d / 2 - 0.1);
      w.aim.set(ruang.x, 0.65, ruang.z - ruang.d / 2);
      fov = 68;
    } else {
      jalurPos.getPoint(progress.current, w.pos);
      jalurAim.getPoint(progress.current, w.aim);
    }
    const k = 1 - Math.exp(-(t < INTRO ? 2.5 : 6.8) * dt);
    camera.position.lerp(w.pos, k);
    lihat.current.lerp(w.aim, k);
    camera.lookAt(lihat.current);
    const cam = camera as THREE.PerspectiveCamera;
    const target = fov + (size.width < size.height ? 18 : 0);
    if (Math.abs(cam.fov - target) > 0.05) {
      cam.fov += (target - cam.fov) * k;
      cam.updateProjectionMatrix();
    }
  });

  return (
    <>
      <hemisphereLight args={["#fff4dd", "#123d2c", 1]} />
      <directionalLight
        ref={matahari}
        position={[7, 10, 6]}
        castShadow
        shadow-mapSize={[2048, 2048]}
        shadow-camera-left={-14}
        shadow-camera-right={14}
        shadow-camera-top={14}
        shadow-camera-bottom={-14}
        shadow-bias={-0.0004}
        shadow-normalBias={0.02}
      />
      <Efek masuk={masuk} waktu={waktu} />
      <mesh rotation-x={-Math.PI / 2}>
        <planeGeometry args={[60, 60]} />
        <meshStandardMaterial color="#5c8a62" />
      </mesh>
      <lineSegments geometry={garis}>
        <lineBasicMaterial color="#1b1b1b" />
      </lineSegments>
      <group ref={kota}>
        {AREA.map((a, urut) => {
          const dalam = masuk === a.id;
          const isi =
            a.id === "masjid" ? (
              dalam ? (
                <MasjidDalam a={a} />
              ) : (
                <MasjidLuar a={a} />
              )
            ) : dalam ? (
              <Interior a={a} />
            ) : (
              <Bangunan a={a} />
            );
          return (
            <Lipat key={a.id} a={a} urut={urut} waktu={waktu}>
              {isi}
            </Lipat>
          );
        })}
      </group>
      <group ref={kebun}>
        {POHON.map(([x, z]) => (
          <group key={`${x},${z}`} position={[x, 0, z]}>
            <mesh position-y={0.35}>
              <cylinderGeometry args={[0.1, 0.14, 0.7, 8]} />
              <meshStandardMaterial color="#5a3b28" />
            </mesh>
            <mesh position-y={1.05} userData={{ tembus: true }}>
              <icosahedronGeometry args={[0.55, 1]} />
              <meshStandardMaterial color="#3f8a45" flatShading />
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
  const waktu = useRef(window.matchMedia("(prefers-reduced-motion: reduce)").matches ? INTRO : 0);
  const [bab, setBab] = useState(0);
  const [masuk, setMasuk] = useState<string | null>(null);
  const [orbit, setOrbit] = useState(false);
  const [intro, setIntro] = useState(true);
  const label = useRef<Record<string, HTMLDivElement | null>>({});

  useEffect(() => {
    const cek = window.setInterval(() => setIntro(waktu.current < INTRO), 200);
    const hitung = () => {
      if (!wadah.current) return;
      const r = wadah.current.getBoundingClientRect();
      progress.current = Math.min(Math.max(-r.top / (r.height - window.innerHeight), 0), 1);
      setBab(Math.round(progress.current * (BAB.length - 1)));
    };
    const saatScroll = () => {
      hitung();
      setMasuk(null);
    };
    hitung();
    window.addEventListener("scroll", saatScroll, { passive: true });
    return () => {
      window.clearInterval(cek);
      window.removeEventListener("scroll", saatScroll);
    };
  }, []);

  const keluar = useCallback(() => setMasuk(null), []);

  const keBab = (i: number) => {
    const el = wadah.current;
    if (!el) return;
    const atas = el.getBoundingClientRect().top + window.scrollY;
    window.scrollTo({
      top: atas + (i / (BAB.length - 1)) * (el.offsetHeight - window.innerHeight),
      behavior: "smooth",
    });
  };
  const tombol = "rounded-full bg-white px-4 py-1.5 text-sm font-medium text-[#043927]";

  return (
    <div ref={wadah} className="relative bg-[#043927]">
      <div className="sticky top-0 h-screen">
        <Canvas
          frameloop={masuk === "masjid" ? "never" : "always"}
          shadows
          camera={{ position: [0, 19, 3], fov: 50 }}
          dpr={[1, 1.75]}
        >
          <Adegan progress={progress} waktu={waktu} masuk={masuk} orbit={orbit} label={label} />
        </Canvas>
        {masuk === "masjid" && <JelajahMasjid onKeluar={keluar} />}
        <div className="pointer-events-none absolute inset-0 overflow-hidden">
          {AREA.map((a) => (
            <div
              key={a.id}
              ref={(el) => {
                label.current[a.id] = el;
              }}
              data-tampak="false"
              className="group absolute left-0 top-0"
            >
              <button
                type="button"
                onClick={() => setMasuk(a.id)}
                className="invisible absolute bottom-0 left-0 -translate-x-1/2 translate-y-3 scale-75 whitespace-nowrap rounded-full border-2 border-[#c9a227] bg-[#043927] px-5 py-2 text-sm font-semibold text-white opacity-0 shadow-xl transition-all duration-500 ease-out group-data-[tampak=true]:pointer-events-auto group-data-[tampak=true]:visible group-data-[tampak=true]:translate-y-0 group-data-[tampak=true]:scale-100 group-data-[tampak=true]:opacity-100"
              >
                Masuk {a.nama} →
              </button>
            </div>
          ))}
        </div>
        <div className="absolute right-4 top-24 flex flex-col items-end gap-2">
          <button
            type="button"
            className={tombol}
            onClick={() => {
              if (intro) waktu.current = INTRO;
              else {
                setMasuk(null);
                setOrbit(false);
                waktu.current = 0;
              }
              setIntro(!intro);
            }}
          >
            {intro ? "Lewati" : "Putar ulang"}
          </button>
          <button
            type="button"
            className={tombol}
            aria-pressed={orbit}
            onClick={() => {
              waktu.current = INTRO;
              setMasuk(null);
              setOrbit(!orbit);
            }}
          >
            {orbit ? "Kembali ke tur" : "Putar bebas"}
          </button>
        </div>
        {!orbit && (
          <nav aria-label="Bab tur" className="absolute right-4 top-1/2 flex flex-col gap-3">
            {BAB.map((b, i) => (
              <button
                key={b.judul}
                type="button"
                aria-label={b.judul}
                aria-current={bab === i}
                onClick={() => keBab(i)}
                className="h-3 w-3 rounded-full border border-white bg-white/20 aria-[current=true]:bg-[#c9a227]"
              />
            ))}
          </nav>
        )}
      </div>
      <div className={`pointer-events-none relative -mt-[100vh] ${orbit ? "invisible" : ""}`}>
        {BAB.map((b, i) => (
          <section
            key={b.judul}
            className={`flex h-screen items-end px-4 pb-24 ${i % 2 ? "justify-end pr-12" : "justify-start"}`}
          >
            <div
              className={`pointer-events-auto max-w-md rounded-3xl border border-white/20 bg-[#35544a]/90 p-6 text-white shadow-2xl backdrop-blur-md transition-opacity duration-700 ${intro ? "opacity-0" : "opacity-100"}`}
            >
              <p className="flex items-center gap-3 text-xs font-bold uppercase tracking-[0.2em] text-[#e6c778]">
                0{i + 1} <span className="h-px w-8 bg-current" /> {INFO[i]![0]}
              </p>
              <h2 className="mt-3 text-2xl font-bold leading-tight text-white">{INFO[i]![1]}</h2>
              <p className="mt-3 text-sm leading-relaxed text-white/80">{INFO[i]![2]}</p>
              {masuk === b.id && b.id ? (
                <button type="button" className={`mt-4 ${tombol}`} onClick={() => setMasuk(null)}>
                  Keluar
                </button>
              ) : (
                i < BAB.length - 1 && (
                  <p className="mt-4 text-[11px] font-semibold uppercase tracking-[0.2em] text-white/50">
                    Scroll untuk lanjut ↓
                  </p>
                )
              )}
            </div>
          </section>
        ))}
      </div>
    </div>
  );
}
