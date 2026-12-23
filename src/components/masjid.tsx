import React, { useMemo } from "react";
import * as THREE from "three";
import type { Area } from "@/lib/area";

type V3 = [number, number, number];

const STONE = "#d9c8aa";
const STONE_LIGHT = "#eee7d8";
const MARBLE = "#f3f0e8";
const GOLD = "#b99a5c";
const GOLD_LIGHT = "#d8bd7b";
const GREEN = "#155b3d";
const GREEN_DARK = "#0b3f2d";
const BRONZE = "#6a5037";
const DARK_RECESS = "#4c4034";

function Block({
  p,
  s,
  color,
  roughness = 0.82,
  metalness = 0,
}: {
  p: V3;
  s: V3;
  color: string;
  roughness?: number;
  metalness?: number;
}) {
  return (
    <mesh position={p} castShadow receiveShadow>
      <boxGeometry args={s} />
      <meshStandardMaterial color={color} roughness={roughness} metalness={metalness} />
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
  roughness = 0.72,
  metalness = 0,
}: {
  p: V3;
  top: number;
  bottom: number;
  h: number;
  color: string;
  sides?: number;
  roughness?: number;
  metalness?: number;
}) {
  return (
    <mesh position={p} castShadow receiveShadow>
      <cylinderGeometry args={[top, bottom, h, sides]} />
      <meshStandardMaterial color={color} roughness={roughness} metalness={metalness} />
    </mesh>
  );
}

function Beam({ a, b, radius, color }: { a: V3; b: V3; radius: number; color: string }) {
  const transform = useMemo(() => {
    const start = new THREE.Vector3(...a);
    const end = new THREE.Vector3(...b);
    const direction = end.clone().sub(start);
    const length = direction.length();
    const quaternion = new THREE.Quaternion().setFromUnitVectors(
      new THREE.Vector3(0, 1, 0),
      direction.normalize(),
    );
    return {
      midpoint: start.add(end).multiplyScalar(0.5),
      quaternion,
      length,
    };
  }, [a, b]);

  return (
    <mesh position={transform.midpoint} quaternion={transform.quaternion} castShadow>
      <cylinderGeometry args={[radius, radius, transform.length, 8]} />
      <meshStandardMaterial color={color} roughness={0.58} metalness={0.18} />
    </mesh>
  );
}

function ArchTrim({
  width,
  height,
  z = 0,
  color = MARBLE,
  thickness = 0.055,
}: {
  width: number;
  height: number;
  z?: number;
  color?: string;
  thickness?: number;
}) {
  const curve = useMemo(() => {
    const half = width / 2;
    return new THREE.CatmullRomCurve3([
      new THREE.Vector3(-half, height * 0.68, 0),
      new THREE.Vector3(-half * 0.97, height * 0.86, 0),
      new THREE.Vector3(-half * 0.72, height * 0.99, 0),
      new THREE.Vector3(-half * 0.34, height * 1.075, 0),
      new THREE.Vector3(0, height * 1.11, 0),
      new THREE.Vector3(half * 0.34, height * 1.075, 0),
      new THREE.Vector3(half * 0.72, height * 0.99, 0),
      new THREE.Vector3(half * 0.97, height * 0.86, 0),
      new THREE.Vector3(half, height * 0.68, 0),
    ]);
  }, [width, height]);

  return (
    <group position={[0, 0, z]}>
      <Block
        p={[-width / 2, height * 0.34, 0]}
        s={[thickness * 1.6, height * 0.68, thickness]}
        color={color}
      />
      <Block
        p={[width / 2, height * 0.34, 0]}
        s={[thickness * 1.6, height * 0.68, thickness]}
        color={color}
      />
      <mesh castShadow>
        <tubeGeometry args={[curve, 32, thickness, 8, false]} />
        <meshStandardMaterial color={color} roughness={0.66} />
      </mesh>
    </group>
  );
}

function Column({
  x,
  z,
  height,
  radius = 0.13,
  ornate = true,
}: {
  x: number;
  z: number;
  height: number;
  radius?: number;
  ornate?: boolean;
}) {
  return (
    <group position={[x, 0, z]}>
      <Block p={[0, 0.12, 0]} s={[radius * 3.3, 0.24, radius * 3.3]} color={STONE_LIGHT} />
      <Cylinder
        p={[0, 0.28, 0]}
        top={radius * 1.45}
        bottom={radius * 1.6}
        h={0.12}
        color={GOLD}
        sides={20}
        metalness={0.22}
      />
      <Cylinder
        p={[0, height * 0.49, 0]}
        top={radius * 0.94}
        bottom={radius * 1.1}
        h={height - 0.62}
        color={MARBLE}
        sides={24}
        roughness={0.32}
      />
      {ornate && (
        <>
          <Cylinder
            p={[0, height - 0.42, 0]}
            top={radius * 1.2}
            bottom={radius * 1.08}
            h={0.11}
            color={GOLD}
            sides={20}
            metalness={0.25}
          />
          <Cylinder
            p={[0, height - 0.27, 0]}
            top={radius * 1.7}
            bottom={radius * 1.55}
            h={0.2}
            color={STONE_LIGHT}
            sides={12}
          />
          <Cylinder
            p={[0, height - 0.14, 0]}
            top={radius * 1.82}
            bottom={radius * 1.82}
            h={0.07}
            color={GOLD}
            sides={20}
            metalness={0.25}
          />
        </>
      )}
    </group>
  );
}

function Grille({
  width,
  height,
  z,
  color = GOLD,
}: {
  width: number;
  height: number;
  z: number;
  color?: string;
}) {
  const verticals = Math.max(3, Math.floor(width / 0.12));
  const horizontals = Math.max(2, Math.floor(height / 0.14));
  return (
    <group>
      {Array.from({ length: verticals }, (_, i) => {
        const x = -width / 2 + (i / (verticals - 1)) * width;
        return (
          <Block key={`v${i}`} p={[x, height / 2, z]} s={[0.018, height, 0.025]} color={color} />
        );
      })}
      {Array.from({ length: horizontals }, (_, i) => {
        const y = (i / (horizontals - 1)) * height;
        return <Block key={`h${i}`} p={[0, y, z]} s={[width, 0.018, 0.03]} color={color} />;
      })}
      <Block p={[0, 0, z]} s={[width + 0.08, 0.055, 0.04]} color={GOLD_LIGHT} />
      <Block p={[0, height, z]} s={[width + 0.08, 0.055, 0.04]} color={GOLD_LIGHT} />
    </group>
  );
}

function FacadeBay({
  x,
  z,
  width,
  height,
  rotateY = 0,
  door = false,
}: {
  x: number;
  z: number;
  width: number;
  height: number;
  rotateY?: number;
  door?: boolean;
}) {
  const openingW = width * 0.62;
  const archH = height * 0.78;
  return (
    <group position={[x, 0, z]} rotation-y={rotateY}>
      <Block
        p={[0, height * 0.34, -0.07]}
        s={[width * 0.76, height * 0.68, 0.07]}
        color={DARK_RECESS}
      />
      <Block p={[0, 0.12, 0.015]} s={[width * 0.86, 0.2, 0.08]} color={STONE} />
      <Column
        x={-width * 0.44}
        z={0.05}
        height={height * 0.98}
        radius={Math.max(0.055, width * 0.047)}
      />
      <Column
        x={width * 0.44}
        z={0.05}
        height={height * 0.98}
        radius={Math.max(0.055, width * 0.047)}
      />
      <ArchTrim
        width={width * 0.9}
        height={archH}
        z={0.11}
        color={MARBLE}
        thickness={Math.max(0.035, width * 0.045)}
      />
      <ArchTrim
        width={width * 0.76}
        height={archH * 0.98}
        z={0.135}
        color={GOLD}
        thickness={Math.max(0.012, width * 0.012)}
      />
      {door ? (
        <group position={[0, 0.9, 0.12]}>
          <Block
            p={[-openingW * 0.24, 0, 0]}
            s={[openingW * 0.47, 1.55, 0.08]}
            color="#493626"
            roughness={0.55}
          />
          <Block
            p={[openingW * 0.24, 0, 0]}
            s={[openingW * 0.47, 1.55, 0.08]}
            color="#5c422d"
            roughness={0.55}
          />
          {[-1, 1].map((side) => (
            <React.Fragment key={side}>
              <Block
                p={[side * openingW * 0.24, 0, 0.055]}
                s={[openingW * 0.36, 0.055, 0.025]}
                color={GOLD}
              />
              <Block
                p={[side * openingW * 0.24, 0.43, 0.055]}
                s={[openingW * 0.36, 0.035, 0.025]}
                color={GOLD}
              />
              <Cylinder
                p={[side * openingW * 0.06, 0.02, 0.105]}
                top={0.018}
                bottom={0.018}
                h={0.12}
                color={GOLD_LIGHT}
                sides={10}
                metalness={0.65}
              />
            </React.Fragment>
          ))}
        </group>
      ) : (
        <>
          <Block
            p={[0, height * 0.31, 0.12]}
            s={[openingW, height * 0.55, 0.045]}
            color="#d5c6ad"
          />
          <Grille width={openingW * 0.84} height={height * 0.46} z={0.16} />
        </>
      )}
      <Block p={[0, height * 0.98, 0.08]} s={[width * 1.04, 0.075, 0.18]} color={GOLD} />
      <Block p={[0, height * 1.035, 0.08]} s={[width * 0.96, 0.045, 0.16]} color={STONE_LIGHT} />
    </group>
  );
}

function Dome({
  p,
  radius,
  color = GREEN,
  ribs = true,
}: {
  p: V3;
  radius: number;
  color?: string;
  ribs?: boolean;
}) {
  const profile = useMemo(
    () => [
      new THREE.Vector2(0, 0),
      new THREE.Vector2(radius * 0.82, radius * 0.03),
      new THREE.Vector2(radius, radius * 0.2),
      new THREE.Vector2(radius * 0.91, radius * 0.52),
      new THREE.Vector2(radius * 0.68, radius * 0.82),
      new THREE.Vector2(radius * 0.36, radius * 1.04),
      new THREE.Vector2(0, radius * 1.15),
    ],
    [radius],
  );

  const ribCurves = useMemo(() => {
    return Array.from({ length: 12 }, (_, i) => {
      const angle = (i / 12) * Math.PI * 2;
      const pts = [
        [radius * 0.9, radius * 0.12],
        [radius * 0.97, radius * 0.27],
        [radius * 0.87, radius * 0.53],
        [radius * 0.63, radius * 0.82],
        [radius * 0.34, radius * 1.04],
        [0, radius * 1.15],
      ].map(([r, y]) => new THREE.Vector3(Math.sin(angle) * r, y, Math.cos(angle) * r));
      return new THREE.CatmullRomCurve3(pts);
    });
  }, [radius]);

  return (
    <group position={p}>
      <Cylinder
        p={[0, 0.08, 0]}
        top={radius * 0.9}
        bottom={radius * 1.08}
        h={0.16}
        color={STONE_LIGHT}
        sides={32}
      />
      <Cylinder
        p={[0, radius * 0.24, 0]}
        top={radius * 0.91}
        bottom={radius * 0.91}
        h={radius * 0.34}
        color={color === GREEN ? GREEN_DARK : STONE}
        sides={16}
      />
      {Array.from({ length: 8 }, (_, i) => (
        <group key={`win${i}`} rotation-y={(i / 8) * Math.PI * 2}>
          <Block
            p={[0, radius * 0.24, radius * 0.91]}
            s={[radius * 0.16, radius * 0.2, 0.025]}
            color={color === GREEN ? "#315e49" : "#827760"}
          />
        </group>
      ))}
      <mesh position-y={radius * 0.36} castShadow receiveShadow>
        <latheGeometry args={[profile, 48]} />
        <meshStandardMaterial color={color} roughness={0.44} metalness={0.08} />
      </mesh>
      {ribs &&
        ribCurves.map((curve, i) => (
          <mesh key={`rib${i}`}>
            <tubeGeometry args={[curve, 24, Math.max(0.008, radius * 0.009), 5, false]} />
            <meshStandardMaterial
              color={color === GREEN ? "#39745a" : "#c7bda8"}
              roughness={0.52}
            />
          </mesh>
        ))}
      <Cylinder
        p={[0, radius * 1.53, 0]}
        top={0.025}
        bottom={0.08}
        h={radius * 0.22}
        color={GOLD}
        sides={12}
        metalness={0.48}
      />
      <mesh position-y={radius * 1.68}>
        <sphereGeometry args={[radius * 0.045, 12, 8]} />
        <meshStandardMaterial color={GOLD_LIGHT} metalness={0.72} roughness={0.22} />
      </mesh>
      <mesh position={[0, radius * 1.82, 0]} rotation-z={Math.PI / 2}>
        <torusGeometry args={[radius * 0.075, radius * 0.012, 8, 24]} />
        <meshStandardMaterial color={GOLD} metalness={0.65} roughness={0.28} />
      </mesh>
    </group>
  );
}

function MinaretGallery({ y, radius }: { y: number; radius: number }) {
  return (
    <group position-y={y}>
      <Cylinder
        p={[0, 0, 0]}
        top={radius * 1.34}
        bottom={radius * 1.52}
        h={0.16}
        color={STONE_LIGHT}
        sides={16}
      />
      <Cylinder
        p={[0, 0.105, 0]}
        top={radius * 1.58}
        bottom={radius * 1.58}
        h={0.055}
        color={GOLD}
        sides={20}
        metalness={0.35}
      />
      <Cylinder
        p={[0, 0.2, 0]}
        top={radius * 1.42}
        bottom={radius * 1.42}
        h={0.07}
        color={STONE_LIGHT}
        sides={16}
      />
      {Array.from({ length: 12 }, (_, i) => {
        const angle = (i / 12) * Math.PI * 2;
        return (
          <Cylinder
            key={i}
            p={[Math.cos(angle) * radius * 1.37, 0.36, Math.sin(angle) * radius * 1.37]}
            top={0.018}
            bottom={0.022}
            h={0.28}
            color={GOLD}
            sides={8}
          />
        );
      })}
      <Cylinder
        p={[0, 0.5, 0]}
        top={radius * 1.52}
        bottom={radius * 1.52}
        h={0.06}
        color={GOLD}
        sides={20}
        metalness={0.3}
      />
    </group>
  );
}

function Minaret({ x, z, height }: { x: number; z: number; height: number }) {
  const r = Math.max(0.16, height * 0.035);
  const lowerY = height * 0.27;
  const middleY = height * 0.57;
  const upperY = height * 0.81;
  return (
    <group position={[x, 0, z]}>
      <Block p={[0, 0.32, 0]} s={[r * 3.3, 0.64, r * 3.3]} color={STONE_LIGHT} />
      <Block p={[0, 0.68, 0]} s={[r * 2.7, 0.08, r * 2.7]} color={GOLD} />
      <Cylinder
        p={[0, lowerY * 0.5 + 0.72, 0]}
        top={r * 0.72}
        bottom={r * 1.25}
        h={lowerY - 0.1}
        color={STONE_LIGHT}
        sides={12}
      />
      <MinaretGallery y={lowerY + 0.66} radius={r} />
      <Cylinder
        p={[0, (lowerY + middleY) / 2 + 0.9, 0]}
        top={r * 0.62}
        bottom={r * 0.78}
        h={middleY - lowerY - 0.1}
        color={STONE_LIGHT}
        sides={12}
      />
      <Cylinder
        p={[0, middleY + 0.55, 0]}
        top={r * 0.9}
        bottom={r * 0.9}
        h={0.14}
        color={GOLD}
        sides={12}
      />
      <MinaretGallery y={middleY + 0.66} radius={r * 0.83} />
      <Cylinder
        p={[0, (middleY + upperY) / 2 + 1.2, 0]}
        top={r * 0.38}
        bottom={r * 0.62}
        h={upperY - middleY - 0.08}
        color={STONE_LIGHT}
        sides={12}
      />
      <Cylinder
        p={[0, upperY + 1.1, 0]}
        top={r * 0.6}
        bottom={r * 0.8}
        h={0.15}
        color={GOLD}
        sides={12}
      />
      <mesh position-y={height * 0.91 + 0.72} castShadow>
        <coneGeometry args={[r * 1.05, height * 0.12, 12]} />
        <meshStandardMaterial color={GREEN_DARK} roughness={0.5} />
      </mesh>
      <Cylinder
        p={[0, height * 0.98 + 0.72, 0]}
        top={0.018}
        bottom={0.035}
        h={height * 0.08}
        color={GOLD}
        sides={10}
        metalness={0.55}
      />
      <mesh position-y={height * 1.03 + 0.72}>
        <sphereGeometry args={[0.055, 12, 8]} />
        <meshStandardMaterial color={GOLD_LIGHT} metalness={0.72} roughness={0.25} />
      </mesh>
      {/* Subtle vertical inset panels give the shaft more scale and craftsmanship. */}
      {Array.from({ length: 8 }, (_, i) => (
        <group key={`panel${i}`} rotation-y={(i / 8) * Math.PI * 2}>
          <Block
            p={[0, lowerY * 0.55 + 0.72, r * 0.78]}
            s={[r * 0.13, lowerY * 0.55, 0.016]}
            color="#c4b28f"
          />
        </group>
      ))}
    </group>
  );
}

function Canopy({ size }: { size: number }) {
  const geometry = useMemo(() => {
    const segments = 14;
    const positions: number[] = [];
    const indices: number[] = [];
    for (let row = 0; row <= segments; row++) {
      for (let col = 0; col <= segments; col++) {
        const u = (col / segments) * 2 - 1;
        const v = (row / segments) * 2 - 1;
        const r = Math.min(1, Math.sqrt(u * u + v * v));
        const edgeDrop = 0.13 * r;
        const crown = 0.16 * (1 - r);
        const gentleWave = 0.025 * Math.cos(u * Math.PI * 2) * Math.cos(v * Math.PI * 2);
        positions.push((u * size) / 2, crown - edgeDrop + gentleWave, (v * size) / 2);
      }
    }
    for (let row = 0; row < segments; row++) {
      for (let col = 0; col < segments; col++) {
        const a = row * (segments + 1) + col;
        const b = a + 1;
        const c = a + segments + 1;
        const d = c + 1;
        indices.push(a, c, b, b, c, d);
      }
    }
    const g = new THREE.BufferGeometry();
    g.setAttribute("position", new THREE.Float32BufferAttribute(positions, 3));
    g.setIndex(indices);
    g.computeVertexNormals();
    return g;
  }, [size]);

  return (
    <mesh geometry={geometry} castShadow receiveShadow>
      <meshStandardMaterial color="#f5f0e3" roughness={0.78} side={THREE.DoubleSide} />
    </mesh>
  );
}

function Parasol({ x, z, size }: { x: number; z: number; size: number }) {
  const poleH = size * 1.55;
  const canopyY = poleH + 0.18;
  return (
    <group position={[x, 0, z]}>
      <Block p={[0, 0.12, 0]} s={[0.62, 0.24, 0.62]} color={STONE_LIGHT} />
      <Block p={[0, 0.28, 0]} s={[0.48, 0.08, 0.48]} color={GOLD} />
      <Cylinder
        p={[0, poleH / 2 + 0.34, 0]}
        top={0.075}
        bottom={0.13}
        h={poleH}
        color={MARBLE}
        sides={12}
      />
      <Cylinder
        p={[0, poleH + 0.32, 0]}
        top={0.18}
        bottom={0.28}
        h={0.28}
        color={GOLD}
        sides={8}
        metalness={0.3}
      />
      <Cylinder
        p={[0, poleH + 0.5, 0]}
        top={0.11}
        bottom={0.18}
        h={0.12}
        color={STONE_LIGHT}
        sides={8}
      />
      <group position={[0, canopyY, 0]}>
        <Canopy size={size} />
        {Array.from({ length: 8 }, (_, i) => {
          const angle = (i / 8) * Math.PI * 2;
          const edgeX = Math.cos(angle) * size * 0.49;
          const edgeZ = Math.sin(angle) * size * 0.49;
          return (
            <Beam key={i} a={[0, 0.14, 0]} b={[edgeX, -0.06, edgeZ]} radius={0.018} color={GOLD} />
          );
        })}
      </group>
      <Cylinder
        p={[0, canopyY + 0.07, 0]}
        top={0.035}
        bottom={0.09}
        h={0.22}
        color={GOLD}
        sides={10}
      />
    </group>
  );
}

function CourtyardLamp({ x, z, scale = 1 }: { x: number; z: number; scale?: number }) {
  return (
    <group position={[x, 0, z]} scale={scale}>
      <Block p={[0, 0.16, 0]} s={[0.42, 0.32, 0.42]} color={STONE_LIGHT} />
      <Cylinder p={[0, 1.0, 0]} top={0.085} bottom={0.12} h={1.45} color={STONE} sides={8} />
      <Cylinder
        p={[0, 1.72, 0]}
        top={0.18}
        bottom={0.12}
        h={0.18}
        color={GOLD}
        sides={8}
        metalness={0.4}
      />
      <Block p={[0, 2.02, 0]} s={[0.48, 0.56, 0.48]} color={GOLD} metalness={0.55} />
      <Block p={[0, 2.02, 0.25]} s={[0.25, 0.34, 0.018]} color="#f0d99b" roughness={0.25} />
      <Block p={[0, 2.02, -0.25]} s={[0.25, 0.34, 0.018]} color="#f0d99b" roughness={0.25} />
      <Block p={[0.25, 2.02, 0]} s={[0.018, 0.34, 0.25]} color="#f0d99b" roughness={0.25} />
      <Block p={[-0.25, 2.02, 0]} s={[0.018, 0.34, 0.25]} color="#f0d99b" roughness={0.25} />
      <mesh position-y={2.02}>
        <boxGeometry args={[0.28, 0.36, 0.28]} />
        <meshStandardMaterial
          color="#f5d996"
          emissive="#d7a94a"
          emissiveIntensity={0.5}
          transparent
          opacity={0.82}
        />
      </mesh>
      <mesh position-y={2.42}>
        <coneGeometry args={[0.28, 0.28, 4]} />
        <meshStandardMaterial color={GOLD} metalness={0.58} roughness={0.3} />
      </mesh>
      <mesh position-y={2.62}>
        <sphereGeometry args={[0.045, 10, 8]} />
        <meshStandardMaterial color={GOLD_LIGHT} metalness={0.72} />
      </mesh>
    </group>
  );
}

function CourtyardTiles({ width, depth }: { width: number; depth: number }) {
  const lines: React.ReactNode[] = [];
  const step = 0.72;
  for (let x = -width / 2; x <= width / 2; x += step) {
    lines.push(
      <Block
        key={`x${x.toFixed(2)}`}
        p={[x, 0.064, 0]}
        s={[0.009, 0.008, depth]}
        color="#d2cdc2"
      />,
    );
  }
  for (let z = -depth / 2; z <= depth / 2; z += step) {
    lines.push(
      <Block
        key={`z${z.toFixed(2)}`}
        p={[0, 0.065, z]}
        s={[width, 0.008, 0.009]}
        color="#d2cdc2"
      />,
    );
  }
  return <>{lines}</>;
}

function Visitor({
  x,
  z,
  color,
  scale = 1,
}: {
  x: number;
  z: number;
  color: string;
  scale?: number;
}) {
  return (
    <group position={[x, 0, z]} scale={scale}>
      <mesh position-y={0.47} castShadow>
        <cylinderGeometry args={[0.13, 0.2, 0.82, 8]} />
        <meshStandardMaterial color={color} roughness={0.9} />
      </mesh>
      <mesh position-y={0.98} castShadow>
        <sphereGeometry args={[0.105, 12, 10]} />
        <meshStandardMaterial color="#b98d6b" roughness={0.9} />
      </mesh>
      <mesh position-y={1.08}>
        <sphereGeometry args={[0.11, 12, 8, 0, Math.PI * 2, 0, Math.PI * 0.45]} />
        <meshStandardMaterial
          color={color === "#f4f0e7" ? "#f4f0e7" : "#292724"}
          roughness={0.95}
        />
      </mesh>
    </group>
  );
}

function RoofDomeArray({ w, d, y }: { w: number; d: number; y: number }) {
  const items = useMemo(() => {
    const result: V3[] = [];
    const cols = 6;
    const rows = 4;
    for (let row = 0; row < rows; row++) {
      for (let col = 0; col < cols; col++) {
        const x = -w * 0.39 + (col / (cols - 1)) * w * 0.78;
        const z = -d * 0.34 + (row / (rows - 1)) * d * 0.68;
        result.push([x, y, z]);
      }
    }
    return result;
  }, [w, d, y]);

  return (
    <>
      {items.map(([x, yy, z], i) => (
        <Dome
          key={`roofdome${i}`}
          p={[x, yy, z]}
          radius={Math.min(w, d) * 0.025}
          color="#ded8c9"
          ribs={false}
        />
      ))}
    </>
  );
}

export function MasjidLuar({ a }: { a: Area }) {
  const { w, d, h } = a;
  const wallHeight = Math.max(h, 3.2);
  const facadeH = wallHeight * 0.9;
  const frontBays = Math.min(18, Math.max(7, Math.round(w / 0.9)));
  const sideBays = Math.min(12, Math.max(4, Math.round(d / 0.95)));
  const frontStep = w / frontBays;
  const sideStep = d / sideBays;
  const courtyardWidth = Math.max(w + 5.2, 9.5);
  const canopySize = Math.min(2.35, Math.max(1.45, Math.min(w, d) * 0.16));
  const canopyGap = canopySize * 1.18;
  const courtyardDepth = canopyGap * 3.7;
  const courtyardZ = d / 2 + courtyardDepth / 2 - 0.28;
  const greenRadius = Math.min(w, d) * 0.105;
  const minaretHeight = Math.max(8.5, wallHeight * 2.85);
  const parasolColumns = Math.min(9, Math.max(3, Math.floor(courtyardWidth / (canopyGap * 1.2))));
  const parasolRows = 3;
  const canopyPositions: V3[] = [];
  for (let row = 0; row < parasolRows; row++) {
    for (let col = 0; col < parasolColumns; col++) {
      canopyPositions.push([
        (col - (parasolColumns - 1) / 2) * canopyGap,
        0,
        d / 2 + 0.5 + row * canopyGap,
      ]);
    }
  }

  return (
    <group position={[a.x, 0, a.z]}>
      {/* The mosque mass is intentionally broad and horizontal, with a deep stone plinth. */}
      <Block p={[0, 0.22, 0]} s={[w + 0.65, 0.44, d + 0.65]} color={STONE} />
      <Block p={[0, wallHeight / 2 + 0.34, 0]} s={[w, wallHeight, d]} color={STONE} />
      <Block p={[0, wallHeight + 0.41, 0]} s={[w + 0.24, 0.18, d + 0.24]} color={STONE_LIGHT} />
      <Block p={[0, wallHeight + 0.53, 0]} s={[w + 0.42, 0.07, d + 0.42]} color={GOLD} />
      <Block p={[0, wallHeight + 0.62, 0]} s={[w + 0.31, 0.09, d + 0.31]} color={MARBLE} />

      {/* Repeated pointed-arch bays, stone pilasters and bronze latticework. */}
      {Array.from({ length: frontBays }, (_, i) => (
        <FacadeBay
          key={`front${i}`}
          x={-w / 2 + frontStep * (i + 0.5)}
          z={d / 2 + 0.09}
          width={frontStep * 0.94}
          height={facadeH}
          door={i === Math.floor(frontBays / 2)}
        />
      ))}
      {Array.from({ length: sideBays }, (_, i) => (
        <React.Fragment key={`side${i}`}>
          <FacadeBay
            x={-w / 2 - 0.08}
            z={-d / 2 + sideStep * (i + 0.5)}
            width={sideStep * 0.94}
            height={facadeH * 0.94}
            rotateY={Math.PI / 2}
          />
          <FacadeBay
            x={w / 2 + 0.08}
            z={-d / 2 + sideStep * (i + 0.5)}
            width={sideStep * 0.94}
            height={facadeH * 0.94}
            rotateY={Math.PI / 2}
          />
        </React.Fragment>
      ))}

      {/* Fine cornice bands and parapet rhythm along the roof line. */}
      <Block
        p={[0, wallHeight * 0.83 + 0.34, d / 2 + 0.12]}
        s={[w + 0.25, 0.1, 0.22]}
        color={GOLD}
      />
      <Block
        p={[0, wallHeight * 0.86 + 0.34, d / 2 + 0.12]}
        s={[w + 0.18, 0.07, 0.18]}
        color={STONE_LIGHT}
      />
      {Array.from({ length: Math.max(8, Math.floor(w / 0.55)) }, (_, i) => (
        <group
          key={`medallion${i}`}
          position={[
            -w / 2 + (i + 0.5) * (w / Math.max(8, Math.floor(w / 0.55))),
            wallHeight + 0.49,
            d / 2 + 0.245,
          ]}
        >
          <mesh rotation-z={Math.PI / 4}>
            <boxGeometry args={[0.09, 0.09, 0.025]} />
            <meshStandardMaterial color={GOLD} metalness={0.28} roughness={0.48} />
          </mesh>
        </group>
      ))}

      {/* Twenty-four small roof domes echo the repeated roof pavilions of the complex. */}
      <RoofDomeArray w={w} d={d} y={wallHeight + 0.66} />

      {/* The Green Dome is offset over the historic prayer-hall section. */}
      <Dome p={[-w * 0.24, wallHeight + 0.64, -d * 0.2]} radius={greenRadius} color={GREEN} />
      <Dome
        p={[-w * 0.24 + greenRadius * 2.55, wallHeight + 0.64, -d * 0.2]}
        radius={greenRadius * 0.72}
        color="#d6d0c2"
        ribs={false}
      />

      {/* Six ornamental minarets create a more convincing skyline than simple corner spires. */}
      <Minaret x={-w / 2 - 0.42} z={-d / 2 - 0.32} height={minaretHeight} />
      <Minaret x={w / 2 + 0.42} z={-d / 2 - 0.32} height={minaretHeight} />
      <Minaret x={-w / 2 - 0.42} z={d / 2 + 0.3} height={minaretHeight} />
      <Minaret x={w / 2 + 0.42} z={d / 2 + 0.3} height={minaretHeight} />
      <Minaret x={-w * 0.32} z={-d / 2 - 0.42} height={minaretHeight * 0.92} />
      <Minaret x={w * 0.32} z={-d / 2 - 0.42} height={minaretHeight * 0.92} />

      {/* Courtyard slab in pale polished stone, with fine joints and soft reflections. */}
      <Block
        p={[0, 0.035, courtyardZ]}
        s={[courtyardWidth, 0.07, courtyardDepth]}
        color="#e9e6df"
        roughness={0.3}
      />
      <group position={[0, 0, courtyardZ]}>
        <CourtyardTiles width={courtyardWidth} depth={courtyardDepth} />
      </group>

      {/* Three-by-three parasols with curved fabric, ribs, ornamental hubs and stone columns. */}
      {canopyPositions.map(([x, , z], i) => (
        <Parasol key={`parasol${i}`} x={x} z={z} size={canopySize} />
      ))}

      {/* Courtyard lanterns frame the prayer approach. */}
      <CourtyardLamp x={-courtyardWidth * 0.43} z={d / 2 + 1.1} scale={0.9} />
      <CourtyardLamp x={courtyardWidth * 0.43} z={d / 2 + 1.1} scale={0.9} />
      <CourtyardLamp x={-courtyardWidth * 0.43} z={d / 2 + courtyardDepth - 0.9} scale={0.9} />
      <CourtyardLamp x={courtyardWidth * 0.43} z={d / 2 + courtyardDepth - 0.9} scale={0.9} />

      {/* Small human silhouettes add scale without competing with the architecture. */}
      <Visitor
        x={-courtyardWidth * 0.2}
        z={d / 2 + courtyardDepth * 0.22}
        color="#f4f0e7"
        scale={0.72}
      />
      <Visitor
        x={courtyardWidth * 0.18}
        z={d / 2 + courtyardDepth * 0.26}
        color="#242321"
        scale={0.7}
      />
      <Visitor
        x={-courtyardWidth * 0.05}
        z={d / 2 + courtyardDepth * 0.56}
        color="#f4f0e7"
        scale={0.74}
      />
      <Visitor
        x={courtyardWidth * 0.3}
        z={d / 2 + courtyardDepth * 0.72}
        color="#d7c7ae"
        scale={0.68}
      />
      <Visitor
        x={-courtyardWidth * 0.34}
        z={d / 2 + courtyardDepth * 0.76}
        color="#f4f0e7"
        scale={0.7}
      />
    </group>
  );
}

function InteriorLamp({ x, z, y }: { x: number; z: number; y: number }) {
  return (
    <group position={[x, y, z]}>
      <Cylinder p={[0, -0.2, 0]} top={0.018} bottom={0.018} h={0.4} color={GOLD} sides={8} />
      <Cylinder
        p={[0, -0.48, 0]}
        top={0.18}
        bottom={0.12}
        h={0.28}
        color={GOLD}
        sides={8}
        metalness={0.35}
      />
      <mesh position-y={-0.63}>
        <octahedronGeometry args={[0.17, 1]} />
        <meshStandardMaterial
          color="#f5dfac"
          emissive="#d9a64c"
          emissiveIntensity={0.42}
          roughness={0.3}
        />
      </mesh>
      <Cylinder p={[0, -0.82, 0]} top={0.11} bottom={0.025} h={0.14} color={GOLD} sides={8} />
    </group>
  );
}

function CarpetRow({
  width,
  z,
  color,
  index,
}: {
  width: number;
  z: number;
  color: string;
  index: number;
}) {
  const motifs = Math.max(5, Math.floor(width / 0.42));
  return (
    <group>
      <Block p={[0, 0.095, z]} s={[width, 0.035, 0.76]} color={color} roughness={0.96} />
      <Block p={[0, 0.116, z - 0.34]} s={[width * 0.98, 0.012, 0.018]} color={GOLD} />
      <Block p={[0, 0.116, z + 0.34]} s={[width * 0.98, 0.012, 0.018]} color={GOLD} />
      {Array.from({ length: motifs }, (_, i) => {
        const x = -width / 2 + ((i + 0.5) / motifs) * width;
        return (
          <mesh key={`motif${index}-${i}`} position={[x, 0.12, z]} rotation-y={Math.PI / 4}>
            <boxGeometry args={[0.11, 0.012, 0.11]} />
            <meshStandardMaterial color={index % 2 ? "#cda96d" : "#ddc38e"} roughness={0.72} />
          </mesh>
        );
      })}
    </group>
  );
}

export function MasjidDalam({ a }: { a: Area }) {
  const { w, d, h } = a;
  const height = Math.max(h, 3.6);
  const cols = Math.min(8, Math.max(3, Math.floor(w / 1.65)));
  const rows = Math.min(7, Math.max(3, Math.floor(d / 1.7)));
  const pillarPositions = useMemo(() => {
    const result: V3[] = [];
    for (let row = 0; row < rows; row++) {
      for (let col = 0; col < cols; col++) {
        const x = -w / 2 + ((col + 0.5) / cols) * w;
        const z = -d / 2 + ((row + 0.5) / rows) * d;
        result.push([x, 0, z]);
      }
    }
    return result;
  }, [cols, rows, w, d]);
  const carpetRows = Math.min(14, Math.max(6, Math.floor(d / 0.8)));

  return (
    <group position={[a.x, 0, a.z]}>
      {/* Polished marble base and individual carpet rows with fine woven borders. */}
      <Block p={[0, 0.04, 0]} s={[w, 0.08, d]} color={MARBLE} roughness={0.42} />
      {Array.from({ length: carpetRows }, (_, i) => (
        <CarpetRow
          key={`carpet${i}`}
          width={w - 0.42}
          z={-d / 2 + 0.52 + (i / Math.max(1, carpetRows - 1)) * (d - 1.04)}
          color={i % 2 ? "#792a30" : "#8b3035"}
          index={i}
        />
      ))}

      {/* Three walls form a deliberate cutaway; the entrance side remains open to the camera. */}
      <Block p={[0, height / 2, -d / 2]} s={[w, height, 0.16]} color={STONE_LIGHT} />
      <Block p={[-w / 2, height / 2, 0]} s={[0.16, height, d]} color={STONE_LIGHT} />
      <Block p={[w / 2, height / 2, 0]} s={[0.16, height, d]} color={STONE_LIGHT} />
      <Block p={[0, height * 0.9, -d / 2 + 0.12]} s={[w, 0.18, 0.24]} color={GOLD} />

      {/* Repeated rear-wall arches and recessed geometric panels. */}
      {Array.from({ length: Math.max(4, Math.floor(w / 1.2)) }, (_, i) => {
        const count = Math.max(4, Math.floor(w / 1.2));
        const step = w / count;
        return (
          <group key={`backarch${i}`} position={[-w / 2 + step * (i + 0.5), 0.22, -d / 2 + 0.1]}>
            <Block
              p={[0, height * 0.42, 0.11]}
              s={[step * 0.72, height * 0.76, 0.05]}
              color="#6b5945"
            />
            <ArchTrim
              width={step * 0.8}
              height={height * 0.72}
              z={0.16}
              color={MARBLE}
              thickness={0.045}
            />
            <Grille width={step * 0.52} height={height * 0.4} z={0.19} color={GOLD_LIGHT} />
          </group>
        );
      })}

      {/* Marble pillars, brass capitals and small ventilation grilles at the bases. */}
      {pillarPositions.map(([x, , z], i) => (
        <group key={`interiorpillar${i}`} position={[x, 0, z]}>
          <Column x={0} z={0} height={height * 0.88} radius={0.13} />
          <Cylinder
            p={[0, 0.42, 0]}
            top={0.17}
            bottom={0.17}
            h={0.06}
            color={GOLD}
            sides={20}
            metalness={0.25}
          />
          {Array.from({ length: 8 }, (_, k) => (
            <Block
              key={`vent${k}`}
              p={[
                Math.cos((k / 8) * Math.PI * 2) * 0.15,
                0.43,
                Math.sin((k / 8) * Math.PI * 2) * 0.15,
              ]}
              s={[0.025, 0.12, 0.025]}
              color={BRONZE}
            />
          ))}
          <Cylinder
            p={[0, height * 0.89, 0]}
            top={0.23}
            bottom={0.2}
            h={0.18}
            color={GOLD}
            sides={12}
          />
        </group>
      ))}

      {/* Qibla niche and minbar are restrained focal details on the rear wall. */}
      <group position={[0, 0, -d / 2 + 0.22]}>
        <Block p={[0, 1.15, 0.12]} s={[1.45, 2.3, 0.12]} color={GREEN_DARK} />
        <ArchTrim width={1.25} height={2.2} z={0.21} color={GOLD} thickness={0.055} />
        <Block p={[0, 1.14, 0.24]} s={[0.78, 1.54, 0.035]} color="#174c38" />
        <Cylinder p={[0, 1.95, 0.28]} top={0.055} bottom={0.055} h={0.08} color={GOLD} sides={12} />
        <Block p={[w * 0.22, 0.35, 0.16]} s={[0.86, 0.35, 0.52]} color={BRONZE} />
        <Block p={[w * 0.22, 0.58, 0.22]} s={[0.72, 0.12, 0.42]} color={GOLD} />
        <Block p={[w * 0.22, 0.78, 0.28]} s={[0.58, 0.28, 0.34]} color={BRONZE} />
        <Block p={[w * 0.22, 0.96, 0.32]} s={[0.44, 0.08, 0.27]} color={GOLD} />
      </group>

      {/* Warm pendant lanterns and a subtle ceiling cornice make the cutaway interior inviting. */}
      {[-w * 0.3, 0, w * 0.3].flatMap((x) =>
        [-d * 0.25, d * 0.22].map((z, i) => (
          <InteriorLamp key={`pendant${x}${z}${i}`} x={x} z={z} y={height * 0.84} />
        )),
      )}
      <Block p={[0, height * 0.93, 0]} s={[w, 0.12, d]} color={STONE_LIGHT} />
      {Array.from({ length: 5 }, (_, i) => (
        <Block
          key={`ceilingrib${i}`}
          p={[0, height * 0.925, -d / 2 + (i + 0.5) * (d / 5)]}
          s={[w, 0.035, 0.08]}
          color={GOLD}
        />
      ))}
    </group>
  );
}
