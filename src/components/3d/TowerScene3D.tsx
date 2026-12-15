"use client";

import React, {
  memo,
  Suspense,
  useCallback,
  useEffect,
  useMemo,
  useRef,
  useState,
} from "react";
import { Canvas, useFrame, useThree } from "@react-three/fiber";
import { ContactShadows, OrbitControls } from "@react-three/drei";
import * as THREE from "three";
import type { OrbitControls as OrbitControlsImpl } from "three-stdlib";
import { formatCompactCurrency } from "@/lib/format";
import type { UnitItem, UnitStatus } from "@/types/inventory";

export interface TowerScene3DProps {
  towerName: string;
  towerCode: string;
  units: UnitItem[];
  selectedFloor: number | null;
  selectedUnitId: string | null;
  zoomCommand?: { id: number; factor: number } | null;
  resetTrigger?: number;
  onSelectFloor: (floor: number | null) => void;
  onSelectUnit: (unit: UnitItem) => void;
}

const FLOOR_STEP = 0.96;
const SLAB_HEIGHT = 0.11;
const UNIT_HEIGHT = 0.77;
const BASE_Y = 0.92;

const STATUS_COLORS: Record<
  UnitStatus,
  {
    base: string;
    emissive: string;
    badgeClass: string;
    label: string;
  }
> = {
  AVAILABLE: {
    base: "#16866A",
    emissive: "#0f5e4a",
    badgeClass: "border-[#16866A]/35 bg-[#16866A]/20 text-emerald-300",
    label: "Available",
  },
  ON_HOLD: {
    base: "#E8AC42",
    emissive: "#a16b0b",
    badgeClass: "border-[#E8AC42]/40 bg-[#E8AC42]/20 text-amber-300",
    label: "On Hold",
  },
  BOOKED: {
    base: "#F07859",
    emissive: "#b84528",
    badgeClass: "border-[#F07859]/35 bg-[#F07859]/20 text-[#F69B84]",
    label: "Booked",
  },
};

// Shared dark architectural materials to minimize GPU state changes & draw overhead
const ARCHITECTURAL_MATERIALS = {
  plazaGround: new THREE.MeshStandardMaterial({
    color: "#090b10",
    roughness: 0.94,
    metalness: 0.04,
  }),
  courtyardBorder: new THREE.MeshStandardMaterial({
    color: "#131722",
    roughness: 0.85,
  }),
  travertinePaving: new THREE.MeshStandardMaterial({
    color: "#1b202e",
    roughness: 0.74,
    metalness: 0.08,
  }),
  entranceWalkway: new THREE.MeshStandardMaterial({
    color: "#293246",
    roughness: 0.68,
    metalness: 0.12,
  }),
  planterLawn: new THREE.MeshStandardMaterial({
    color: "#1f3a2e",
    roughness: 0.9,
  }),
  treeTrunk: new THREE.MeshStandardMaterial({
    color: "#3f3730",
    roughness: 0.9,
  }),
  treeCanopyDark: new THREE.MeshStandardMaterial({
    color: "#1f3d2d",
    roughness: 0.84,
  }),
  treeCanopyLight: new THREE.MeshStandardMaterial({
    color: "#2b523d",
    roughness: 0.82,
  }),
  podiumStone: new THREE.MeshStandardMaterial({
    color: "#12151f",
    roughness: 0.48,
    metalness: 0.22,
  }),
  lobbyGlass: new THREE.MeshStandardMaterial({
    color: "#60a5fa",
    emissive: "#f59e0b",
    emissiveIntensity: 0.22,
    roughness: 0.14,
    metalness: 0.5,
    transparent: true,
    opacity: 0.68,
  }),
  lobbyGlowCore: new THREE.MeshStandardMaterial({
    color: "#fde68a",
    emissive: "#f59e0b",
    emissiveIntensity: 0.55,
    roughness: 0.4,
  }),
  darkBronzeFrame: new THREE.MeshStandardMaterial({
    color: "#0f131c",
    roughness: 0.42,
    metalness: 0.38,
  }),
  concreteCore: new THREE.MeshStandardMaterial({
    color: "#1e2433",
    roughness: 0.68,
    metalness: 0.1,
  }),
  roofParapet: new THREE.MeshStandardMaterial({
    color: "#232a3b",
    roughness: 0.55,
    metalness: 0.14,
  }),
  roofTerraceDeck: new THREE.MeshStandardMaterial({
    color: "#161a24",
    roughness: 0.82,
  }),
  rooftopPergola: new THREE.MeshStandardMaterial({
    color: "#090b10",
    roughness: 0.38,
    metalness: 0.45,
  }),
  canopyAccent: new THREE.MeshStandardMaterial({
    color: "#16866A",
    emissive: "#0f5e4a",
    emissiveIntensity: 0.3,
    roughness: 0.28,
    metalness: 0.4,
  }),
};

interface UnitPlacement {
  x: number;
  z: number;
  width: number;
  depth: number;
  balconySide: "north" | "south" | "east" | "west";
  returnSide: "north" | "south" | null;
}

function computeFloorUnitPlacements(count: number): {
  placements: UnitPlacement[];
  slabWidth: number;
  slabDepth: number;
} {
  if (count <= 4) {
    const unitW = 1.66;
    const unitD = 1.46;
    const offsetX = 1.14;
    const offsetZ = 1.04;
    const slots: UnitPlacement[] = [
      {
        x: -offsetX,
        z: offsetZ,
        width: unitW,
        depth: unitD,
        balconySide: "west",
        returnSide: "south",
      },
      {
        x: offsetX,
        z: offsetZ,
        width: unitW,
        depth: unitD,
        balconySide: "east",
        returnSide: "south",
      },
      {
        x: -offsetX,
        z: -offsetZ,
        width: unitW,
        depth: unitD,
        balconySide: "west",
        returnSide: "north",
      },
      {
        x: offsetX,
        z: -offsetZ,
        width: unitW,
        depth: unitD,
        balconySide: "east",
        returnSide: "north",
      },
    ];
    return {
      placements: slots.slice(0, Math.max(1, count)),
      slabWidth: 4.86,
      slabDepth: 4.44,
    };
  }

  const cols = Math.ceil(count / 2);
  const unitW = 1.36;
  const unitD = 1.4;
  const spacingX = 1.66;
  const startX = -((cols - 1) * spacingX) / 2;
  const placements: UnitPlacement[] = [];

  for (let i = 0; i < count; i += 1) {
    const row = i < cols ? 0 : 1;
    const col = row === 0 ? i : i - cols;
    const x = startX + col * spacingX;
    const z = row === 0 ? 1.16 : -1.16;
    placements.push({
      x,
      z,
      width: unitW,
      depth: unitD,
      balconySide: row === 0 ? "south" : "north",
      returnSide: null,
    });
  }

  return {
    placements,
    slabWidth: Math.max(5.25, cols * spacingX + 1.3),
    slabDepth: 4.92,
  };
}

function usePrefersReducedMotion(): boolean {
  const [reduced, setReduced] = useState(false);

  useEffect(() => {
    if (typeof window === "undefined" || !window.matchMedia) return;
    const media = window.matchMedia("(prefers-reduced-motion: reduce)");
    setReduced(media.matches);
    const listener = (e: MediaQueryListEvent) => setReduced(e.matches);
    media.addEventListener("change", listener);
    return () => media.removeEventListener("change", listener);
  }, []);

  return reduced;
}

interface CameraRigProps {
  totalFloors: number;
  selectedFloor: number | null;
  towerKey: string;
  reducedMotion: boolean;
  zoomCommand?: { id: number; factor: number } | null;
  resetTrigger?: number;
}

function CameraRig({
  totalFloors,
  selectedFloor,
  towerKey,
  reducedMotion,
  zoomCommand,
  resetTrigger = 0,
}: CameraRigProps) {
  const { camera } = useThree();
  const controlsRef = useRef<OrbitControlsImpl | null>(null);
  const isTransitioning = useRef(true);
  const desiredPos = useRef(new THREE.Vector3(14.0, 9.8, 17.2));
  const desiredTarget = useRef(new THREE.Vector3(0, 5.25, 0));

  useEffect(() => {
    const totalHeight = BASE_Y + Math.max(3, totalFloors * FLOOR_STEP) + 0.85;
    const midY = totalHeight * 0.46;

    if (selectedFloor !== null) {
      const floorY = BASE_Y + (selectedFloor - 1) * FLOOR_STEP + UNIT_HEIGHT * 0.5;
      desiredTarget.current.set(0, floorY, 0);
      desiredPos.current.set(5.8, floorY + 1.65, 6.4);
    } else {
      const dist = Math.max(11.6, totalHeight * 1.72);
      desiredTarget.current.set(0, midY + 0.15, 0);
      desiredPos.current.set(
        dist * 0.72,
        midY + totalHeight * 0.16,
        dist * 0.88
      );
    }

    if (reducedMotion && controlsRef.current) {
      camera.position.copy(desiredPos.current);
      controlsRef.current.target.copy(desiredTarget.current);
      controlsRef.current.update();
      isTransitioning.current = false;
    } else {
      isTransitioning.current = true;
    }
  }, [selectedFloor, totalFloors, towerKey, reducedMotion, camera, resetTrigger]);

  useEffect(() => {
    if (!zoomCommand || !controlsRef.current) return;
    const offset = camera.position.clone().sub(controlsRef.current.target);
    const currentDist = offset.length();
    const nextDist = THREE.MathUtils.clamp(
      currentDist * zoomCommand.factor,
      4.2,
      30
    );
    offset.setLength(nextDist);
    desiredTarget.current.copy(controlsRef.current.target);
    desiredPos.current.copy(controlsRef.current.target).add(offset);

    if (reducedMotion) {
      camera.position.copy(desiredPos.current);
      controlsRef.current.update();
      isTransitioning.current = false;
    } else {
      isTransitioning.current = true;
    }
  }, [zoomCommand, camera, reducedMotion]);

  useFrame((_, delta) => {
    if (!isTransitioning.current || !controlsRef.current) return;

    const alpha = 1 - Math.exp(-5.5 * Math.min(delta, 0.1));
    camera.position.lerp(desiredPos.current, alpha);
    controlsRef.current.target.lerp(desiredTarget.current, alpha);
    controlsRef.current.update();

    if (
      camera.position.distanceTo(desiredPos.current) < 0.04 &&
      controlsRef.current.target.distanceTo(desiredTarget.current) < 0.04
    ) {
      isTransitioning.current = false;
    }
  });

  return (
    <OrbitControls
      ref={controlsRef}
      makeDefault
      enableDamping={!reducedMotion}
      dampingFactor={0.08}
      minDistance={4.2}
      maxDistance={30}
      minPolarAngle={0.22}
      maxPolarAngle={Math.PI / 2 - 0.04}
      onStart={() => {
        isTransitioning.current = false;
      }}
    />
  );
}

interface FloorLabelItem {
  id: string;
  unitNumber: string;
  x: number;
  y: number;
  z: number;
}

interface FloorLabelProjectorProps {
  items: FloorLabelItem[];
  labelNodesRef: React.MutableRefObject<Record<string, HTMLDivElement | null>>;
}

function FloorLabelProjector({
  items,
  labelNodesRef,
}: FloorLabelProjectorProps) {
  const { camera, size } = useThree();
  const vec = useMemo(() => new THREE.Vector3(), []);

  useFrame(() => {
    for (const item of items) {
      const node = labelNodesRef.current[item.id];
      if (!node) continue;
      vec.set(item.x, item.y, item.z).project(camera);
      if (vec.z > 1) {
        node.style.opacity = "0";
        continue;
      }
      const px = (vec.x * 0.5 + 0.5) * size.width;
      const py = (-vec.y * 0.5 + 0.5) * size.height;
      node.style.transform = `translate3d(${px}px, ${py}px, 0) translate(-50%, -50%)`;
      node.style.opacity = "1";
    }
  });

  return null;
}

interface ArchitecturalTreeProps {
  position: [number, number, number];
  scale?: number;
}

const ArchitecturalTree = memo(function ArchitecturalTree({
  position,
  scale = 1,
}: ArchitecturalTreeProps) {
  return (
    <group position={position} scale={scale}>
      <mesh
        position={[0, 0.3, 0]}
        castShadow
        material={ARCHITECTURAL_MATERIALS.treeTrunk}
      >
        <cylinderGeometry args={[0.04, 0.06, 0.6, 6]} />
      </mesh>
      <mesh
        position={[0, 0.72, 0]}
        castShadow
        material={ARCHITECTURAL_MATERIALS.treeCanopyDark}
      >
        <icosahedronGeometry args={[0.3, 1]} />
      </mesh>
      <mesh
        position={[0.12, 0.85, -0.06]}
        material={ARCHITECTURAL_MATERIALS.treeCanopyLight}
      >
        <icosahedronGeometry args={[0.2, 1]} />
      </mesh>
    </group>
  );
});

interface ApartmentBlockProps {
  unit: UnitItem;
  placement: UnitPlacement;
  floorY: number;
  isDimmed: boolean;
  isSelectedUnit: boolean;
  reducedMotion: boolean;
  onHoverUnit: (unit: UnitItem | null) => void;
  onSelectUnit: (unit: UnitItem) => void;
}

const ApartmentBlock = memo(function ApartmentBlock({
  unit,
  placement,
  floorY,
  isDimmed,
  isSelectedUnit,
  reducedMotion,
  onHoverUnit,
  onSelectUnit,
}: ApartmentBlockProps) {
  const groupRef = useRef<THREE.Group>(null);
  const [hovered, setHovered] = useState(false);

  const colorMeta = STATUS_COLORS[unit.status];
  const baseY = floorY + SLAB_HEIGHT / 2 + UNIT_HEIGHT / 2;

  useEffect(() => {
    if (hovered) {
      document.body.style.cursor = "pointer";
    }
    return () => {
      document.body.style.cursor = "auto";
    };
  }, [hovered]);

  useFrame((_, delta) => {
    if (!groupRef.current) return;
    const lift = hovered || isSelectedUnit ? 0.1 : 0;
    const targetScale = hovered ? 1.032 : isSelectedUnit ? 1.038 : 1;

    if (reducedMotion) {
      groupRef.current.position.y = baseY + lift;
      groupRef.current.scale.x = targetScale;
      groupRef.current.scale.z = targetScale;
      return;
    }

    const alpha = 1 - Math.exp(-12 * Math.min(delta, 0.1));
    groupRef.current.position.y = THREE.MathUtils.lerp(
      groupRef.current.position.y,
      baseY + lift,
      alpha
    );
    groupRef.current.scale.x = THREE.MathUtils.lerp(
      groupRef.current.scale.x,
      targetScale,
      alpha
    );
    groupRef.current.scale.z = THREE.MathUtils.lerp(
      groupRef.current.scale.z,
      targetScale,
      alpha
    );
  });

  const facadeLayout = useMemo(() => {
    const balconyDepth = 0.3;
    const w = placement.width;
    const d = placement.depth;

    const isEastWest =
      placement.balconySide === "east" || placement.balconySide === "west";
    const signX = placement.balconySide === "east" ? 1 : -1;
    const signZ = placement.balconySide === "south" ? 1 : -1;

    const primary = isEastWest
      ? {
          balconyX: signX * (w / 2 + balconyDepth / 2 - 0.02),
          balconyZ: 0,
          balconyW: balconyDepth,
          balconyD: d * 0.66,
          railX: signX * (w / 2 + balconyDepth - 0.03),
          railZ: 0,
          railW: 0.025,
          railD: d * 0.66,
          glassX: signX * (w / 2 + 0.008),
          glassZ: 0,
          glassW: 0.02,
          glassD: d * 0.72,
          interiorX: signX * (w / 2 - 0.025),
          interiorZ: 0,
        }
      : {
          balconyX: 0,
          balconyZ: signZ * (d / 2 + balconyDepth / 2 - 0.02),
          balconyW: w * 0.66,
          balconyD: balconyDepth,
          railX: 0,
          railZ: signZ * (d / 2 + balconyDepth - 0.03),
          railW: w * 0.66,
          railD: 0.025,
          glassX: 0,
          glassZ: signZ * (d / 2 + 0.008),
          glassW: w * 0.72,
          glassD: 0.02,
          interiorX: 0,
          interiorZ: signZ * (d / 2 - 0.025),
        };

    const returnZSign = placement.returnSide === "south" ? 1 : -1;
    const returnWindow = placement.returnSide
      ? {
          x: 0,
          z: returnZSign * (d / 2 + 0.007),
          w: w * 0.68,
          d: 0.02,
          mullionX: w * 0.17,
        }
      : null;

    return { primary, returnWindow };
  }, [placement]);

  const selectionEdges = useMemo(() => {
    const box = new THREE.BoxGeometry(
      placement.width + 0.04,
      UNIT_HEIGHT + 0.04,
      placement.depth + 0.04
    );
    const edges = new THREE.EdgesGeometry(box);
    box.dispose();
    return edges;
  }, [placement.width, placement.depth]);

  useEffect(() => {
    return () => {
      selectionEdges.dispose();
    };
  }, [selectionEdges]);

  const emissiveIntensity = hovered
    ? 0.42
    : isSelectedUnit
    ? 0.36
    : unit.isHeldByCurrentUser
    ? 0.28
    : 0.08;

  const opacity = isDimmed ? 0.25 : 0.96;
  const winHeight = UNIT_HEIGHT * 0.58;

  return (
    <group
      ref={groupRef}
      position={[placement.x, baseY, placement.z]}
      onPointerOver={(e) => {
        e.stopPropagation();
        setHovered(true);
        onHoverUnit(unit);
      }}
      onPointerOut={(e) => {
        e.stopPropagation();
        setHovered(false);
        onHoverUnit(null);
      }}
      onClick={(e) => {
        e.stopPropagation();
        if (e.delta > 5) return;
        onSelectUnit(unit);
      }}
    >
      {/* Main Apartment Architectural Shell (Status-Coded) */}
      <mesh castShadow receiveShadow>
        <boxGeometry args={[placement.width, UNIT_HEIGHT, placement.depth]} />
        <meshStandardMaterial
          color={isSelectedUnit ? "#9B83D5" : colorMeta.base}
          emissive={isSelectedUnit ? "#6f53b5" : colorMeta.emissive}
          emissiveIntensity={emissiveIntensity}
          roughness={0.44}
          metalness={0.1}
          transparent={isDimmed}
          opacity={opacity}
        />
      </mesh>

      {/* Upper Architectural Spandrel & Mullion Collar */}
      <mesh position={[0, UNIT_HEIGHT / 2 - 0.04, 0]}>
        <boxGeometry
          args={[placement.width + 0.025, 0.075, placement.depth + 0.025]}
        />
        <meshStandardMaterial
          color={unit.isHeldByCurrentUser ? "#9B83D5" : "#272e3f"}
          roughness={0.5}
          metalness={0.18}
          transparent={isDimmed}
          opacity={isDimmed ? 0.22 : 0.96}
        />
      </mesh>

      {/* Lower Sill Trim */}
      <mesh position={[0, -UNIT_HEIGHT / 2 + 0.03, 0]}>
        <boxGeometry
          args={[placement.width + 0.02, 0.055, placement.depth + 0.02]}
        />
        <meshStandardMaterial
          color={unit.isHeldByCurrentUser ? "#9B83D5" : "#11151f"}
          roughness={0.48}
          transparent={isDimmed}
          opacity={isDimmed ? 0.2 : 0.95}
        />
      </mesh>

      {/* Subtle Warm Interior Depth Backing behind Primary Glazing */}
      <mesh
        position={[
          facadeLayout.primary.interiorX,
          0.01,
          facadeLayout.primary.interiorZ,
        ]}
      >
        <boxGeometry
          args={[
            facadeLayout.primary.glassW > 0.03
              ? facadeLayout.primary.glassW * 0.92
              : 0.04,
            winHeight * 0.88,
            facadeLayout.primary.glassD > 0.03
              ? facadeLayout.primary.glassD * 0.92
              : 0.04,
          ]}
        />
        <meshStandardMaterial
          color="#fef3c7"
          emissive="#f59e0b"
          emissiveIntensity={hovered ? 0.35 : 0.18}
          roughness={0.75}
          transparent
          opacity={isDimmed ? 0.1 : 0.65}
        />
      </mesh>

      {/* Primary Facade Floor-to-Ceiling Glazing Bay */}
      <mesh
        position={[
          facadeLayout.primary.glassX,
          0.01,
          facadeLayout.primary.glassZ,
        ]}
      >
        <boxGeometry
          args={[
            facadeLayout.primary.glassW,
            winHeight,
            facadeLayout.primary.glassD,
          ]}
        />
        <meshStandardMaterial
          color="#60a5fa"
          emissive="#1e3a8a"
          emissiveIntensity={hovered ? 0.36 : 0.16}
          roughness={0.14}
          metalness={0.5}
          transparent
          opacity={isDimmed ? 0.16 : 0.82}
        />
      </mesh>

      {/* Primary Glazing Center Mullion Divider */}
      <mesh
        position={[
          facadeLayout.primary.glassX * 1.004,
          0.01,
          facadeLayout.primary.glassZ * 1.004,
        ]}
      >
        <boxGeometry args={[0.03, winHeight + 0.02, 0.03]} />
        <meshStandardMaterial
          color="#090b10"
          roughness={0.4}
          metalness={0.35}
          transparent={isDimmed}
          opacity={isDimmed ? 0.2 : 0.95}
        />
      </mesh>

      {/* Secondary Return Facade Glazing & Mullions (Corner Apartments) */}
      {facadeLayout.returnWindow && (
        <>
          <mesh
            position={[
              facadeLayout.returnWindow.x,
              0.02,
              facadeLayout.returnWindow.z,
            ]}
          >
            <boxGeometry
              args={[
                facadeLayout.returnWindow.w,
                winHeight * 0.92,
                facadeLayout.returnWindow.d,
              ]}
            />
            <meshStandardMaterial
              color="#60a5fa"
              emissive="#1e3a8a"
              emissiveIntensity={hovered ? 0.34 : 0.15}
              roughness={0.14}
              metalness={0.48}
              transparent
              opacity={isDimmed ? 0.16 : 0.8}
            />
          </mesh>
          <mesh
            position={[
              -facadeLayout.returnWindow.mullionX,
              0.02,
              facadeLayout.returnWindow.z * 1.004,
            ]}
          >
            <boxGeometry args={[0.028, winHeight * 0.94, 0.028]} />
            <meshStandardMaterial
              color="#090b10"
              roughness={0.4}
              transparent={isDimmed}
              opacity={isDimmed ? 0.2 : 0.95}
            />
          </mesh>
          <mesh
            position={[
              facadeLayout.returnWindow.mullionX,
              0.02,
              facadeLayout.returnWindow.z * 1.004,
            ]}
          >
            <boxGeometry args={[0.028, winHeight * 0.94, 0.028]} />
            <meshStandardMaterial
              color="#090b10"
              roughness={0.4}
              transparent={isDimmed}
              opacity={isDimmed ? 0.2 : 0.95}
            />
          </mesh>
        </>
      )}

      {/* Projecting Balcony Slab */}
      <mesh
        position={[
          facadeLayout.primary.balconyX,
          -UNIT_HEIGHT / 2 + 0.04,
          facadeLayout.primary.balconyZ,
        ]}
        castShadow
      >
        <boxGeometry
          args={[
            facadeLayout.primary.balconyW,
            0.065,
            facadeLayout.primary.balconyD,
          ]}
        />
        <meshStandardMaterial
          color="#2c3447"
          roughness={0.58}
          transparent={isDimmed}
          opacity={isDimmed ? 0.22 : 1}
        />
      </mesh>

      {/* Balcony Glass Balustrade */}
      <mesh
        position={[
          facadeLayout.primary.balconyX,
          -UNIT_HEIGHT / 2 + 0.19,
          facadeLayout.primary.balconyZ,
        ]}
      >
        <boxGeometry
          args={[
            facadeLayout.primary.balconyW * 0.92,
            0.22,
            facadeLayout.primary.balconyD * 0.92,
          ]}
        />
        <meshStandardMaterial
          color="#60a5fa"
          roughness={0.12}
          metalness={0.3}
          transparent
          opacity={isDimmed ? 0.1 : 0.4}
        />
      </mesh>

      {/* Balcony Outer Metal Top Handrail */}
      <mesh
        position={[
          facadeLayout.primary.railX,
          -UNIT_HEIGHT / 2 + 0.305,
          facadeLayout.primary.railZ,
        ]}
      >
        <boxGeometry
          args={[facadeLayout.primary.railW, 0.024, facadeLayout.primary.railD]}
        />
        <meshStandardMaterial
          color="#94a3b8"
          roughness={0.28}
          metalness={0.68}
          transparent={isDimmed}
          opacity={isDimmed ? 0.2 : 0.95}
        />
      </mesh>

      {/* Clear Selection / Hover Architectural Outline */}
      {(hovered || isSelectedUnit) && (
        <lineSegments geometry={selectionEdges}>
          <lineBasicMaterial
            color={isSelectedUnit ? "#9B83D5" : "#F5F6F8"}
            linewidth={1}
          />
        </lineSegments>
      )}
    </group>
  );
});

export function TowerScene3D({
  towerName,
  towerCode,
  units,
  selectedFloor,
  selectedUnitId,
  zoomCommand,
  resetTrigger = 0,
  onSelectFloor,
  onSelectUnit,
}: TowerScene3DProps) {
  const reducedMotion = usePrefersReducedMotion();
  const [hoveredUnit, setHoveredUnit] = useState<UnitItem | null>(null);
  const labelNodesRef = useRef<Record<string, HTMLDivElement | null>>({});

  const handleHoverUnit = useCallback((unit: UnitItem | null) => {
    setHoveredUnit(unit);
  }, []);

  const { floors, unitsByFloor, maxPerFloor } = useMemo(() => {
    const map = new Map<number, UnitItem[]>();
    let maxCount = 0;

    for (const unit of units) {
      const list = map.get(unit.floor) ?? [];
      list.push(unit);
      map.set(unit.floor, list);
    }

    const sortedFloors = Array.from(map.keys()).sort((a, b) => a - b);
    for (const f of sortedFloors) {
      const list = map.get(f)!;
      list.sort((a, b) => a.unitPosition - b.unitPosition);
      if (list.length > maxCount) maxCount = list.length;
    }

    return {
      floors: sortedFloors,
      unitsByFloor: map,
      maxPerFloor: Math.max(1, maxCount),
    };
  }, [units]);

  const { placements, slabWidth, slabDepth } = useMemo(
    () => computeFloorUnitPlacements(maxPerFloor),
    [maxPerFloor]
  );

  const totalFloors = Math.max(1, floors.length);
  const totalStructureHeight = totalFloors * FLOOR_STEP;
  const roofY = BASE_Y + totalStructureHeight;

  const columnPositions = useMemo(() => {
    const halfW = slabWidth / 2 - 0.08;
    const halfD = slabDepth / 2 - 0.08;
    return [
      [-halfW, -halfD],
      [halfW, -halfD],
      [-halfW, halfD],
      [halfW, halfD],
      [0, -halfD],
      [0, halfD],
    ] as Array<[number, number]>;
  }, [slabWidth, slabDepth]);

  const lobbyMullionOffsets = useMemo(() => [-1.2, -0.6, 0.6, 1.2], []);

  const treePositions = useMemo(
    () =>
      [
        [-(slabWidth / 2 + 1.45), 0.07, slabDepth / 2 + 1.15],
        [slabWidth / 2 + 1.45, 0.07, slabDepth / 2 + 1.15],
        [-(slabWidth / 2 + 1.45), 0.07, -(slabDepth / 2 + 1.0)],
        [slabWidth / 2 + 1.45, 0.07, -(slabDepth / 2 + 1.0)],
      ] as Array<[number, number, number]>,
    [slabWidth, slabDepth]
  );

  const activeFloorLabelItems = useMemo<FloorLabelItem[]>(() => {
    if (selectedFloor === null) return [];
    const idx = floors.indexOf(selectedFloor);
    if (idx === -1) return [];
    const floorY = BASE_Y + idx * FLOOR_STEP;
    const baseY = floorY + SLAB_HEIGHT / 2 + UNIT_HEIGHT / 2;
    const floorUnits = unitsByFloor.get(selectedFloor) ?? [];
    return floorUnits.map((unit, uIdx) => {
      const placement = placements[uIdx] ?? placements[uIdx % placements.length];
      return {
        id: unit.id,
        unitNumber: unit.unitNumber,
        x: placement.x,
        y: baseY + UNIT_HEIGHT / 2 + 0.24,
        z: placement.z,
      };
    });
  }, [selectedFloor, floors, unitsByFloor, placements]);

  const hoveredColorMeta = hoveredUnit ? STATUS_COLORS[hoveredUnit.status] : null;

  return (
    <div className="relative h-full w-full">
      <Canvas
        shadows
        dpr={[1, 1.5]}
        camera={{ position: [14.0, 9.8, 17.2], fov: 38, near: 0.1, far: 120 }}
        className="h-full w-full"
        fallback={
          <div className="flex h-full w-full items-center justify-center bg-[#0A0C10] p-6 text-center text-xs font-medium text-[#9298A5]">
            3D preview unavailable in this browser context.
          </div>
        }
        onPointerMissed={() => {
          if (selectedFloor !== null) {
            onSelectFloor(null);
          }
        }}
      >
        <color attach="background" args={["#0A0C10"]} />
        <fog attach="fog" args={["#0A0C10", 26, 62]} />

        {/* Architectural Dark Studio Lighting */}
        <hemisphereLight args={["#dbeafe", "#0f172a", 0.85]} />
        <directionalLight
          position={[13, 22, 14]}
          intensity={1.55}
          castShadow
          shadow-bias={-0.0005}
          shadow-mapSize={[1024, 1024]}
          shadow-camera-near={1}
          shadow-camera-far={48}
          shadow-camera-left={-12}
          shadow-camera-right={12}
          shadow-camera-top={20}
          shadow-camera-bottom={-6}
        />
        <directionalLight position={[-11, 10, -10]} intensity={0.55} color="#60a5fa" />
        <directionalLight position={[8, 6, -12]} intensity={0.28} color="#fde68a" />

        <CameraRig
          totalFloors={totalFloors}
          selectedFloor={selectedFloor}
          towerKey={`${towerCode}-${towerName}`}
          reducedMotion={reducedMotion}
          zoomCommand={zoomCommand}
          resetTrigger={resetTrigger}
        />

        {activeFloorLabelItems.length > 0 && (
          <FloorLabelProjector
            items={activeFloorLabelItems}
            labelNodesRef={labelNodesRef}
          />
        )}

        <Suspense fallback={null}>
          {/* Architectural Ground Plane */}
          <mesh
            rotation={[-Math.PI / 2, 0, 0]}
            position={[0, -0.02, 0]}
            receiveShadow
            material={ARCHITECTURAL_MATERIALS.plazaGround}
          >
            <planeGeometry args={[70, 70]} />
          </mesh>

          {/* Podium Courtyard Terrace & Paving */}
          <mesh
            position={[0, 0.02, 0]}
            receiveShadow
            material={ARCHITECTURAL_MATERIALS.courtyardBorder}
          >
            <boxGeometry args={[slabWidth + 4.8, 0.05, slabDepth + 4.8]} />
          </mesh>
          <mesh
            position={[0, 0.05, 0]}
            receiveShadow
            material={ARCHITECTURAL_MATERIALS.travertinePaving}
          >
            <boxGeometry args={[slabWidth + 2.8, 0.04, slabDepth + 2.8]} />
          </mesh>

          {/* Landscaped Flanking Planter Beds */}
          <mesh
            position={[-(slabWidth / 2 + 1.55), 0.06, 0]}
            receiveShadow
            material={ARCHITECTURAL_MATERIALS.planterLawn}
          >
            <boxGeometry args={[1.15, 0.08, slabDepth + 3.2]} />
          </mesh>
          <mesh
            position={[slabWidth / 2 + 1.55, 0.06, 0]}
            receiveShadow
            material={ARCHITECTURAL_MATERIALS.planterLawn}
          >
            <boxGeometry args={[1.15, 0.08, slabDepth + 3.2]} />
          </mesh>

          {/* Architectural Courtyard Trees */}
          {treePositions.map((pos, i) => (
            <ArchitecturalTree
              key={i}
              position={pos}
              scale={i < 2 ? 1.05 : 0.92}
            />
          ))}

          {/* Entrance Walkway & Stepped Arrival Plaza */}
          <mesh
            position={[0, 0.065, slabDepth / 2 + 1.3]}
            receiveShadow
            material={ARCHITECTURAL_MATERIALS.entranceWalkway}
          >
            <boxGeometry args={[2.15, 0.045, 2.3]} />
          </mesh>
          <mesh
            position={[0, 0.11, slabDepth / 2 + 0.55]}
            receiveShadow
            material={ARCHITECTURAL_MATERIALS.travertinePaving}
          >
            <boxGeometry args={[2.75, 0.08, 1.0]} />
          </mesh>

          {/* Double-Height Lobby Podium Base & Glazed Curtain Wall */}
          <mesh
            position={[0, 0.14, 0]}
            castShadow
            receiveShadow
            material={ARCHITECTURAL_MATERIALS.podiumStone}
          >
            <boxGeometry args={[slabWidth + 0.85, 0.2, slabDepth + 0.85]} />
          </mesh>
          <mesh
            position={[0, BASE_Y / 2 + 0.05, 0]}
            castShadow
            receiveShadow
            material={ARCHITECTURAL_MATERIALS.lobbyGlass}
          >
            <boxGeometry args={[slabWidth - 0.18, BASE_Y - 0.18, slabDepth - 0.18]} />
          </mesh>
          <mesh
            position={[0, BASE_Y / 2 + 0.02, 0]}
            material={ARCHITECTURAL_MATERIALS.lobbyGlowCore}
          >
            <boxGeometry args={[slabWidth * 0.54, BASE_Y * 0.68, slabDepth * 0.54]} />
          </mesh>

          {/* Front Entrance Vertical Mullions & Canopy */}
          {lobbyMullionOffsets.map((mx) => (
            <mesh
              key={mx}
              position={[mx, BASE_Y / 2 + 0.05, slabDepth / 2 - 0.07]}
              material={ARCHITECTURAL_MATERIALS.darkBronzeFrame}
            >
              <boxGeometry args={[0.06, BASE_Y - 0.14, 0.08]} />
            </mesh>
          ))}
          <mesh
            position={[0, BASE_Y * 0.62, slabDepth / 2 + 0.55]}
            castShadow
            material={ARCHITECTURAL_MATERIALS.podiumStone}
          >
            <boxGeometry args={[2.55, 0.09, 1.15]} />
          </mesh>
          <mesh
            position={[0, BASE_Y * 0.62 + 0.05, slabDepth / 2 + 0.55]}
            material={ARCHITECTURAL_MATERIALS.canopyAccent}
          >
            <boxGeometry args={[2.59, 0.03, 1.19]} />
          </mesh>

          {/* Central Elevator & Service Core */}
          <mesh
            position={[0, BASE_Y + totalStructureHeight / 2, 0]}
            castShadow
            receiveShadow
            material={ARCHITECTURAL_MATERIALS.concreteCore}
          >
            <boxGeometry args={[1.02, totalStructureHeight + 0.55, 1.02]} />
          </mesh>

          {/* Perimeter Structural Columns */}
          {columnPositions.map(([px, pz], idx) => (
            <mesh
              key={idx}
              position={[px, (BASE_Y + roofY) / 2, pz]}
              castShadow
              material={ARCHITECTURAL_MATERIALS.darkBronzeFrame}
            >
              <boxGeometry args={[0.15, BASE_Y + totalStructureHeight, 0.15]} />
            </mesh>
          ))}

          {/* Floors & Apartments */}
          {floors.map((floorNum, idx) => {
            const floorY = BASE_Y + idx * FLOOR_STEP;
            const floorUnits = unitsByFloor.get(floorNum) ?? [];
            const isSelectedFloor = selectedFloor === floorNum;
            const isDimmed = selectedFloor !== null && !isSelectedFloor;

            return (
              <group key={floorNum}>
                {/* Floor Structural Slab */}
                <mesh
                  position={[0, floorY, 0]}
                  castShadow
                  receiveShadow
                  onClick={(e) => {
                    e.stopPropagation();
                    if (e.delta > 5) return;
                    onSelectFloor(isSelectedFloor ? null : floorNum);
                  }}
                >
                  <boxGeometry args={[slabWidth, SLAB_HEIGHT, slabDepth]} />
                  <meshStandardMaterial
                    color={isSelectedFloor ? "#16866A" : "#252b3b"}
                    emissive={isSelectedFloor ? "#0f5e4a" : "#000000"}
                    emissiveIntensity={isSelectedFloor ? 0.36 : 0}
                    roughness={0.56}
                    transparent={isDimmed}
                    opacity={isDimmed ? 0.35 : 1}
                  />
                </mesh>

                {/* Architectural Slab Fascia Reveal Line */}
                <mesh position={[0, floorY - SLAB_HEIGHT / 2 + 0.02, 0]}>
                  <boxGeometry
                    args={[slabWidth + 0.05, 0.03, slabDepth + 0.05]}
                  />
                  <meshStandardMaterial
                    color={isSelectedFloor ? "#34b897" : "#0f131c"}
                    roughness={0.48}
                    transparent={isDimmed}
                    opacity={isDimmed ? 0.25 : 0.94}
                  />
                </mesh>

                {/* Selected Floor Perimeter Ring */}
                {isSelectedFloor && (
                  <mesh position={[0, floorY + 0.01, 0]}>
                    <boxGeometry
                      args={[
                        slabWidth + 0.24,
                        SLAB_HEIGHT + 0.03,
                        slabDepth + 0.24,
                      ]}
                    />
                    <meshStandardMaterial
                      color="#16866A"
                      emissive="#16866A"
                      emissiveIntensity={0.55}
                      transparent
                      opacity={0.28}
                    />
                  </mesh>
                )}

                {/* Apartments on this Floor */}
                {floorUnits.map((unit, uIdx) => {
                  const placement =
                    placements[uIdx] ?? placements[uIdx % placements.length];
                  return (
                    <ApartmentBlock
                      key={unit.id}
                      unit={unit}
                      placement={placement}
                      floorY={floorY}
                      isDimmed={isDimmed}
                      isSelectedUnit={selectedUnitId === unit.id}
                      reducedMotion={reducedMotion}
                      onHoverUnit={handleHoverUnit}
                      onSelectUnit={onSelectUnit}
                    />
                  );
                })}
              </group>
            );
          })}

          {/* Roof Terrace Slab, Perimeter Parapet & Mechanical Penthouse */}
          <mesh
            position={[0, roofY, 0]}
            castShadow
            receiveShadow
            material={ARCHITECTURAL_MATERIALS.podiumStone}
          >
            <boxGeometry args={[slabWidth + 0.16, 0.13, slabDepth + 0.16]} />
          </mesh>
          <mesh
            position={[0, roofY + 0.08, 0]}
            receiveShadow
            material={ARCHITECTURAL_MATERIALS.roofTerraceDeck}
          >
            <boxGeometry args={[slabWidth - 0.18, 0.04, slabDepth - 0.18]} />
          </mesh>

          {/* Four Roof Parapet Walls */}
          <mesh
            position={[0, roofY + 0.18, slabDepth / 2]}
            castShadow
            material={ARCHITECTURAL_MATERIALS.roofParapet}
          >
            <boxGeometry args={[slabWidth + 0.14, 0.24, 0.1]} />
          </mesh>
          <mesh
            position={[0, roofY + 0.18, -slabDepth / 2]}
            castShadow
            material={ARCHITECTURAL_MATERIALS.roofParapet}
          >
            <boxGeometry args={[slabWidth + 0.14, 0.24, 0.1]} />
          </mesh>
          <mesh
            position={[-slabWidth / 2, roofY + 0.18, 0]}
            castShadow
            material={ARCHITECTURAL_MATERIALS.roofParapet}
          >
            <boxGeometry args={[0.1, 0.24, slabDepth + 0.04]} />
          </mesh>
          <mesh
            position={[slabWidth / 2, roofY + 0.18, 0]}
            castShadow
            material={ARCHITECTURAL_MATERIALS.roofParapet}
          >
            <boxGeometry args={[0.1, 0.24, slabDepth + 0.04]} />
          </mesh>

          {/* Mechanical Penthouse & Architectural Crown Pergola */}
          <mesh
            position={[-0.35, roofY + 0.34, -0.25]}
            castShadow
            material={ARCHITECTURAL_MATERIALS.podiumStone}
          >
            <boxGeometry args={[1.65, 0.44, 1.5]} />
          </mesh>
          <mesh
            position={[0.45, roofY + 0.26, 0.45]}
            castShadow
            material={ARCHITECTURAL_MATERIALS.canopyAccent}
          >
            <boxGeometry args={[1.45, 0.28, 1.15]} />
          </mesh>
          {[-0.45, -0.15, 0.15, 0.45].map((lx) => (
            <mesh
              key={lx}
              position={[0.45, roofY + 0.48, 0.45 + lx * 0.6]}
              castShadow
              material={ARCHITECTURAL_MATERIALS.rooftopPergola}
            >
              <boxGeometry args={[1.75, 0.04, 0.06]} />
            </mesh>
          ))}

          <ContactShadows
            position={[0, 0.015, 0]}
            frames={1}
            resolution={256}
            color="#000000"
            opacity={0.55}
            scale={22}
            blur={2.4}
            far={12}
          />
        </Suspense>
      </Canvas>

      {/* Projected Screen-Space Floor Labels (React 19 safe, zero createRoot portals) */}
      {activeFloorLabelItems.length > 0 && selectedUnitId === null && (
        <div className="pointer-events-none absolute inset-0 overflow-hidden">
          {activeFloorLabelItems.map((item) => (
            <div
              key={item.id}
              ref={(el) => {
                labelNodesRef.current[item.id] = el;
              }}
              style={{ opacity: 0, left: 0, top: 0 }}
              className="absolute whitespace-nowrap rounded-md border border-white/20 bg-[#0D0E11]/90 px-2 py-0.5 text-[10px] font-semibold tracking-tight text-[#F5F6F8] shadow-lg backdrop-blur-md"
            >
              {item.unitNumber}
            </div>
          ))}
        </div>
      )}

      {/* Glassmorphism Hover Tooltip Overlay */}
      {hoveredUnit && hoveredColorMeta && (
        <div className="pointer-events-none absolute bottom-16 left-4 z-20 min-w-[205px] rounded-[14px] border border-white/[0.14] bg-[#0D0E11]/92 p-3 text-[#F5F6F8] shadow-2xl backdrop-blur-md">
          <div className="flex items-center justify-between gap-3">
            <div className="flex items-baseline gap-2">
              <span className="text-xs font-semibold tracking-tight text-[#F5F6F8]">
                {hoveredUnit.unitNumber}
              </span>
              <span className="text-[11px] font-medium text-[#9298A5]">
                Floor {hoveredUnit.floor}
              </span>
            </div>
            <span
              className={`rounded-full border px-2 py-0.5 text-[10px] font-semibold ${hoveredColorMeta.badgeClass}`}
            >
              {hoveredColorMeta.label}
            </span>
          </div>
          <div className="mt-2 grid grid-cols-2 gap-2 text-[11px] tabular-nums text-[#9298A5]">
            <span>{hoveredUnit.carpetArea.toLocaleString("en-IN")} sq ft</span>
            <span className="text-right font-semibold text-[#F5F6F8]">
              {formatCompactCurrency(hoveredUnit.price)}
            </span>
          </div>
          <div className="mt-1 flex items-center justify-between text-[10px] text-[#9298A5]">
            <span>{hoveredUnit.bhk} BHK</span>
            {hoveredUnit.isHeldByCurrentUser && (
              <span className="font-semibold text-amber-300">Held by you</span>
            )}
          </div>
        </div>
      )}
    </div>
  );
}
