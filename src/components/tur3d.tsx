"use client";

import { useCallback, useEffect, useMemo, useRef, useState } from "react";
import type { WheelEvent as ReactWheelEvent } from "react";
import { Canvas, useFrame, useThree } from "@react-three/fiber";
import * as THREE from "three";
import { OrbitControls } from "three/examples/jsm/controls/OrbitControls.js";

import { MasjidDalam, MasjidLuar } from "@/components/masjid";
import { AREA, type Area } from "@/lib/area";

type V3 = [number, number, number];
type CameraKeyframe = { pos: THREE.Vector3; target: THREE.Vector3; fov: number };
type IntroClock = { current: number };
type MaterialRecord = {
  material: THREE.MeshStandardMaterial;
  baseColor: THREE.Color;
  baseRoughness: number;
  baseMetalness: number;
  projection: number;
};

const INTRO_DURATION = 7.2;
const PLAN_END = 1.25;
const FOLD_END = 3.15;
const MATERIAL_END = 4.35;
const HERO_REVEAL = 6.25;
const CLAY = new THREE.Color("#c4b9a6");

const clamp01 = (value: number) => THREE.MathUtils.clamp(value, 0, 1);
const smooth01 = (value: number) => {
  const t = clamp01(value);
  return t * t * (3 - 2 * t);
};
const vec = (x: number, y: number, z: number) => new THREE.Vector3(x, y, z);

function getMasjidArea(): Area {
  return AREA.find((area) => area.id === "masjid") ?? AREA[0]!;
}

function createCameraKeyframes(): CameraKeyframe[] {
  const a = getMasjidArea();
  const { x, z, w, d, h } = a;
  const roofY = Math.max(h, 3.2);
  const greenRadius = Math.min(w, d) * 0.105;
  const canopySize = Math.min(2.35, Math.max(1.45, Math.min(w, d) * 0.16));
  const canopyGap = canopySize * 1.18;
  const courtyardDepth = canopyGap * 3.7;
  const courtyardCenterZ = z + d / 2 + courtyardDepth / 2 - 0.28;
  const domeX = x - w * 0.24;
  const domeZ = z - d * 0.2;
  const domeTop = roofY + 0.64 + greenRadius * 1.68;

  return [
    // 01 — wide establishing shot; this is also the exact intro handoff camera.
    {
      pos: vec(x + w * 0.62, roofY * 2.8 + 12, z + d * 1.6 + 12),
      target: vec(x, 2.1, z + 1),
      fov: 44,
    },
    // 02 — facade and repeated pointed arches.
    {
      pos: vec(x + w * 0.15, roofY * 0.78 + 4.5, z + d / 2 + 10),
      target: vec(x, roofY * 0.53, z + d * 0.28),
      fov: 34,
    },
    // 03 — close view of the Green Dome and roof detailing.
    {
      pos: vec(domeX + greenRadius * 2.6, domeTop + greenRadius * 2.0, domeZ + greenRadius * 3.6),
      target: vec(domeX, domeTop - greenRadius * 0.55, domeZ),
      fov: 29,
    },
    // 04 — the parasol courtyard, framed from a slightly elevated oblique angle.
    {
      pos: vec(x + w * 0.52, 5.8, courtyardCenterZ + courtyardDepth * 0.47),
      target: vec(x, 2.4, courtyardCenterZ),
      fov: 38,
    },
    // 05 — open-front cutaway interior; exact sightline through the entrance side.
    {
      pos: vec(x + 0.15, Math.max(2.8, roofY * 0.78), z + d * 0.82),
      target: vec(x, 1.18, z - d * 0.2),
      fov: 39,
    },
    // 06 — elevated panorama for the closing chapter.
    {
      pos: vec(x + w * 1.25, roofY * 2.55 + 13, z + d * 1.72 + 13),
      target: vec(x, 2.0, z + courtyardDepth * 0.28),
      fov: 47,
    },
  ];
}

const CHAPTERS = [
  {
    number: "01",
    eyebrow: "ARCHITECTURAL OVERVIEW",
    title: "Kemegahan yang terbaca dari kejauhan.",
    body: "Mulai dari panorama kompleks. Perhatikan hubungan bangunan utama, halaman marmer, dan garis langit menara.",
    align: "items-end justify-center sm:justify-start",
  },
  {
    number: "02",
    eyebrow: "THE ARCADE",
    title: "Ritme lengkung, marmer, dan detail fasad.",
    body: "Kamera mendekat ke deretan bukaan, pilar, kisi-kisi, lis batu, dan pintu utama yang membentuk karakter fasad.",
    align: "items-center justify-end",
  },
  {
    number: "03",
    eyebrow: "THE GREEN DOME",
    title: "Siluet kubah sebagai titik perhatian.",
    body: "Satu komposisi khusus untuk melihat kubah hijau, detail rusuk, puncak, dan susunan kubah di atap.",
    align: "items-center justify-start",
  },
  {
    number: "04",
    eyebrow: "THE COURTYARD",
    title: "Halaman marmer di bawah payung raksasa.",
    body: "Nikmati pola lantai, susunan payung, lampu halaman, serta skala ruang terbuka yang menghubungkan seluruh kompleks.",
    align: "items-end justify-end",
  },
  {
    number: "05",
    eyebrow: "THE PRAYER HALL",
    title: "Masuk ke ruang salat.",
    body: "Potongan interior memperlihatkan barisan karpet, pilar marmer, lampu gantung, mihrab, dan minbar.",
    align: "items-center justify-end",
  },
  {
    number: "06",
    eyebrow: "A LIVING HERITAGE",
    title: "Satu kompleks, banyak lapisan cerita.",
    body: "Kembali ke panorama luas dan lihat bagaimana bangunan, halaman, serta lanskap menyatu menjadi satu pengalaman ruang.",
    align: "items-start justify-center sm:justify-end",
  },
] as const;

const MOOD_PRESETS = [
  {
    label: "Siang",
    sky: "#cbdde5",
    fog: "#cbdde5",
    hemi: "#fff6e6",
    ground: "#726d61",
    sun: "#fff0cc",
    intensity: 2.2,
    rain: 0,
    position: [18, 28, 12] as V3,
  },
  {
    label: "Golden",
    sky: "#eac19c",
    fog: "#eac19c",
    hemi: "#ffe5c9",
    ground: "#655548",
    sun: "#ffc07a",
    intensity: 1.9,
    rain: 0,
    position: [12, 20, 16] as V3,
  },
  {
    label: "Senja",
    sky: "#d9a987",
    fog: "#d9a987",
    hemi: "#ffe0bd",
    ground: "#59463e",
    sun: "#ffb276",
    intensity: 1.75,
    rain: 0,
    position: [-18, 15, 7] as V3,
  },
  {
    label: "Malam",
    sky: "#182b3b",
    fog: "#243747",
    hemi: "#a6bbd2",
    ground: "#27303a",
    sun: "#a6bbd2",
    intensity: 0.58,
    rain: 0,
    position: [-12, 18, -20] as V3,
  },
  {
    label: "Hujan",
    sky: "#516c7a",
    fog: "#647d88",
    hemi: "#9db5c0",
    ground: "#273d45",
    sun: "#9eb8c2",
    intensity: 0.72,
    rain: 1,
    position: [4, 17, -12] as V3,
  },
  {
    label: "Fajar",
    sky: "#b8cad0",
    fog: "#b8cad0",
    hemi: "#fff0dc",
    ground: "#60665d",
    sun: "#f5c99a",
    intensity: 1.45,
    rain: 0,
    position: [14, 9, -18] as V3,
  },
] as const;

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
    return new THREE.TubeGeometry(new THREE.CatmullRomCurve3(points), 10, 0.018, 5, false);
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

function StoneGround({ width, depth }: { width: number; depth: number }) {
  const halfW = width / 2;
  const halfD = depth / 2;
  const stepX = Math.ceil(width / 1.1);
  const stepZ = Math.ceil(depth / 1.1);
  return (
    <group>
      <mesh rotation-x={-Math.PI / 2} receiveShadow>
        <planeGeometry args={[width, depth]} />
        <meshStandardMaterial color="#d9d6ce" roughness={0.34} metalness={0.04} />
      </mesh>
      <mesh position-y={0.018} rotation-x={-Math.PI / 2} receiveShadow>
        <planeGeometry args={[width, depth]} />
        <shadowMaterial color="#393b35" opacity={0.2} />
      </mesh>
      {Array.from({ length: stepX + 1 }, (_, i) => (
        <mesh
          key={`tilex${i}`}
          position={[-halfW + (i / stepX) * width, 0.012, 0]}
          rotation-x={-Math.PI / 2}
        >
          <planeGeometry args={[0.012, depth]} />
          <meshBasicMaterial color="#c4c0b7" />
        </mesh>
      ))}
      {Array.from({ length: stepZ + 1 }, (_, i) => (
        <mesh
          key={`tilez${i}`}
          position={[0, 0.013, -halfD + (i / stepZ) * depth]}
          rotation-x={-Math.PI / 2}
        >
          <planeGeometry args={[width, 0.012]} />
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
      {buildings.map(([x, , z, w, h, d], i) => (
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

function DraftingRelief({
  centerX,
  centerZ,
  scale,
}: {
  centerX: number;
  centerZ: number;
  scale: number;
}) {
  return (
    <group position={[centerX, 0.09, centerZ]} scale={scale}>
      {/* Brass ruler */}
      <group position={[-6.5, 0, 0.8]} rotation-y={-0.28}>
        <mesh castShadow>
          <boxGeometry args={[5.2, 0.08, 0.28]} />
          <meshStandardMaterial color="#b99a5c" metalness={0.62} roughness={0.3} />
        </mesh>
        {Array.from({ length: 17 }, (_, i) => (
          <mesh key={i} position={[-2.45 + i * 0.306, 0.052, 0]}>
            <boxGeometry args={[0.018, 0.025, i % 4 === 0 ? 0.19 : 0.1]} />
            <meshStandardMaterial color="#453a29" metalness={0.15} roughness={0.5} />
          </mesh>
        ))}
      </group>
      {/* Drafting pencil */}
      <group position={[6.0, 0.05, -0.4]} rotation-y={0.38} rotation-z={Math.PI / 2.15}>
        <mesh castShadow>
          <cylinderGeometry args={[0.065, 0.065, 3.4, 8]} />
          <meshStandardMaterial color="#b24e38" roughness={0.5} />
        </mesh>
        <mesh position-y={1.76}>
          <coneGeometry args={[0.065, 0.25, 8]} />
          <meshStandardMaterial color="#d9c8aa" roughness={0.9} />
        </mesh>
        <mesh position-y={-1.75}>
          <cylinderGeometry args={[0.068, 0.068, 0.18, 8]} />
          <meshStandardMaterial color="#b6a27c" metalness={0.45} roughness={0.4} />
        </mesh>
      </group>
      {/* Compass ring */}
      <mesh position={[6.3, 0.06, 4.0]} rotation-x={-Math.PI / 2}>
        <torusGeometry args={[0.72, 0.035, 8, 40]} />
        <meshStandardMaterial color="#b99a5c" metalness={0.68} roughness={0.28} />
      </mesh>
      <mesh position={[6.3, 0.1, 4.0]} rotation-x={-Math.PI / 2}>
        <coneGeometry args={[0.12, 0.55, 4]} />
        <meshStandardMaterial color="#4d5f55" metalness={0.2} roughness={0.4} />
      </mesh>
    </group>
  );
}

function PlanSegment({
  x1,
  z1,
  x2,
  z2,
  register,
  thickness = 0.026,
}: {
  x1: number;
  z1: number;
  x2: number;
  z2: number;
  register: (material: THREE.MeshBasicMaterial | null) => void;
  thickness?: number;
}) {
  const dx = x2 - x1;
  const dz = z2 - z1;
  const length = Math.max(0.001, Math.hypot(dx, dz));
  return (
    <mesh position={[(x1 + x2) / 2, 0.028, (z1 + z2) / 2]} rotation-y={Math.atan2(dx, dz)}>
      <boxGeometry args={[thickness, 0.012, length]} />
      <meshBasicMaterial ref={register} color="#597566" transparent opacity={1} />
    </mesh>
  );
}

function WorldBlueprint({ introClock }: { introClock: IntroClock }) {
  const root = useRef<THREE.Group>(null);
  const materials = useRef<THREE.MeshBasicMaterial[]>([]);
  const register = useCallback((material: THREE.MeshBasicMaterial | null) => {
    if (material && !materials.current.includes(material)) materials.current.push(material);
  }, []);
  const masjid = getMasjidArea();
  const canopy = Math.min(2.35, Math.max(1.45, Math.min(masjid.w, masjid.d) * 0.16));
  const gap = canopy * 1.18;
  const courtWidth = Math.max(masjid.w + 5.2, 9.5);
  const courtDepth = gap * 3.7;
  const courtNear = masjid.z + masjid.d / 2 + 0.5;
  const columns = Math.min(9, Math.max(3, Math.floor(courtWidth / (gap * 1.2))));

  useFrame(() => {
    const t = introClock.current;
    if (t < 1.97) {
      const fade = 1 - smooth01((t - 1.15) / 0.82);
      if (root.current) root.current.visible = fade > 0.005;
      for (const material of materials.current) material.opacity = fade;
    } else if (root.current) {
      root.current.visible = false;
    }
  });

  return (
    <group ref={root}>
      {AREA.map((a) => {
        const left = a.x - a.w / 2;
        const right = a.x + a.w / 2;
        const near = a.z - a.d / 2;
        const far = a.z + a.d / 2;
        return (
          <group key={`plan-${a.id}`}>
            <PlanSegment
              x1={left}
              z1={near}
              x2={right}
              z2={near}
              register={register}
              thickness={0.045}
            />
            <PlanSegment
              x1={right}
              z1={near}
              x2={right}
              z2={far}
              register={register}
              thickness={0.045}
            />
            <PlanSegment
              x1={right}
              z1={far}
              x2={left}
              z2={far}
              register={register}
              thickness={0.045}
            />
            <PlanSegment
              x1={left}
              z1={far}
              x2={left}
              z2={near}
              register={register}
              thickness={0.045}
            />
            {a.id === "masjid" && (
              <>
                {Array.from({ length: 7 }, (_, i) => {
                  const x = left + ((i + 1) / 8) * a.w;
                  return (
                    <PlanSegment
                      key={`hall-x-${i}`}
                      x1={x}
                      z1={near + 0.2}
                      x2={x}
                      z2={far - 0.2}
                      register={register}
                      thickness={0.018}
                    />
                  );
                })}
                {Array.from({ length: 5 }, (_, i) => {
                  const z = near + ((i + 1) / 6) * a.d;
                  return (
                    <PlanSegment
                      key={`hall-z-${i}`}
                      x1={left + 0.2}
                      z1={z}
                      x2={right - 0.2}
                      z2={z}
                      register={register}
                      thickness={0.018}
                    />
                  );
                })}
              </>
            )}
          </group>
        );
      })}
      {/* Courtyard footprint and canopy positions share the same formula as MasjidLuar. */}
      <PlanSegment
        x1={masjid.x - courtWidth / 2}
        z1={courtNear}
        x2={masjid.x + courtWidth / 2}
        z2={courtNear}
        register={register}
        thickness={0.045}
      />
      <PlanSegment
        x1={masjid.x + courtWidth / 2}
        z1={courtNear}
        x2={masjid.x + courtWidth / 2}
        z2={courtNear + courtDepth}
        register={register}
        thickness={0.045}
      />
      <PlanSegment
        x1={masjid.x + courtWidth / 2}
        z1={courtNear + courtDepth}
        x2={masjid.x - courtWidth / 2}
        z2={courtNear + courtDepth}
        register={register}
        thickness={0.045}
      />
      <PlanSegment
        x1={masjid.x - courtWidth / 2}
        z1={courtNear + courtDepth}
        x2={masjid.x - courtWidth / 2}
        z2={courtNear}
        register={register}
        thickness={0.045}
      />
      {Array.from({ length: 3 }, (_, row) =>
        Array.from({ length: columns }, (_, col) => {
          const x = masjid.x + (col - (columns - 1) / 2) * gap;
          const z = courtNear + row * gap;
          return (
            <mesh
              key={`plan-canopy-${row}-${col}`}
              position={[x, 0.03, z]}
              rotation-x={-Math.PI / 2}
            >
              <ringGeometry args={[canopy * 0.36, canopy * 0.42, 28]} />
              <meshBasicMaterial ref={register} color="#9c8358" transparent opacity={1} />
            </mesh>
          );
        }),
      )}
    </group>
  );
}

function OrigamiShell({ area, introClock }: { area: Area; introClock: IntroClock }) {
  const root = useRef<THREE.Group>(null);
  const front = useRef<THREE.Group>(null);
  const back = useRef<THREE.Group>(null);
  const left = useRef<THREE.Group>(null);
  const right = useRef<THREE.Group>(null);
  const panelMaterials = useRef<THREE.MeshStandardMaterial[]>([]);

  useFrame(() => {
    const t = introClock.current;
    const fold = smooth01((t - PLAN_END) / (FOLD_END - PLAN_END));
    const fade = 1 - smooth01((t - 2.72) / 0.58);
    const visible = t >= PLAN_END && t <= 3.32 && fade > 0.01;
    if (root.current) root.current.visible = visible;
    if (front.current) front.current.rotation.x = (-Math.PI / 2) * (1 - fold);
    if (back.current) back.current.rotation.x = (Math.PI / 2) * (1 - fold);
    if (left.current) left.current.rotation.z = (-Math.PI / 2) * (1 - fold);
    if (right.current) right.current.rotation.z = (Math.PI / 2) * (1 - fold);
    for (const material of panelMaterials.current) material.opacity = fade;
  });

  const { w, d, h, x, z } = area;
  const wallHeight = Math.max(h, 3.2);
  const addMaterial = (material: THREE.MeshStandardMaterial | null) => {
    if (material && !panelMaterials.current.includes(material))
      panelMaterials.current.push(material);
  };

  return (
    <group ref={root} position={[x, 0.035, z]}>
      <mesh rotation-x={-Math.PI / 2} receiveShadow>
        <planeGeometry args={[w, d]} />
        <meshStandardMaterial color="#d8cdb8" roughness={0.95} />
      </mesh>
      <group ref={front} position={[0, 0, d / 2]}>
        <mesh position={[0, wallHeight / 2, -d / 2]} castShadow receiveShadow>
          <boxGeometry args={[w, wallHeight, 0.14]} />
          <meshStandardMaterial
            ref={addMaterial}
            color="#c4b9a6"
            roughness={0.94}
            transparent
            opacity={1}
          />
        </mesh>
      </group>
      <group ref={back} position={[0, 0, -d / 2]}>
        <mesh position={[0, wallHeight / 2, d / 2]} castShadow receiveShadow>
          <boxGeometry args={[w, wallHeight, 0.14]} />
          <meshStandardMaterial
            ref={addMaterial}
            color="#c4b9a6"
            roughness={0.94}
            transparent
            opacity={1}
          />
        </mesh>
      </group>
      <group ref={left} position={[-w / 2, 0, 0]}>
        <mesh position={[w / 2, wallHeight / 2, 0]} castShadow receiveShadow>
          <boxGeometry args={[0.14, wallHeight, d]} />
          <meshStandardMaterial
            ref={addMaterial}
            color="#c4b9a6"
            roughness={0.94}
            transparent
            opacity={1}
          />
        </mesh>
      </group>
      <group ref={right} position={[w / 2, 0, 0]}>
        <mesh position={[-w / 2, wallHeight / 2, 0]} castShadow receiveShadow>
          <boxGeometry args={[0.14, wallHeight, d]} />
          <meshStandardMaterial
            ref={addMaterial}
            color="#c4b9a6"
            roughness={0.94}
            transparent
            opacity={1}
          />
        </mesh>
      </group>
    </group>
  );
}

function RainField({
  intensity,
  centerX,
  centerZ,
}: {
  intensity: { current: number };
  centerX: number;
  centerZ: number;
}) {
  const pointsRef = useRef<THREE.Points>(null);
  const positions = useMemo(() => {
    const count = 560;
    const data = new Float32Array(count * 3);
    for (let i = 0; i < count; i++) {
      const seedA = ((i * 73 + 19) % 997) / 997;
      const seedB = ((i * 151 + 43) % 991) / 991;
      const seedC = ((i * 227 + 71) % 983) / 983;
      data[i * 3] = (seedA - 0.5) * 52;
      data[i * 3 + 1] = 2 + seedB * 24;
      data[i * 3 + 2] = (seedC - 0.5) * 54;
    }
    return data;
  }, []);

  useFrame((_, delta) => {
    const points = pointsRef.current;
    if (!points) return;
    const amount = intensity.current;
    points.visible = amount > 0.01;
    const material = points.material as THREE.PointsMaterial;
    material.opacity = amount * 0.34;
    if (amount <= 0.01) return;
    const attribute = points.geometry.attributes.position as THREE.BufferAttribute;
    const array = attribute.array as Float32Array;
    for (let i = 0; i < array.length; i += 3) {
      array[i + 1] -= delta * (13 + amount * 10);
      array[i] -= delta * 0.6;
      if (array[i + 1] < 0) array[i + 1] = 25;
    }
    attribute.needsUpdate = true;
  });

  return (
    <points ref={pointsRef} position={[centerX, 0, centerZ]}>
      <bufferGeometry>
        <bufferAttribute attach="attributes-position" args={[positions, 3]} />
      </bufferGeometry>
      <pointsMaterial color="#dce8ec" size={0.055} transparent opacity={0} depthWrite={false} />
    </points>
  );
}

function Scene({
  scrollProgress,
  selected,
  inside,
  introClock,
  freeOrbit,
  moodOverride,
}: {
  scrollProgress: { current: number };
  selected: Area | null;
  inside: boolean;
  introClock: IntroClock;
  freeOrbit: boolean;
  moodOverride: number | null;
}) {
  const buildingGroup = useRef<THREE.Group>(null);
  const floraGroup = useRef<THREE.Group>(null);
  const reliefGroup = useRef<THREE.Group>(null);
  const materialsRef = useRef<MaterialRecord[]>([]);
  const materialPassFinished = useRef(false);
  const orbitRef = useRef<OrbitControls | null>(null);
  const { camera, gl } = useThree();
  const keyframes = useMemo(createCameraKeyframes, []);
  const positionCurve = useMemo(
    () =>
      new THREE.CatmullRomCurve3(
        keyframes.map((key) => key.pos),
        false,
        "centripetal",
        0.5,
      ),
    [keyframes],
  );
  const targetCurve = useMemo(
    () =>
      new THREE.CatmullRomCurve3(
        keyframes.map((key) => key.target),
        false,
        "centripetal",
        0.5,
      ),
    [keyframes],
  );
  const area = getMasjidArea();
  const cityCenterX = area.x;
  const cityCenterZ = area.z;
  const groundWidth = Math.max(64, area.w * 3.4 + 24);
  const groundDepth = Math.max(70, area.d * 3.6 + 40);
  const palmPositions = useMemo(() => {
    const { x, z, w, d } = area;
    return [
      [x - w * 0.72, z + d * 0.65],
      [x + w * 0.72, z + d * 0.65],
      [x - w * 0.72, z - d * 0.65],
      [x + w * 0.72, z - d * 0.65],
      [x - w * 0.95, z + d * 1.35],
      [x + w * 0.95, z + d * 1.35],
    ] as const;
  }, [area]);
  const bounds = useMemo(() => {
    const values = AREA.map((a) => ({
      minX: a.x - a.w / 2,
      maxX: a.x + a.w / 2,
      minZ: a.z - a.d / 2,
      maxZ: a.z + a.d / 2,
    }));
    const minProjection = Math.min(...values.map((v) => v.minX + v.minZ));
    const maxProjection = Math.max(...values.map((v) => v.maxX + v.maxZ));
    return { minProjection, maxProjection };
  }, []);
  const baseColors = useMemo(
    () =>
      MOOD_PRESETS.map((m) => ({
        sky: new THREE.Color(m.sky),
        fog: new THREE.Color(m.fog),
        hemi: new THREE.Color(m.hemi),
        ground: new THREE.Color(m.ground),
        sun: new THREE.Color(m.sun),
      })),
    [],
  );
  const backgroundRef = useRef<THREE.Color>(null);
  const fogRef = useRef<THREE.Fog>(null);
  const hemiRef = useRef<THREE.HemisphereLight>(null);
  const sunRef = useRef<THREE.DirectionalLight>(null);
  const fillRef = useRef<THREE.DirectionalLight>(null);
  const rainIntensity = useRef(0);
  const cameraTarget = useRef(vec(area.x, 2.1, area.z + 1));
  const initialPlanPosition = useMemo(
    () => vec(area.x, Math.max(22, area.h * 2.7 + 16), area.z + 0.2),
    [area],
  );
  const initialPlanTarget = useMemo(() => vec(area.x, 0, area.z), [area]);

  useEffect(() => {
    const controls = new OrbitControls(camera, gl.domElement);
    controls.enableDamping = true;
    controls.dampingFactor = 0.075;
    controls.minDistance = 2.5;
    controls.maxDistance = 90;
    controls.maxPolarAngle = Math.PI * 0.49;
    controls.target.copy(keyframes[0]!.target);
    controls.enabled = false;
    controls.update();
    orbitRef.current = controls;
    return () => {
      controls.dispose();
      orbitRef.current = null;
    };
  }, [camera, gl.domElement, keyframes]);

  useEffect(() => {
    const root = buildingGroup.current;
    if (!root) return;
    root.updateMatrixWorld(true);
    const records: MaterialRecord[] = [];
    const temp = new THREE.Vector3();
    root.traverse((object) => {
      if (!(object instanceof THREE.Mesh)) return;
      const list = Array.isArray(object.material) ? object.material : [object.material];
      object.getWorldPosition(temp);
      const rawProjection = temp.x + temp.z;
      const span = Math.max(0.001, bounds.maxProjection - bounds.minProjection);
      const projection = clamp01((rawProjection - bounds.minProjection) / span);
      for (const candidate of list) {
        const material = candidate as THREE.MeshStandardMaterial;
        if (!material.color || typeof material.roughness !== "number") continue;
        records.push({
          material,
          baseColor: material.color.clone(),
          baseRoughness: material.roughness,
          baseMetalness: material.metalness,
          projection,
        });
      }
    });
    materialsRef.current = records;
    return () => {
      for (const item of records) {
        item.material.color.copy(item.baseColor);
        item.material.roughness = item.baseRoughness;
        item.material.metalness = item.baseMetalness;
      }
    };
  }, [bounds]);

  useEffect(() => {
    if (orbitRef.current) orbitRef.current.enabled = freeOrbit;
  }, [freeOrbit]);

  useFrame((_, delta) => {
    const t = Math.min(introClock.current, INTRO_DURATION);
    const fold = smooth01((t - PLAN_END) / (FOLD_END - PLAN_END));
    const group = buildingGroup.current;
    if (group) {
      group.scale.set(1, Math.max(0.002, fold), 1);
    }

    // Act 2: clay-and-ink pass. Act 3: a diagonal wave reveals original PBR materials.
    const materialProgress = smooth01((t - FOLD_END + 0.03) / (MATERIAL_END - FOLD_END));
    if (t < MATERIAL_END) {
      materialPassFinished.current = false;
      for (const item of materialsRef.current) {
        const reveal = smooth01((materialProgress - item.projection * 0.82) / 0.26);
        item.material.color.copy(CLAY).lerp(item.baseColor, reveal);
        item.material.roughness = THREE.MathUtils.lerp(0.94, item.baseRoughness, reveal);
        item.material.metalness = THREE.MathUtils.lerp(0.02, item.baseMetalness, reveal);
      }
    } else if (!materialPassFinished.current) {
      for (const item of materialsRef.current) {
        item.material.color.copy(item.baseColor);
        item.material.roughness = item.baseRoughness;
        item.material.metalness = item.baseMetalness;
      }
      materialPassFinished.current = true;
    }

    // Act 4: palm trunks and fronds grow into the finished scene.
    const growth = smooth01((t - MATERIAL_END) / (INTRO_DURATION - MATERIAL_END));
    if (floraGroup.current) floraGroup.current.scale.set(1, Math.max(0.001, growth), 1);
    if (reliefGroup.current) {
      const reliefFade = 1 - smooth01((t - 1.35) / 0.55);
      reliefGroup.current.visible = reliefFade > 0.002;
      reliefGroup.current.scale.setScalar(Math.max(0.001, reliefFade));
    }

    const chapterProgress = clamp01(scrollProgress.current) * (keyframes.length - 1);
    const chapterIndex = Math.min(Math.floor(chapterProgress), keyframes.length - 2);
    const chapterLocal = clamp01(chapterProgress - chapterIndex);
    const chapterEase = smooth01(chapterLocal);
    const curvePosition = positionCurve.getPoint(clamp01(scrollProgress.current));
    const curveTarget = targetCurve.getPoint(clamp01(scrollProgress.current));
    const arcWeight = Math.sin(chapterLocal * Math.PI) * 0.65;
    const linearPosition = keyframes[chapterIndex]!.pos.clone().lerp(
      keyframes[chapterIndex + 1]!.pos,
      chapterEase,
    );
    const linearTarget = keyframes[chapterIndex]!.target.clone().lerp(
      keyframes[chapterIndex + 1]!.target,
      chapterEase,
    );
    const pathPosition = linearPosition.lerp(curvePosition, arcWeight);
    const pathTarget = linearTarget.lerp(curveTarget, arcWeight);
    const pathFov = THREE.MathUtils.lerp(
      keyframes[chapterIndex]!.fov,
      keyframes[chapterIndex + 1]!.fov,
      chapterEase,
    );

    const perspective = camera as THREE.PerspectiveCamera;
    let desiredPosition = pathPosition;
    let desiredTarget = pathTarget;
    let desiredFov = pathFov;

    if (t < INTRO_DURATION) {
      const introCamera = smooth01(t / HERO_REVEAL);
      desiredPosition = initialPlanPosition.clone().lerp(keyframes[0]!.pos, introCamera);
      desiredTarget = initialPlanTarget.clone().lerp(keyframes[0]!.target, introCamera);
      desiredFov = THREE.MathUtils.lerp(39, keyframes[0]!.fov, introCamera);
    } else if (selected) {
      if (inside) {
        desiredPosition = vec(
          selected.x + 0.1,
          Math.max(2.8, selected.h * 0.78),
          selected.z + selected.d * 0.82,
        );
        desiredTarget = vec(selected.x, 1.18, selected.z - selected.d * 0.2);
      } else {
        desiredPosition = vec(
          selected.x + selected.w * 0.58,
          selected.h * 1.1 + 5,
          selected.z + selected.d * 0.78 + 7,
        );
        desiredTarget = vec(selected.x, Math.max(1.8, selected.h * 0.25), selected.z);
      }
      desiredFov = 38;
    }

    if (orbitRef.current) {
      orbitRef.current.enabled = freeOrbit;
      if (freeOrbit) {
        orbitRef.current.update();
      } else {
        const damping = 1 - Math.exp(-6.8 * delta);
        camera.position.lerp(desiredPosition, damping);
        cameraTarget.current.lerp(desiredTarget, damping);
        camera.lookAt(cameraTarget.current);
        const nextFov = THREE.MathUtils.damp(perspective.fov, desiredFov, 5.5, delta);
        if (Math.abs(nextFov - perspective.fov) > 0.01) {
          perspective.fov = nextFov;
          perspective.updateProjectionMatrix();
        }
      }
    }

    // Scroll-linked mood transitions. Manual selection locks a mood until Auto is chosen.
    const moodPosition = clamp01(scrollProgress.current) * (MOOD_PRESETS.length - 1);
    const moodIndex =
      moodOverride === null
        ? Math.min(Math.floor(moodPosition), MOOD_PRESETS.length - 2)
        : moodOverride;
    const moodLocal = moodOverride === null ? smooth01(moodPosition - moodIndex) : 0;
    const nextIndex = moodOverride === null ? moodIndex + 1 : moodIndex;
    const a = MOOD_PRESETS[moodIndex]!;
    const b = MOOD_PRESETS[nextIndex]!;
    const ca = baseColors[moodIndex]!;
    const cb = baseColors[nextIndex]!;
    if (
      backgroundRef.current &&
      fogRef.current &&
      hemiRef.current &&
      sunRef.current &&
      fillRef.current
    ) {
      backgroundRef.current.copy(ca.sky).lerp(cb.sky, moodLocal);
      fogRef.current.color.copy(ca.fog).lerp(cb.fog, moodLocal);
      hemiRef.current.color.copy(ca.hemi).lerp(cb.hemi, moodLocal);
      hemiRef.current.groundColor.copy(ca.ground).lerp(cb.ground, moodLocal);
      sunRef.current.color.copy(ca.sun).lerp(cb.sun, moodLocal);
      sunRef.current.intensity = THREE.MathUtils.lerp(a.intensity, b.intensity, moodLocal);
      const pa = a.position;
      const pb = b.position;
      sunRef.current.position.set(
        THREE.MathUtils.lerp(pa[0], pb[0], moodLocal),
        THREE.MathUtils.lerp(pa[1], pb[1], moodLocal),
        THREE.MathUtils.lerp(pa[2], pb[2], moodLocal),
      );
      fillRef.current.intensity = THREE.MathUtils.lerp(0.55, 0.22, moodLocal);
      rainIntensity.current = THREE.MathUtils.lerp(a.rain, b.rain, moodLocal);
      const shadowCamera = sunRef.current.shadow.camera as THREE.OrthographicCamera;
      const shadowExtent = t < 1.9 ? 46 : 34;
      if (Math.abs(shadowCamera.left + shadowExtent) > 0.1) {
        shadowCamera.left = -shadowExtent;
        shadowCamera.right = shadowExtent;
        shadowCamera.top = shadowExtent;
        shadowCamera.bottom = -shadowExtent;
        shadowCamera.updateProjectionMatrix();
      }
    }
  });

  const courtyard = useMemo(() => {
    const { w, d } = area;
    const width = Math.max(w + 5.2, 9.5);
    const canopy = Math.min(2.35, Math.max(1.45, Math.min(w, d) * 0.16));
    const depth = canopy * 1.18 * 3.7;
    return { centerX: area.x, centerZ: area.z + d / 2 + depth / 2 - 0.28, width, depth };
  }, [area]);

  return (
    <>
      <color ref={backgroundRef} attach="background" args={["#cbdde5"]} />
      <fog ref={fogRef} attach="fog" args={["#cbdde5", 42, 94]} />
      <hemisphereLight ref={hemiRef} args={["#fff6e6", "#726d61", 1.55]} />
      <ambientLight intensity={0.24} />
      <directionalLight
        ref={sunRef}
        position={[18, 28, 12]}
        intensity={2.2}
        castShadow
        shadow-mapSize-width={2048}
        shadow-mapSize-height={2048}
        shadow-camera-left={-34}
        shadow-camera-right={34}
        shadow-camera-top={38}
        shadow-camera-bottom={-38}
        shadow-bias={-0.00015}
      />
      <directionalLight ref={fillRef} position={[-15, 12, -10]} intensity={0.55} color="#e5e8f1" />
      <RainField intensity={rainIntensity} centerX={cityCenterX} centerZ={cityCenterZ} />
      <StoneGround width={groundWidth} depth={groundDepth} />
      <WorldBlueprint introClock={introClock} />
      <DistantCity />
      <OrigamiShell area={area} introClock={introClock} />

      <group ref={buildingGroup}>
        {AREA.map((item) => {
          const autoInterior =
            !selected && Math.round(clamp01(scrollProgress.current) * (keyframes.length - 1)) === 4;
          const isInterior =
            selected?.id === item.id ? inside : autoInterior && item.id === "masjid";
          if (item.id === "masjid")
            return isInterior ? (
              <MasjidDalam key={item.id} a={item} />
            ) : (
              <MasjidLuar key={item.id} a={item} />
            );
          return isInterior ? (
            <GenericInterior key={item.id} a={item} />
          ) : (
            <GenericBuilding key={item.id} a={item} />
          );
        })}
        <group ref={floraGroup}>
          {palmPositions.map(([x, z]) => (
            <Palm key={`${x}-${z}`} x={x} z={z} />
          ))}
        </group>
      </group>

      <group ref={reliefGroup}>
        <DraftingRelief centerX={cityCenterX} centerZ={cityCenterZ - 4} scale={1} />
      </group>
      <mesh position={[courtyard.centerX, 0.024, courtyard.centerZ]} rotation-x={-Math.PI / 2}>
        <ringGeometry args={[courtyard.width * 0.46, courtyard.width * 0.48, 64]} />
        <meshBasicMaterial color="#c5ad77" transparent opacity={0.25} />
      </mesh>
    </>
  );
}

function BlueprintOverlay({ introTime }: { introTime: number }) {
  const canvasRef = useRef<HTMLCanvasElement>(null);

  useEffect(() => {
    const canvas = canvasRef.current;
    if (!canvas) return;
    const width = window.innerWidth;
    const height = window.innerHeight;
    const dpr = Math.min(window.devicePixelRatio || 1, 1.75);
    canvas.width = Math.floor(width * dpr);
    canvas.height = Math.floor(height * dpr);
    canvas.style.width = `${width}px`;
    canvas.style.height = `${height}px`;
    const ctx = canvas.getContext("2d");
    if (!ctx) return;
    ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
    ctx.clearRect(0, 0, width, height);

    // Archival paper and subtle watercolor wash.
    ctx.fillStyle = "#eee8d9";
    ctx.fillRect(0, 0, width, height);
    const wash = ctx.createLinearGradient(0, 0, width, height);
    wash.addColorStop(0, "rgba(215, 197, 161, 0.24)");
    wash.addColorStop(0.52, "rgba(255, 252, 241, 0.05)");
    wash.addColorStop(1, "rgba(185, 168, 133, 0.19)");
    ctx.fillStyle = wash;
    ctx.fillRect(0, 0, width, height);

    const masjid = getMasjidArea();
    const canopySize = Math.min(2.35, Math.max(1.45, Math.min(masjid.w, masjid.d) * 0.16));
    const canopyGap = canopySize * 1.18;
    const courtDepth = canopyGap * 3.7;
    const courtWidth = Math.max(masjid.w + 5.2, 9.5);
    const allBounds = AREA.map((a) => ({
      minX: a.x - a.w / 2,
      maxX: a.x + a.w / 2,
      minZ: a.z - a.d / 2,
      maxZ: a.z + a.d / 2,
    }));
    const minX = Math.min(...allBounds.map((b) => b.minX), masjid.x - courtWidth / 2) - 5;
    const maxX = Math.max(...allBounds.map((b) => b.maxX), masjid.x + courtWidth / 2) + 5;
    const minZ = Math.min(...allBounds.map((b) => b.minZ)) - 5;
    const maxZ =
      Math.max(...allBounds.map((b) => b.maxZ), masjid.z + masjid.d / 2 + courtDepth + 5) + 5;
    const worldW = Math.max(1, maxX - minX);
    const worldD = Math.max(1, maxZ - minZ);
    const scale = Math.min((width * 0.7) / worldW, (height * 0.68) / worldD);
    const ox = (width - worldW * scale) / 2;
    const oy = (height - worldD * scale) / 2 + 6;
    const px = (x: number) => ox + (x - minX) * scale;
    const py = (z: number) => oy + (z - minZ) * scale;

    // Drafting grid: one world unit is one plan unit (1:1 scale before viewport fitting).
    ctx.save();
    ctx.strokeStyle = "rgba(92, 115, 105, 0.12)";
    ctx.lineWidth = 0.55;
    const gridStep = Math.max(1, Math.ceil(1.6 / scale));
    for (let x = Math.ceil(minX / gridStep) * gridStep; x <= maxX; x += gridStep) {
      ctx.beginPath();
      ctx.moveTo(px(x), py(minZ));
      ctx.lineTo(px(x), py(maxZ));
      ctx.stroke();
    }
    for (let z = Math.ceil(minZ / gridStep) * gridStep; z <= maxZ; z += gridStep) {
      ctx.beginPath();
      ctx.moveTo(px(minX), py(z));
      ctx.lineTo(px(maxX), py(z));
      ctx.stroke();
    }
    ctx.restore();

    // The wet-ink meniscus reveals the actual area footprints diagonally.
    const reveal = clamp01(introTime / PLAN_END);
    const threshold = reveal * (width + height);
    const clipPoints: [number, number][] =
      threshold >= width + height
        ? [
            [0, 0],
            [width, 0],
            [width, height],
            [0, height],
          ]
        : [[0, 0]];
    if (threshold < width + height) {
      if (threshold <= width) clipPoints.push([threshold, 0]);
      else clipPoints.push([width, 0]);
      const rightY = threshold - width;
      if (rightY >= 0 && rightY <= height) clipPoints.push([width, rightY]);
      const bottomX = threshold - height;
      if (bottomX >= 0 && bottomX <= width) clipPoints.push([bottomX, height]);
      const leftY = threshold;
      if (leftY >= 0 && leftY <= height) clipPoints.push([0, leftY]);
    }

    ctx.save();
    ctx.beginPath();
    clipPoints.forEach(([x, y], index) => (index === 0 ? ctx.moveTo(x, y) : ctx.lineTo(x, y)));
    ctx.closePath();
    ctx.clip();

    // Main campus footprints.
    for (const a of AREA) {
      const left = px(a.x - a.w / 2);
      const top = py(a.z - a.d / 2);
      const w = a.w * scale;
      const d = a.d * scale;
      ctx.fillStyle = a.id === "masjid" ? "rgba(196, 176, 137, 0.13)" : "rgba(106, 127, 113, 0.08)";
      ctx.fillRect(left, top, w, d);
      ctx.strokeStyle = a.id === "masjid" ? "#536d5e" : "#7d8273";
      ctx.lineWidth = a.id === "masjid" ? 2.2 : 1.3;
      ctx.strokeRect(left, top, w, d);
      ctx.fillStyle = "#536458";
      ctx.font = "600 10px ui-monospace, SFMono-Regular, monospace";
      ctx.fillText(a.nama.toUpperCase(), left + 5, top + 14);
    }

    // Prayer hall rhythm, columns, mihrab and carpet rows.
    const hallLeft = px(masjid.x - masjid.w / 2);
    const hallTop = py(masjid.z - masjid.d / 2);
    const hallW = masjid.w * scale;
    const hallD = masjid.d * scale;
    ctx.strokeStyle = "rgba(64, 91, 75, 0.75)";
    ctx.lineWidth = 1;
    for (let i = 1; i < 8; i++) {
      const x = hallLeft + (hallW * i) / 8;
      ctx.beginPath();
      ctx.moveTo(x, hallTop + 5);
      ctx.lineTo(x, hallTop + hallD - 5);
      ctx.stroke();
    }
    for (let i = 1; i < 6; i++) {
      const z = hallTop + (hallD * i) / 6;
      ctx.beginPath();
      ctx.moveTo(hallLeft + 5, z);
      ctx.lineTo(hallLeft + hallW - 5, z);
      ctx.stroke();
    }
    for (let row = 0; row < 5; row++) {
      for (let col = 0; col < 7; col++) {
        const cx = hallLeft + (col + 0.5) * (hallW / 7);
        const cy = hallTop + (row + 0.5) * (hallD / 5);
        ctx.beginPath();
        ctx.arc(cx, cy, Math.max(1.3, scale * 0.085), 0, Math.PI * 2);
        ctx.fillStyle = "#9b8358";
        ctx.fill();
      }
    }
    ctx.strokeStyle = "#9b8358";
    ctx.lineWidth = 2;
    ctx.strokeRect(
      px(masjid.x - 0.9),
      py(masjid.z - masjid.d / 2 + 0.12),
      1.8 * scale,
      0.23 * scale,
    );

    // Courtyard and the exact same three-row canopy rhythm used by the 3D building component.
    const courtLeft = px(masjid.x - courtWidth / 2);
    const courtTop = py(masjid.z + masjid.d / 2 + 0.5);
    const courtWpx = courtWidth * scale;
    const courtDpx = courtDepth * scale;
    ctx.strokeStyle = "#87958a";
    ctx.lineWidth = 1.5;
    ctx.strokeRect(courtLeft, courtTop, courtWpx, courtDpx);
    const columns = Math.min(9, Math.max(3, Math.floor(courtWidth / (canopyGap * 1.2))));
    for (let row = 0; row < 3; row++) {
      for (let col = 0; col < columns; col++) {
        const cx = px(masjid.x + (col - (columns - 1) / 2) * canopyGap);
        const cy = py(masjid.z + masjid.d / 2 + 0.5 + row * canopyGap);
        const r = canopySize * 0.42 * scale;
        ctx.fillStyle = "rgba(189, 171, 128, 0.16)";
        ctx.strokeStyle = "#9b8358";
        ctx.lineWidth = 1.3;
        ctx.beginPath();
        ctx.arc(cx, cy, r, 0, Math.PI * 2);
        ctx.fill();
        ctx.stroke();
        ctx.beginPath();
        ctx.moveTo(cx - r * 0.8, cy);
        ctx.lineTo(cx + r * 0.8, cy);
        ctx.moveTo(cx, cy - r * 0.8);
        ctx.lineTo(cx, cy + r * 0.8);
        ctx.stroke();
      }
    }

    // North arrow and scale notation.
    ctx.fillStyle = "#536458";
    ctx.font = "700 12px ui-monospace, SFMono-Regular, monospace";
    ctx.fillText("N", width - 74, 72);
    ctx.beginPath();
    ctx.moveTo(width - 70, 82);
    ctx.lineTo(width - 70, 112);
    ctx.strokeStyle = "#536458";
    ctx.lineWidth = 1.6;
    ctx.stroke();
    ctx.beginPath();
    ctx.moveTo(width - 70, 82);
    ctx.lineTo(width - 76, 92);
    ctx.lineTo(width - 64, 92);
    ctx.closePath();
    ctx.fill();
    ctx.font = "10px ui-monospace, SFMono-Regular, monospace";
    ctx.fillText("SCHEMATIC · WORLD-UNIT FOOTPRINT", 42, height - 44);
    ctx.restore();

    // Watercolor bloom follows the moving diagonal ink boundary.
    const bloomX = Math.min(width, threshold * 0.62);
    const bloomY = Math.min(height, threshold * 0.38);
    const bloom = ctx.createRadialGradient(bloomX, bloomY, 0, bloomX, bloomY, 170);
    bloom.addColorStop(0, "rgba(91, 123, 104, 0.15)");
    bloom.addColorStop(1, "rgba(91, 123, 104, 0)");
    ctx.fillStyle = bloom;
    ctx.fillRect(0, 0, width, height);

    // Sheet border, registration marks and archival caption.
    ctx.strokeStyle = "rgba(107, 102, 84, 0.52)";
    ctx.lineWidth = 1;
    ctx.strokeRect(24, 24, width - 48, height - 48);
    ctx.strokeStyle = "rgba(107, 102, 84, 0.35)";
    for (const [x, y] of [
      [38, 38],
      [width - 38, 38],
      [38, height - 38],
      [width - 38, height - 38],
    ]) {
      ctx.beginPath();
      ctx.moveTo(x - 7, y);
      ctx.lineTo(x + 7, y);
      ctx.moveTo(x, y - 7);
      ctx.lineTo(x, y + 7);
      ctx.stroke();
    }
    ctx.fillStyle = "#3f564a";
    ctx.font = "600 11px ui-monospace, SFMono-Regular, monospace";
    ctx.fillText("AL-MASJID AN-NABAWI", 42, 58);
    ctx.font = "10px ui-monospace, SFMono-Regular, monospace";
    ctx.fillStyle = "#7c796c";
    ctx.fillText("ARCHIVAL FLOORPLAN / STUDY MODEL", 42, 76);
  }, [introTime]);

  const opacity =
    introTime < PLAN_END ? 1 : 1 - smooth01((introTime - PLAN_END) / (MATERIAL_END - PLAN_END));
  return (
    <div className="pointer-events-none fixed inset-0 z-20" style={{ opacity }} aria-hidden="true">
      <canvas ref={canvasRef} className="block h-full w-full" />
    </div>
  );
}

declare global {
  interface Window {
    __sceneDebug?: {
      setIntroTime: (seconds: number) => void;
      getIntroTime: () => number;
    };
  }
}

export default function Tur3D() {
  const introClock = useRef(0);
  const introStart = useRef<number | null>(null);
  const animationFrame = useRef<number | null>(null);
  const tickHandler = useRef<((now: number) => void) | null>(null);
  const lastUiUpdate = useRef(0);
  const finishedUi = useRef(false);
  const scrollProgress = useRef(0);
  const chapterSections = useRef<(HTMLElement | null)[]>([]);
  const [introTime, setIntroTime] = useState(0);
  const [scrollValue, setScrollValue] = useState(0);
  const [activeChapter, setActiveChapter] = useState(0);
  const [selected, setSelected] = useState<Area | null>(null);
  const [inside, setInside] = useState(false);
  const [freeOrbit, setFreeOrbit] = useState(false);
  const [moodOverride, setMoodOverride] = useState<number | null>(null);

  const updateIntro = useCallback((seconds: number) => {
    const next = THREE.MathUtils.clamp(seconds, 0, INTRO_DURATION);
    introClock.current = next;
    introStart.current = performance.now() - next * 1000;
    lastUiUpdate.current = 0;
    finishedUi.current = next >= INTRO_DURATION;
    setIntroTime(next);
    if (next < INTRO_DURATION && animationFrame.current === null && tickHandler.current) {
      animationFrame.current = requestAnimationFrame(tickHandler.current);
    }
  }, []);

  useEffect(() => {
    const params = new URLSearchParams(window.location.search);
    const skip = params.get("skipIntro") === "1";
    const reduceMotion = window.matchMedia("(prefers-reduced-motion: reduce)").matches;
    const initial = skip || reduceMotion ? INTRO_DURATION : 0;
    introClock.current = initial;
    introStart.current = performance.now() - initial * 1000;
    setIntroTime(initial);

    const tick = (now: number) => {
      if (introStart.current === null) introStart.current = now;
      const next = THREE.MathUtils.clamp((now - introStart.current) / 1000, 0, INTRO_DURATION);
      introClock.current = next;
      if (next < INTRO_DURATION) {
        if (now - lastUiUpdate.current > 64) {
          setIntroTime(next);
          lastUiUpdate.current = now;
        }
        animationFrame.current = requestAnimationFrame(tick);
      } else {
        if (!finishedUi.current) setIntroTime(INTRO_DURATION);
        finishedUi.current = true;
        animationFrame.current = null;
      }
    };
    tickHandler.current = tick;
    if (initial < INTRO_DURATION) animationFrame.current = requestAnimationFrame(tick);

    window.__sceneDebug = {
      setIntroTime: (seconds: number) => updateIntro(seconds),
      getIntroTime: () => introClock.current,
    };
    return () => {
      if (animationFrame.current !== null) cancelAnimationFrame(animationFrame.current);
      animationFrame.current = null;
      tickHandler.current = null;
      delete window.__sceneDebug;
    };
  }, [updateIntro]);

  const updateScroll = useCallback(() => {
    const first = chapterSections.current[0];
    const last = chapterSections.current[CHAPTERS.length - 1];
    if (!first || !last) return;
    const firstRect = first.getBoundingClientRect();
    const lastRect = last.getBoundingClientRect();
    const firstCenter = firstRect.top + window.scrollY + firstRect.height / 2;
    const lastCenter = lastRect.top + window.scrollY + lastRect.height / 2;
    const viewportCenter = window.scrollY + window.innerHeight / 2;
    const progress = clamp01(
      (viewportCenter - firstCenter) / Math.max(1, lastCenter - firstCenter),
    );
    scrollProgress.current = progress;
    const progressStep = Math.round(progress * 100) / 100;
    setScrollValue((current) => (current === progressStep ? current : progressStep));
    const chapter = Math.min(CHAPTERS.length - 1, Math.round(progress * (CHAPTERS.length - 1)));
    setActiveChapter((current) => (current === chapter ? current : chapter));
  }, []);

  useEffect(() => {
    updateScroll();
    window.addEventListener("scroll", updateScroll, { passive: true });
    window.addEventListener("resize", updateScroll);
    return () => {
      window.removeEventListener("scroll", updateScroll);
      window.removeEventListener("resize", updateScroll);
    };
  }, [updateScroll]);

  const jumpToChapter = useCallback((index: number) => {
    const target = chapterSections.current[index];
    if (!target) return;
    const rect = target.getBoundingClientRect();
    const center = rect.top + window.scrollY + rect.height / 2;
    window.scrollTo({ top: center - window.innerHeight / 2, behavior: "smooth" });
  }, []);

  useEffect(() => {
    const onKeyDown = (event: KeyboardEvent) => {
      if (event.altKey || event.ctrlKey || event.metaKey) return;
      if (event.key === "ArrowDown" || event.key === "PageDown") {
        event.preventDefault();
        jumpToChapter(Math.min(CHAPTERS.length - 1, activeChapter + 1));
      } else if (event.key === "ArrowUp" || event.key === "PageUp") {
        event.preventDefault();
        jumpToChapter(Math.max(0, activeChapter - 1));
      }
    };
    window.addEventListener("keydown", onKeyDown);
    return () => window.removeEventListener("keydown", onKeyDown);
  }, [activeChapter, jumpToChapter]);

  const replayIntro = () => {
    window.scrollTo({ top: 0, behavior: "smooth" });
    setFreeOrbit(false);
    setSelected(null);
    setInside(false);
    updateIntro(0);
  };

  const skipIntro = () => updateIntro(INTRO_DURATION);
  const handleWheel = (event: ReactWheelEvent<HTMLElement>) => {
    if (event.deltaY > 12 && introClock.current > 0.6 && introClock.current < HERO_REVEAL) {
      updateIntro(INTRO_DURATION);
    }
  };
  const chooseArea = (area: Area) => {
    setSelected(area);
    setInside(false);
    setFreeOrbit(false);
  };

  const moodLabel =
    moodOverride === null ? "AUTO" : MOOD_PRESETS[moodOverride]!.label.toUpperCase();

  return (
    <main
      onWheel={handleWheel}
      className="relative min-h-screen overflow-x-clip bg-[#cbdde5] text-white"
    >
      <div
        className={`fixed inset-0 z-0 ${freeOrbit ? "pointer-events-auto" : "pointer-events-none"}`}
      >
        <Canvas
          shadows
          dpr={[1, 1.55]}
          gl={{
            antialias: true,
            toneMapping: THREE.ACESFilmicToneMapping,
            toneMappingExposure: 1.08,
          }}
          camera={{ position: [0, 23, 29], fov: 44, near: 0.1, far: 180 }}
        >
          <Scene
            scrollProgress={scrollProgress}
            selected={selected}
            inside={inside}
            introClock={introClock}
            freeOrbit={freeOrbit}
            moodOverride={moodOverride}
          />
        </Canvas>
      </div>

      <BlueprintOverlay introTime={introTime} />

      <header className="pointer-events-none fixed left-0 right-0 top-0 z-40 flex items-center justify-between gap-3 px-4 py-4 sm:px-8">
        <div
          className={`pointer-events-auto rounded-full border border-white/25 bg-[#17392f]/65 px-4 py-2 shadow-lg backdrop-blur-xl transition-opacity ${introTime < HERO_REVEAL ? "opacity-0" : "opacity-100"}`}
        >
          <div className="text-[9px] font-semibold uppercase tracking-[0.28em] text-[#e4ca91]">
            Virtual Heritage Experience
          </div>
          <div className="mt-0.5 text-sm font-semibold tracking-wide sm:text-base">
            Masjid Nabawi · Madinah
          </div>
        </div>
        <div className="pointer-events-auto flex items-center gap-2">
          <button
            type="button"
            onClick={replayIntro}
            className="rounded-full border border-white/25 bg-[#17392f]/70 px-3 py-2 text-[11px] font-medium text-white shadow-lg backdrop-blur-xl transition hover:bg-[#244c3e]"
          >
            ↺ <span className="hidden sm:inline">Replay intro</span>
          </button>
          <button
            type="button"
            onClick={() => {
              setFreeOrbit((value) => !value);
              setSelected(null);
              setInside(false);
            }}
            className={`rounded-full border px-3 py-2 text-[11px] font-semibold shadow-lg backdrop-blur-xl transition ${freeOrbit ? "border-[#e6cb91] bg-[#e6cb91] text-[#17392f]" : "border-white/25 bg-[#17392f]/75 text-white hover:bg-[#244c3e]"}`}
          >
            {freeOrbit ? "Return to Scroll Tour" : "Free Orbit ↗"}
          </button>
        </div>
      </header>

      <div
        className={`pointer-events-none fixed left-4 top-1/2 z-40 hidden -translate-y-1/2 flex-col gap-2 sm:flex ${introTime < HERO_REVEAL || freeOrbit ? "opacity-0" : "opacity-100"}`}
      >
        {CHAPTERS.map((chapter, index) => (
          <button
            key={chapter.number}
            type="button"
            aria-label={`Ke chapter ${chapter.number}: ${chapter.eyebrow}`}
            aria-current={activeChapter === index ? "step" : undefined}
            onClick={() => jumpToChapter(index)}
            className={`pointer-events-auto flex h-8 w-8 items-center justify-center rounded-full border text-[9px] font-semibold tracking-wider backdrop-blur-md transition ${activeChapter === index ? "border-[#e7ca8a] bg-[#e7ca8a] text-[#193a30]" : "border-white/30 bg-[#193a30]/55 text-white/75 hover:border-white"}`}
          >
            {chapter.number}
          </button>
        ))}
      </div>

      <div
        className={`pointer-events-none fixed bottom-4 left-1/2 z-40 w-[min(92vw,760px)] -translate-x-1/2 transition-opacity ${introTime < HERO_REVEAL || freeOrbit ? "opacity-0" : "opacity-100"}`}
      >
        <div className="pointer-events-auto rounded-2xl border border-white/20 bg-[#17392f]/78 p-3 shadow-2xl shadow-black/25 backdrop-blur-xl sm:p-4">
          <div className="flex flex-wrap items-center justify-between gap-2">
            <div>
              <div className="text-[9px] font-semibold uppercase tracking-[0.22em] text-[#e5c986]">
                Explore the complex
              </div>
              <div className="text-sm font-semibold">Pilih area untuk melihat lebih dekat</div>
            </div>
            <div className="flex items-center gap-1.5">
              {MOOD_PRESETS.map((mood, index) => (
                <button
                  key={mood.label}
                  type="button"
                  onClick={() => setMoodOverride(index)}
                  className={`rounded-full border px-2.5 py-1 text-[10px] transition ${moodOverride === index ? "border-[#e5c986] bg-[#e5c986] text-[#17392f]" : "border-white/20 text-white/80 hover:bg-white/10"}`}
                >
                  {mood.label}
                </button>
              ))}
              <button
                type="button"
                onClick={() => setMoodOverride(null)}
                className={`rounded-full border px-2.5 py-1 text-[10px] transition ${moodOverride === null ? "border-white/70 bg-white/15 text-white" : "border-white/20 text-white/65 hover:bg-white/10"}`}
              >
                Auto
              </button>
            </div>
          </div>
          <div className="mt-3 flex flex-wrap gap-1.5">
            {AREA.map((area) => (
              <button
                key={area.id}
                type="button"
                aria-pressed={selected?.id === area.id}
                onClick={() => chooseArea(area)}
                className="rounded-full border border-[#d6bd79]/50 bg-white/[0.04] px-3 py-1.5 text-[11px] font-medium text-white/90 transition hover:border-[#e5cb8d] hover:bg-white/10 aria-pressed:border-[#e5cb8d] aria-pressed:bg-[#e5cb8d] aria-pressed:text-[#193b31]"
              >
                {area.nama}
              </button>
            ))}
            {selected && (
              <>
                <button
                  type="button"
                  onClick={() => setInside((value) => !value)}
                  className="rounded-full bg-[#f0e5ca] px-3 py-1.5 text-[11px] font-semibold text-[#193b31] transition hover:bg-white"
                >
                  {inside ? "Kembali ke eksterior" : "Masuk ke interior"}
                </button>
                <button
                  type="button"
                  onClick={() => {
                    setSelected(null);
                    setInside(false);
                  }}
                  className="rounded-full border border-white/30 px-3 py-1.5 text-[11px] text-white/80 hover:bg-white/10"
                >
                  Reset area
                </button>
              </>
            )}
          </div>
          <div className="mt-2 flex items-center justify-between gap-3 text-[10px] text-white/55">
            <span>
              {selected ? selected.ket : "Scroll untuk menjelajahi enam sudut utama kompleks."}
            </span>
            <span className="shrink-0 tracking-widest">{moodLabel}</span>
          </div>
        </div>
      </div>

      <div className="pointer-events-none fixed bottom-4 left-4 z-40 hidden w-40 sm:block">
        <div
          className={`rounded-full border border-white/20 bg-[#17392f]/65 px-3 py-2 text-[10px] text-white/80 backdrop-blur-lg transition-opacity ${introTime >= HERO_REVEAL && !freeOrbit ? "opacity-100" : "opacity-0"}`}
        >
          <div className="mb-1 flex items-center justify-between">
            <span>SCROLL TOUR</span>
            <span>{String(activeChapter + 1).padStart(2, "0")} / 06</span>
          </div>
          <div className="h-1 overflow-hidden rounded-full bg-white/15">
            <div
              className="h-full rounded-full bg-[#e5c986] transition-[width]"
              style={{ width: `${scrollValue * 100}%` }}
            />
          </div>
        </div>
      </div>

      <div
        className={`pointer-events-none fixed bottom-5 left-1/2 z-50 w-[min(90vw,360px)] -translate-x-1/2 transition-opacity ${introTime < INTRO_DURATION ? "opacity-100" : "opacity-0"}`}
      >
        <div className="pointer-events-auto rounded-full border border-[#b7a57d]/60 bg-[#f1eadb]/90 px-4 py-2 text-[#42594d] shadow-xl backdrop-blur-md">
          <div className="flex items-center justify-between gap-3 text-[9px] font-semibold uppercase tracking-[0.18em]">
            <span>
              {introTime < PLAN_END
                ? "01 · Archival Plan"
                : introTime < FOLD_END
                  ? "02 · Ink & Clay Fold"
                  : introTime < MATERIAL_END
                    ? "03 · Materialization"
                    : "04 · Living Detail"}
            </span>
            <button
              type="button"
              onClick={skipIntro}
              className="rounded-full border border-[#7c8a7a]/45 px-2.5 py-1 hover:bg-white/70"
            >
              Skip intro
            </button>
          </div>
          <div className="mt-1.5 h-1 overflow-hidden rounded-full bg-[#b9b09e]/45">
            <div
              className="h-full rounded-full bg-[#6b806d]"
              style={{ width: `${(introTime / INTRO_DURATION) * 100}%` }}
            />
          </div>
        </div>
      </div>

      <div
        className={freeOrbit ? "pointer-events-none opacity-0" : "pointer-events-none opacity-100"}
      >
        {CHAPTERS.map((chapter, index) => (
          <section
            id={`sw-chapter-${index}`}
            key={chapter.number}
            ref={(node) => {
              chapterSections.current[index] = node;
            }}
            aria-label={`${chapter.number} ${chapter.eyebrow}`}
            className="relative flex min-h-screen w-full items-center px-4 py-20 sm:px-8 lg:px-16"
          >
            <div className={`mx-auto flex min-h-[70vh] w-full max-w-7xl ${chapter.align}`}>
              <article
                className={`pointer-events-auto w-full max-w-[min(88vw,430px)] rounded-[1.7rem] border border-white/25 bg-[#17392f]/70 p-5 shadow-2xl shadow-black/25 backdrop-blur-xl transition-opacity duration-700 sm:p-7 ${introTime >= HERO_REVEAL ? "opacity-100" : "opacity-0"}`}
              >
                <div className="flex items-center gap-3 text-[9px] font-semibold uppercase tracking-[0.24em] text-[#e6c989]">
                  <span>{chapter.number}</span>
                  <span className="h-px w-8 bg-[#e6c989]/65" />
                  <span>{chapter.eyebrow}</span>
                </div>
                <h2 className="mt-4 text-xl font-semibold leading-tight tracking-tight text-white sm:text-2xl">
                  {chapter.title}
                </h2>
                <p className="mt-3 text-xs leading-relaxed text-white/75 sm:text-sm">
                  {chapter.body}
                </p>
                {index === 4 && (
                  <button
                    type="button"
                    onClick={() => {
                      setSelected(getMasjidArea());
                      setInside(true);
                    }}
                    className="mt-5 rounded-full border border-[#e5cb8d]/70 bg-[#e5cb8d] px-4 py-2 text-xs font-semibold text-[#193b31] transition hover:bg-white"
                  >
                    Jelajahi interior lebih dekat
                  </button>
                )}
                {index === 0 && (
                  <div className="mt-5 text-[9px] uppercase tracking-[0.18em] text-white/50">
                    Scroll untuk mulai menjelajah ↓
                  </div>
                )}
              </article>
            </div>
          </section>
        ))}
      </div>

      <footer className="relative z-10 flex min-h-[30vh] items-end justify-center px-6 pb-12 pt-16 text-center">
        <p className="max-w-xl text-[10px] leading-relaxed text-white/55">
          Rekonstruksi visual konseptual untuk pengalaman edukatif. Model bukan gambar ukur resmi
          atau replika arsitektur presisi.
        </p>
      </footer>
    </main>
  );
}
