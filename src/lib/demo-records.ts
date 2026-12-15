export type DemoBuyerStatus = "ACTIVE" | "HOLDING" | "INACTIVE";

export interface DemoBuyerRecord {
  id: string;
  name: string;
  email: string;
  phone: string;
  assignedProject: string;
  unitsOnHold: number;
  heldUnitNumbers: string[];
  registrationDate: string;
  registeredThisMonth: boolean;
  status: DemoBuyerStatus;
  source: "DEMO";
  activity: { date: string; action: string }[];
  holdHistory: {
    unitNumber: string;
    tower: string;
    date: string;
    outcome: "Active Hold" | "Converted to Booking" | "Released";
  }[];
}

export type DemoBookingStatus = "CONFIRMED" | "PENDING" | "CANCELLED";

export interface DemoBookingRecord {
  id: string;
  buyerName: string;
  buyerEmail: string;
  buyerPhone: string;
  projectName: string;
  towerName: string;
  unitNumber: string;
  bhk: number;
  carpetArea: number;
  bookingAmount: number;
  bookingDate: string;
  status: DemoBookingStatus;
  source: "DEMO";
  history: { date: string; event: string; actor: string }[];
}

export const DEMO_BUYERS: DemoBuyerRecord[] = [
  {
    id: "BYR-1001",
    name: "Aarav Kulkarni",
    email: "aarav.kulkarni.demo@example.com",
    phone: "+91 98201 44102",
    assignedProject: "Green Valley Residency",
    unitsOnHold: 1,
    heldUnitNumbers: ["A-402"],
    registrationDate: "2026-12-03",
    registeredThisMonth: true,
    status: "HOLDING",
    source: "DEMO",
    activity: [
      { date: "2026-12-12", action: "Placed active hold on Unit A-402 (Tower A)" },
      { date: "2026-12-05", action: "Reviewed 2 BHK floor plan & pricing sheet" },
      { date: "2026-12-03", action: "Registered buyer portal account" },
    ],
    holdHistory: [
      {
        unitNumber: "A-402",
        tower: "Tower A",
        date: "2026-12-12",
        outcome: "Active Hold",
      },
    ],
  },
  {
    id: "BYR-1002",
    name: "Ananya Deshmukh",
    email: "ananya.deshmukh.demo@example.com",
    phone: "+91 98201 44118",
    assignedProject: "Green Valley Residency",
    unitsOnHold: 2,
    heldUnitNumbers: ["B-202", "B-503"],
    registrationDate: "2026-12-01",
    registeredThisMonth: true,
    status: "HOLDING",
    source: "DEMO",
    activity: [
      { date: "2026-12-11", action: "Placed active hold on Unit B-503 (Tower B)" },
      { date: "2026-12-08", action: "Placed active hold on Unit B-202 (Tower B)" },
      { date: "2026-12-01", action: "Registered buyer portal account" },
    ],
    holdHistory: [
      {
        unitNumber: "B-503",
        tower: "Tower B",
        date: "2026-12-11",
        outcome: "Active Hold",
      },
      {
        unitNumber: "B-202",
        tower: "Tower B",
        date: "2026-12-08",
        outcome: "Active Hold",
      },
    ],
  },
  {
    id: "BYR-1003",
    name: "Rohan Chatterjee",
    email: "rohan.chatterjee.demo@example.com",
    phone: "+91 98201 44209",
    assignedProject: "Green Valley Residency",
    unitsOnHold: 0,
    heldUnitNumbers: [],
    registrationDate: "2026-11-18",
    registeredThisMonth: false,
    status: "ACTIVE",
    source: "DEMO",
    activity: [
      { date: "2026-11-26", action: "Completed booking allotment for Unit A-101" },
      { date: "2026-11-20", action: "Placed initial hold on Unit A-101" },
    ],
    holdHistory: [
      {
        unitNumber: "A-101",
        tower: "Tower A",
        date: "2026-11-20",
        outcome: "Converted to Booking",
      },
    ],
  },
  {
    id: "BYR-1004",
    name: "Meera Subramanian",
    email: "meera.subramanian.demo@example.com",
    phone: "+91 98201 44315",
    assignedProject: "Green Valley Residency",
    unitsOnHold: 1,
    heldUnitNumbers: ["A-604"],
    registrationDate: "2026-12-09",
    registeredThisMonth: true,
    status: "HOLDING",
    source: "DEMO",
    activity: [
      { date: "2026-12-13", action: "Placed hold on 3 BHK Unit A-604" },
      { date: "2026-12-09", action: "Verified KYC & financial pre-check" },
    ],
    holdHistory: [
      {
        unitNumber: "A-604",
        tower: "Tower A",
        date: "2026-12-13",
        outcome: "Active Hold",
      },
    ],
  },
  {
    id: "BYR-1005",
    name: "Vikramaditya Joshi",
    email: "vikram.joshi.demo@example.com",
    phone: "+91 98201 44490",
    assignedProject: "Green Valley Residency",
    unitsOnHold: 0,
    heldUnitNumbers: [],
    registrationDate: "2026-10-22",
    registeredThisMonth: false,
    status: "ACTIVE",
    source: "DEMO",
    activity: [
      { date: "2026-11-04", action: "Confirmed booking for Unit B-104" },
      { date: "2026-10-28", action: "Released hold on Unit B-103" },
    ],
    holdHistory: [
      {
        unitNumber: "B-104",
        tower: "Tower B",
        date: "2026-10-30",
        outcome: "Converted to Booking",
      },
      {
        unitNumber: "B-103",
        tower: "Tower B",
        date: "2026-10-25",
        outcome: "Released",
      },
    ],
  },
  {
    id: "BYR-1006",
    name: "Sneha Patwardhan",
    email: "sneha.patwardhan.demo@example.com",
    phone: "+91 98201 44582",
    assignedProject: "Green Valley Residency",
    unitsOnHold: 0,
    heldUnitNumbers: [],
    registrationDate: "2026-09-14",
    registeredThisMonth: false,
    status: "INACTIVE",
    source: "DEMO",
    activity: [
      { date: "2026-10-02", action: "Released hold on Unit A-203 after site visit" },
    ],
    holdHistory: [
      {
        unitNumber: "A-203",
        tower: "Tower A",
        date: "2026-09-24",
        outcome: "Released",
      },
    ],
  },
];

export const DEMO_BOOKINGS: DemoBookingRecord[] = [
  {
    id: "BK-2026-0142",
    buyerName: "Rohan Chatterjee",
    buyerEmail: "rohan.chatterjee.demo@example.com",
    buyerPhone: "+91 98201 44209",
    projectName: "Green Valley Residency",
    towerName: "Tower A",
    unitNumber: "A-101",
    bhk: 1,
    carpetArea: 615,
    bookingAmount: 5600000,
    bookingDate: "2026-11-26",
    status: "CONFIRMED",
    source: "DEMO",
    history: [
      { date: "2026-11-26", event: "Allotment confirmed & unit marked Booked", actor: "Builder Studio" },
      { date: "2026-11-22", event: "Booking token payment verified", actor: "Finance Desk" },
      { date: "2026-11-20", event: "Initial unit hold placed by buyer", actor: "Rohan Chatterjee" },
    ],
  },
  {
    id: "BK-2026-0158",
    buyerName: "Vikramaditya Joshi",
    buyerEmail: "vikram.joshi.demo@example.com",
    buyerPhone: "+91 98201 44490",
    projectName: "Green Valley Residency",
    towerName: "Tower B",
    unitNumber: "B-104",
    bhk: 3,
    carpetArea: 1290,
    bookingAmount: 12600000,
    bookingDate: "2026-11-04",
    status: "CONFIRMED",
    source: "DEMO",
    history: [
      { date: "2026-11-04", event: "Booking agreement countersigned", actor: "Builder Studio" },
      { date: "2026-10-30", event: "Hold converted to booking request", actor: "Vikramaditya Joshi" },
    ],
  },
  {
    id: "BK-2026-0174",
    buyerName: "Aarav Kulkarni",
    buyerEmail: "aarav.kulkarni.demo@example.com",
    buyerPhone: "+91 98201 44102",
    projectName: "Green Valley Residency",
    towerName: "Tower A",
    unitNumber: "A-402",
    bhk: 2,
    carpetArea: 960,
    bookingAmount: 8775000,
    bookingDate: "2026-12-12",
    status: "PENDING",
    source: "DEMO",
    history: [
      { date: "2026-12-12", event: "Unit on hold awaiting final booking confirmation", actor: "Aarav Kulkarni" },
    ],
  },
  {
    id: "BK-2026-0181",
    buyerName: "Meera Subramanian",
    buyerEmail: "meera.subramanian.demo@example.com",
    buyerPhone: "+91 98201 44315",
    projectName: "Green Valley Residency",
    towerName: "Tower A",
    unitNumber: "A-604",
    bhk: 3,
    carpetArea: 1290,
    bookingAmount: 13200000,
    bookingDate: "2026-12-13",
    status: "PENDING",
    source: "DEMO",
    history: [
      { date: "2026-12-13", event: "Documentation submitted for review", actor: "Meera Subramanian" },
    ],
  },
  {
    id: "BK-2026-0119",
    buyerName: "Sneha Patwardhan",
    buyerEmail: "sneha.patwardhan.demo@example.com",
    buyerPhone: "+91 98201 44582",
    projectName: "Green Valley Residency",
    towerName: "Tower A",
    unitNumber: "A-203",
    bhk: 2,
    carpetArea: 1025,
    bookingAmount: 9075000,
    bookingDate: "2026-10-02",
    status: "CANCELLED",
    source: "DEMO",
    history: [
      { date: "2026-10-02", event: "Reservation cancelled; unit returned to Available", actor: "Sneha Patwardhan" },
      { date: "2026-09-24", event: "Hold initiated", actor: "Sneha Patwardhan" },
    ],
  },
];

export const DEMO_MONTHLY_TRENDS = [
  { month: "Jul", bookings: 4, valueCr: 3.1 },
  { month: "Aug", bookings: 6, valueCr: 4.8 },
  { month: "Sep", bookings: 5, valueCr: 4.2 },
  { month: "Oct", bookings: 8, valueCr: 6.7 },
  { month: "Nov", bookings: 11, valueCr: 9.3 },
  { month: "Dec", bookings: 9, valueCr: 7.9 },
];
