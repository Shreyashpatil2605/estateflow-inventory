export type Role = "BUILDER" | "BUYER";

export type UnitStatus = "AVAILABLE" | "ON_HOLD" | "BOOKED";

export type Facing =
  | "NORTH"
  | "SOUTH"
  | "EAST"
  | "WEST"
  | "NORTH_EAST"
  | "NORTH_WEST"
  | "SOUTH_EAST"
  | "SOUTH_WEST";

export interface UserSummary {
  id: string;
  name: string;
  email: string;
  role: Role;
}

export interface ProjectSummary {
  id: string;
  name: string;
  city: string;
  area: string;
  description: string;
  possessionDate: string;
  coverImage: string | null;
  builder: {
    id: string;
    name: string;
  };
  towerCount: number;
  totalUnits: number;
  availableUnits: number;
  onHoldUnits: number;
  bookedUnits: number;
  startingPrice: number | null;
  createdAt: string;
}

export interface TowerSummary {
  id: string;
  name: string;
  code: string;
  totalFloors: number;
  unitsPerFloor: number;
  totalUnits: number;
  availableUnits: number;
  onHoldUnits: number;
  bookedUnits: number;
  startingPrice?: number | null;
}

export interface UnitItem {
  id: string;
  unitNumber: string;
  floor: number;
  unitPosition: number;
  bhk: number;
  carpetArea: number;
  price: number;
  pricePerSqFt: number;
  facing: Facing;
  status: UnitStatus;
  isHeldByCurrentUser?: boolean;
  activeHold?: {
    id: string;
    heldAt: string;
    expiresAt?: string;
    buyerName: string;
    buyerEmail: string;
  } | null;
}

export interface BuyerHoldItem {
  id: string;
  status: string;
  heldAt: string;
  expiresAt: string;
  unit: {
    id: string;
    unitNumber: string;
    floor: number;
    unitPosition: number;
    bhk: number;
    carpetArea: number;
    price: number;
    pricePerSqFt: number;
    facing: Facing;
    status: UnitStatus;
  };
  tower: {
    id: string;
    name: string;
    code: string;
  };
  project: {
    id: string;
    name: string;
    city: string;
    area: string;
    possessionDate: string;
  };
}

export interface BuilderAnalytics {
  summary: {
    totalProjects: number;
    totalTowers: number;
    totalUnits: number;
    availableUnits: number;
    onHoldUnits: number;
    bookedUnits: number;
  };
  towerStats: {
    towerId: string;
    towerName: string;
    towerCode: string;
    projectId: string;
    projectName: string;
    totalFloors: number;
    totalUnits: number;
    availableUnits: number;
    onHoldUnits: number;
    bookedUnits: number;
  }[];
}
