import React from "react";
import type { Area } from "@/lib/area";

type V = [number, number, number];

const MARBLE = "#e8e3d8";
const MARBLE_LIGHT = "#f5f1e8";
const GOLD = "#b99a55";
const GREEN = "#176b43";
const GREEN_DARK = "#0d4d35";
const SHADOW = "#b8ad9b";

function Box({ p, s, color, roughness = 0.82 }: { p: V; s: V; color: string; roughness?: number }) {
  return (
    <mesh position={p} castShadow receiveShadow>
      <boxGeometry args={s} />
      <meshStandardMaterial color={color} roughness={roughness} />
    </mesh>
  );
}

function Cylinder({
  p,
  top,
  bottom,
  h,
  color,
  sides = 24,
}: {
  p: V;
  top: number;
  bottom: number;
  h: number;
  color: string;
  sides?: number;
}) {
  return (
    <mesh position={p} castShadow receiveShadow>
      <cylinderGeometry args={[top, bottom, h, sides]} />
      <meshStandardMaterial color={color} roughness={0.72} />
    </mesh>
  );
}

function Dome({ p, radius, color = GREEN }: { p: V; radius: number; color?: string }) {
  return (
    <group position={p}>
      <Cylinder
        p={[0, 0.12, 0]}
        top={radius * 0.96}
        bottom={radius * 1.08}
        h={0.24}
        color={MARBLE}
        sides={32}
      />
      <mesh position-y={radius * 0.56} castShadow>
        <sphereGeometry args={[radius, 40, 24, 0, Math.PI * 2, 0, Math.PI / 2]} />
        <meshStandardMaterial color={color} roughness={0.42} metalness={0.08} />
      </mesh>
      <Cylinder
        p={[0, radius * 1.12, 0]}
        top={0.025}
        bottom={0.055}
        h={radius * 0.28}
        color={GOLD}
        sides={12}
      />
      <mesh position-y={radius * 1.29}>
        <sphereGeometry args={[0.045, 12, 8]} />
        <meshStandardMaterial color={GOLD} metalness={0.55} roughness={0.3} />
      </mesh>
    </group>
  );
}

function Minaret({ x, z, height }: { x: number; z: number; height: number }) {
  const shaft = height * 0.62;
  return (
    <group position={[x, 0, z]}>
      <Box p={[0, 0.38, 0]} s={[0.66, 0.76, 0.66]} color={MARBLE} />
      <Cylinder
        p={[0, 0.9 + shaft * 0.42, 0]}
        top={0.19}
        bottom={0.29}
        h={shaft * 0.84}
        color={MARBLE}
        sides={12}
      />
      <Cylinder
        p={[0, 0.9 + shaft * 0.2, 0]}
        top={0.34}
        bottom={0.34}
        h={0.13}
        color={GOLD}
        sides={12}
      />
      <Cylinder
        p={[0, 0.9 + shaft * 0.7, 0]}
        top={0.34}
        bottom={0.34}
        h={0.13}
        color={GOLD}
        sides={12}
      />
      <Cylinder
        p={[0, 0.9 + shaft * 0.73, 0]}
        top={0.22}
        bottom={0.24}
        h={0.36}
        color={MARBLE_LIGHT}
        sides={12}
      />
      <Cylinder
        p={[0, 0.9 + shaft * 0.86, 0]}
        top={0.13}
        bottom={0.22}
        h={0.35}
        color={MARBLE}
        sides={12}
      />
      <mesh position-y={height * 0.96}>
        <coneGeometry args={[0.2, 0.62, 12]} />
        <meshStandardMaterial color={GREEN_DARK} roughness={0.55} />
      </mesh>
      <Cylinder
        p={[0, height * 1.01, 0]}
        top={0.012}
        bottom={0.025}
        h={0.22}
        color={GOLD}
        sides={10}
      />
    </group>
  );
}

function Column({
  x,
  z,
  height,
  radius = 0.105,
}: {
  x: number;
  z: number;
  height: number;
  radius?: number;
}) {
  return (
    <group position={[x, 0, z]}>
      <Cylinder p={[0, 0.09, 0]} top={radius * 1.5} bottom={radius * 1.65} h={0.18} color={GOLD} />
      <Cylinder
        p={[0, height / 2, 0]}
        top={radius}
        bottom={radius * 1.12}
        h={height - 0.18}
        color={MARBLE_LIGHT}
        sides={20}
      />
      <Cylinder
        p={[0, height - 0.09, 0]}
        top={radius * 1.75}
        bottom={radius * 1.65}
        h={0.18}
        color={GOLD}
      />
    </group>
  );
}

// Repeated arcade bay: slim columns, curved arch ring and a dark recessed opening.
function ArcadeBay({
  x,
  z,
  width,
  height,
  rotateY = 0,
}: {
  x: number;
  z: number;
  width: number;
  height: number;
  rotateY?: number;
}) {
  const r = width * 0.43;
  return (
    <group position={[x, 0, z]} rotation-y={rotateY}>
      <Box p={[0, height * 0.42, 0]} s={[width * 0.72, height * 0.84, 0.035]} color="#746b5d" />
      <Column x={-width * 0.48} z={0} height={height * 0.88} radius={width * 0.075} />
      <Column x={width * 0.48} z={0} height={height * 0.88} radius={width * 0.075} />
      <mesh position={[0, height * 0.86, 0]}>
        <torusGeometry args={[r, width * 0.055, 10, 28, Math.PI]} />
        <meshStandardMaterial color={MARBLE_LIGHT} roughness={0.68} />
      </mesh>
      <Box p={[0, height * 0.96, 0]} s={[width * 1.12, 0.12, 0.16]} color={GOLD} />
    </group>
  );
}

function Parasol({ x, z, scale = 1 }: { x: number; z: number; scale?: number }) {
  const r = 0.82 * scale;
  return (
    <group position={[x, 0, z]}>
      <Cylinder
        p={[0, 1.52 * scale, 0]}
        top={0.045 * scale}
        bottom={0.075 * scale}
        h={3.04 * scale}
        color={MARBLE_LIGHT}
        sides={16}
      />
      <Cylinder
        p={[0, 3.08 * scale, 0]}
        top={0.045 * scale}
        bottom={0.11 * scale}
        h={0.18 * scale}
        color={GOLD}
        sides={12}
      />
      <mesh position-y={3.18 * scale} castShadow>
        <cylinderGeometry args={[0.055 * scale, r, 0.34 * scale, 8, 1, false]} />
        <meshStandardMaterial color="#f7f4eb" side={2} roughness={0.72} />
      </mesh>
      <Cylinder
        p={[0, 3.02 * scale, 0]}
        top={0.09 * scale}
        bottom={0.09 * scale}
        h={0.12 * scale}
        color={GOLD}
        sides={12}
      />
    </group>
  );
}

function CourtyardTile({ w, d }: { w: number; d: number }) {
  const lines: React.ReactNode[] = [];
  const step = 0.7;
  for (let x = -w / 2; x <= w / 2; x += step) {
    lines.push(
      <Box key={`x${x}`} p={[x, 0.065, d / 2 + 2.0]} s={[0.012, 0.008, 5.8]} color="#d3cbbb" />,
    );
  }
  for (let z = d / 2 - 0.8; z <= d / 2 + 4.8; z += step) {
    lines.push(<Box key={`z${z}`} p={[0, 0.066, z]} s={[w + 5, 0.008, 0.012]} color="#d3cbbb" />);
  }
  return <>{lines}</>;
}

export function MasjidLuar({ a }: { a: Area }) {
  const { w, d, h } = a;
  const wallHeight = Math.max(h, 2.5);
  const bayCount = Math.max(5, Math.floor(w / 0.8));
  const bayWidth = w / bayCount;
  const sideCount = Math.max(3, Math.floor(d / 0.9));
  const sideStep = d / sideCount;
  const courtyardW = Math.max(w + 4.5, 9);
  const parasols = [-1.5, 0, 1.5].flatMap((row) =>
    [-1.5, 0, 1.5].map(
      (col) => [col * Math.min(w / 5, 1.55), d / 2 + 1.35 + (row + 1) * 1.55] as const,
    ),
  );
  const domeRadius = Math.min(w, d) * 0.115;

  return (
    <group position={[a.x, 0, a.z]}>
      {/* Main prayer hall: broad, low, pale stone mass with a flat roof and parapet. */}
      <Box p={[0, wallHeight / 2, 0]} s={[w, wallHeight, d]} color={MARBLE} />
      <Box p={[0, wallHeight + 0.07, 0]} s={[w + 0.28, 0.14, d + 0.28]} color={MARBLE_LIGHT} />
      <Box p={[0, wallHeight + 0.17, 0]} s={[w + 0.42, 0.08, d + 0.42]} color={GOLD} />

      {/* Repeated front and side arcades create the characteristic colonnaded facade. */}
      {Array.from({ length: bayCount + 1 }, (_, i) => (
        <ArcadeBay
          key={`front${i}`}
          x={-w / 2 + i * bayWidth + bayWidth / 2}
          z={d / 2 + 0.025}
          width={bayWidth * 0.9}
          height={wallHeight * 0.88}
        />
      ))}
      {Array.from({ length: sideCount + 1 }, (_, i) => (
        <React.Fragment key={`side${i}`}>
          <ArcadeBay
            x={-w / 2 - 0.025}
            z={-d / 2 + i * sideStep + sideStep / 2}
            width={sideStep * 0.9}
            height={wallHeight * 0.84}
            rotateY={Math.PI / 2}
          />
          <ArcadeBay
            x={w / 2 + 0.025}
            z={-d / 2 + i * sideStep + sideStep / 2}
            width={sideStep * 0.9}
            height={wallHeight * 0.84}
            rotateY={Math.PI / 2}
          />
        </React.Fragment>
      ))}

      {/* The Green Dome is a modest feature above the Prophet's Chamber, not a giant central roof. */}
      <Dome p={[w * 0.18, wallHeight + 0.18, -d * 0.12]} radius={domeRadius} color={GREEN} />
      <Dome
        p={[-w * 0.22, wallHeight + 0.18, -d * 0.12]}
        radius={domeRadius * 0.58}
        color={MARBLE_LIGHT}
      />

      {/* Minarets are slender vertical landmarks at the outer corners. */}
      <Minaret x={-w / 2 - 0.45} z={-d / 2 - 0.35} height={Math.max(5.6, wallHeight * 2.6)} />
      <Minaret x={w / 2 + 0.45} z={-d / 2 - 0.35} height={Math.max(5.6, wallHeight * 2.6)} />
      <Minaret x={-w / 2 - 0.45} z={d / 2 + 0.15} height={Math.max(5.6, wallHeight * 2.6)} />
      <Minaret x={w / 2 + 0.45} z={d / 2 + 0.15} height={Math.max(5.6, wallHeight * 2.6)} />

      {/* Broad pale marble courtyard and a regular grid of giant folding umbrellas. */}
      <Box p={[0, 0.035, d / 2 + 2.65]} s={[courtyardW, 0.07, 6.2]} color="#eeeae1" />
      <CourtyardTile w={courtyardW} d={d} />
      {parasols.map(([x, z], i) => (
        <Parasol key={i} x={x} z={z} scale={0.9} />
      ))}
    </group>
  );
}

export function MasjidDalam({ a }: { a: Area }) {
  const { w, d, h } = a;
  const height = Math.max(h, 2.7);
  const cols = Math.max(3, Math.floor(w / 1.35));
  const rows = Math.max(3, Math.floor(d / 1.35));
  const pillars = Array.from({ length: cols * rows }, (_, index) => {
    const col = index % cols;
    const row = Math.floor(index / cols);
    return [-w / 2 + (col + 0.5) * (w / cols), -d / 2 + (row + 0.5) * (d / rows)] as const;
  });

  return (
    <group position={[a.x, 0, a.z]}>
      {/* Open cutaway ceiling for the 3D tour, with warm marble floor. */}
      <Box p={[0, 0.04, 0]} s={[w, 0.08, d]} color={MARBLE_LIGHT} />
      {Array.from({ length: 7 }, (_, i) => (
        <Box
          key={`carpet${i}`}
          p={[0, 0.09, -d * 0.42 + i * (d * 0.14)]}
          s={[w - 0.3, 0.025, Math.max(0.32, d * 0.075)]}
          color={i % 2 ? "#8e3030" : "#9b3b39"}
        />
      ))}
      {/* Side and qibla walls; the front stays open so visitors can see inside. */}
      <Box p={[0, height / 2, -d / 2]} s={[w, height, 0.12]} color={MARBLE} />
      <Box p={[-w / 2, height / 2, 0]} s={[0.12, height, d]} color={MARBLE} />
      <Box p={[w / 2, height / 2, 0]} s={[0.12, height, d]} color={MARBLE} />

      {/* Rows of marble columns with gold-toned capitals. */}
      {pillars.map(([x, z], i) => (
        <group key={`pillar${i}`} position={[x, 0, z]}>
          <Column x={0} z={0} height={height * 0.88} radius={0.105} />
          <Cylinder
            p={[0, height * 0.88, 0]}
            top={0.2}
            bottom={0.18}
            h={0.16}
            color={GOLD}
            sides={12}
          />
        </group>
      ))}

      {/* Mihrab and minbar at the qibla wall. */}
      <Box p={[0, 0.85, -d / 2 + 0.075]} s={[1.15, 1.7, 0.04]} color={GREEN_DARK} />
      <mesh position={[0, 1.7, -d / 2 + 0.1]}>
        <torusGeometry args={[0.56, 0.055, 10, 32, Math.PI]} />
        <meshStandardMaterial color={GOLD} metalness={0.25} roughness={0.5} />
      </mesh>
      {Array.from({ length: 4 }, (_, i) => (
        <Box
          key={`step${i}`}
          p={[w * 0.23, 0.12 + i * 0.12, -d / 2 + 0.55 + i * 0.18]}
          s={[0.72, 0.22, 0.32]}
          color="#76543b"
        />
      ))}

      {/* Hanging lanterns, intentionally restrained rather than oversized chandeliers. */}
      {[-w * 0.28, 0, w * 0.28].flatMap((x) =>
        [-d * 0.24, d * 0.18].map((z, i) => (
          <group key={`lamp${x}${z}`} position={[x, height * 0.83, z]}>
            <Cylinder
              p={[0, -0.22, 0]}
              top={0.012}
              bottom={0.012}
              h={0.42}
              color={GOLD}
              sides={8}
            />
            <mesh position-y={-0.5}>
              <sphereGeometry args={[0.13, 12, 10]} />
              <meshStandardMaterial color="#f4d99b" emissive="#e5b95f" emissiveIntensity={0.35} />
            </mesh>
          </group>
        )),
      )}
    </group>
  );
}
