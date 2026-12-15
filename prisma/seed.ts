import { PrismaClient, Facing, UnitStatus } from "@prisma/client";
import bcrypt from "bcryptjs";

const prisma = new PrismaClient();

function formatUnitNumber(code: string, floor: number, pos: number): string {
  return `${code}-${floor * 100 + pos}`;
}

async function main() {
  console.log("Seeding database...");

  const builderPasswordHash = await bcrypt.hash("Builder@123", 10);
  const buyerPasswordHash = await bcrypt.hash("Buyer@123", 10);

  const builder = await prisma.user.upsert({
    where: { email: "builder@test.com" },
    update: {
      name: "Apex Urban Developers",
      passwordHash: builderPasswordHash,
      role: "BUILDER",
    },
    create: {
      name: "Apex Urban Developers",
      email: "builder@test.com",
      passwordHash: builderPasswordHash,
      role: "BUILDER",
    },
  });

  const buyer = await prisma.user.upsert({
    where: { email: "buyer@test.com" },
    update: {
      name: "Aarav Kulkarni",
      passwordHash: buyerPasswordHash,
      role: "BUYER",
    },
    create: {
      name: "Aarav Kulkarni",
      email: "buyer@test.com",
      passwordHash: buyerPasswordHash,
      role: "BUYER",
    },
  });

  const secondaryBuyer = await prisma.user.upsert({
    where: { email: "ananya@test.com" },
    update: {
      name: "Ananya Sharma",
      passwordHash: buyerPasswordHash,
      role: "BUYER",
    },
    create: {
      name: "Ananya Sharma",
      email: "ananya@test.com",
      passwordHash: buyerPasswordHash,
      role: "BUYER",
    },
  });

  // Clear existing Green Valley Residency if re-seeding to keep seed deterministic
  const existingProject = await prisma.project.findFirst({
    where: { name: "Green Valley Residency", builderId: builder.id },
  });

  if (existingProject) {
    await prisma.project.delete({ where: { id: existingProject.id } });
  }

  const project = await prisma.project.create({
    data: {
      name: "Green Valley Residency",
      city: "Pune, Maharashtra",
      area: "Baner - Pashan Link Road, Pune",
      description:
        "Green Valley Residency is an eco-conscious residential enclave in Pune, Maharashtra featuring landscaped podium gardens, EV-ready covered parking, a rooftop infinity clubhouse, and thoughtfully ventilated 1, 2, and 3 BHK residences with panoramic hill views.",
      possessionDate: new Date("2027-12-15T00:00:00.000Z"),
      coverImage: "/images/green-valley.svg",
      builderId: builder.id,
    },
  });

  const towerConfigs = [
    { name: "Tower A", code: "A", floors: 10, unitsPerFloor: 4 },
    { name: "Tower B", code: "B", floors: 10, unitsPerFloor: 4 },
  ];

  const facings: Facing[] = ["EAST", "NORTH_EAST", "NORTH", "WEST"];
  const bhkByPos = [1, 2, 2, 3];
  const areaByPos = [645, 960, 1025, 1380];
  const basePriceByPos = [5600000, 8400000, 8950000, 12800000];

  const heldUnitIdsForPrimaryBuyer: string[] = [];
  const heldUnitIdsForSecondaryBuyer: string[] = [];

  for (const cfg of towerConfigs) {
    const tower = await prisma.tower.create({
      data: {
        name: cfg.name,
        code: cfg.code,
        totalFloors: cfg.floors,
        unitsPerFloor: cfg.unitsPerFloor,
        projectId: project.id,
      },
    });

    for (let floor = 1; floor <= cfg.floors; floor += 1) {
      for (let pos = 1; pos <= cfg.unitsPerFloor; pos += 1) {
        const idx = pos - 1;
        const floorRise = (floor - 1) * 125000;
        const unitNumber = formatUnitNumber(cfg.code, floor, pos);

        let status: UnitStatus = "AVAILABLE";

        // Realistic mixed inventory statuses across floors
        if (
          (cfg.code === "A" &&
            ((floor === 1 && pos <= 2) ||
              (floor === 2 && pos === 1) ||
              (floor === 3 && pos === 4) ||
              (floor === 5 && pos === 2) ||
              (floor === 7 && pos === 3) ||
              (floor === 9 && pos === 4))) ||
          (cfg.code === "B" &&
            ((floor === 1 && pos >= 3) ||
              (floor === 2 && pos === 2) ||
              (floor === 4 && pos === 1) ||
              (floor === 6 && pos === 4) ||
              (floor === 8 && pos === 2) ||
              (floor === 10 && pos === 4)))
        ) {
          status = "BOOKED";
        } else if (cfg.code === "A" && floor === 4 && pos === 2) {
          status = "ON_HOLD";
        } else if (
          (cfg.code === "A" && floor === 6 && pos === 3) ||
          (cfg.code === "B" && floor === 5 && pos === 1)
        ) {
          status = "ON_HOLD";
        }

        const unit = await prisma.unit.create({
          data: {
            unitNumber,
            floor,
            unitPosition: pos,
            bhk: bhkByPos[idx],
            carpetArea: areaByPos[idx],
            price: basePriceByPos[idx] + floorRise,
            facing: facings[idx],
            status,
            towerId: tower.id,
          },
        });

        if (cfg.code === "A" && floor === 4 && pos === 2) {
          heldUnitIdsForPrimaryBuyer.push(unit.id);
        }
        if (
          (cfg.code === "A" && floor === 6 && pos === 3) ||
          (cfg.code === "B" && floor === 5 && pos === 1)
        ) {
          heldUnitIdsForSecondaryBuyer.push(unit.id);
        }
      }
    }
  }

  const defaultHoldExpiry = new Date(Date.now() + 24 * 60 * 60 * 1000);

  for (const unitId of heldUnitIdsForPrimaryBuyer) {
    await prisma.unitHold.create({
      data: {
        unitId,
        buyerId: buyer.id,
        status: "ACTIVE",
        expiresAt: defaultHoldExpiry,
      },
    });
  }

  for (const unitId of heldUnitIdsForSecondaryBuyer) {
    await prisma.unitHold.create({
      data: {
        unitId,
        buyerId: secondaryBuyer.id,
        status: "ACTIVE",
        expiresAt: defaultHoldExpiry,
      },
    });
  }

  // Five additional realistic residential projects
  const additionalProjects: {
    name: string;
    city: string;
    area: string;
    description: string;
    possessionDate: string;
    towers: { name: string; code: string; floors: number; unitsPerFloor: number }[];
    basePrices: number[];
    areas: number[];
  }[] = [
    {
      name: "Skyline Crest Residences",
      city: "Pune, Maharashtra",
      area: "Wakad, Pune",
      description:
        "Contemporary high-rise living in Wakad offering glass-balcony residences, co-working sky lounges, solar-heated lap pools, and seamless Hinjewadi IT corridor connectivity.",
      possessionDate: "2028-04-20T00:00:00.000Z",
      towers: [
        { name: "Crest North", code: "CN", floors: 8, unitsPerFloor: 4 },
        { name: "Crest South", code: "CS", floors: 8, unitsPerFloor: 4 },
      ],
      basePrices: [7200000, 9600000, 10200000, 14500000],
      areas: [690, 1010, 1080, 1440],
    },
    {
      name: "The Emerald Courtyard",
      city: "Pune, Maharashtra",
      area: "Koregaon Park Annexe, Pune",
      description:
        "Boutique low-density luxury residences wrapped around a private botanical courtyard with concierge services, double-height foyers, and artisanal stone facades.",
      possessionDate: "2028-09-15T00:00:00.000Z",
      towers: [
        { name: "Emerald East", code: "EE", floors: 6, unitsPerFloor: 4 },
        { name: "Emerald West", code: "EW", floors: 6, unitsPerFloor: 4 },
      ],
      basePrices: [10500000, 13800000, 14600000, 19800000],
      areas: [780, 1150, 1220, 1680],
    },
    {
      name: "Harborview Heights",
      city: "Mumbai, Maharashtra",
      area: "Worli Sea Face, Mumbai",
      description:
        "Iconic coastal residential towers overlooking the Arabian Sea with acoustic double-glazed curtain walls, private deck balconies, and resident wellness club.",
      possessionDate: "2029-03-30T00:00:00.000Z",
      towers: [
        { name: "Oceanic Wing", code: "OW", floors: 10, unitsPerFloor: 4 },
        { name: "Marina Wing", code: "MW", floors: 10, unitsPerFloor: 4 },
      ],
      basePrices: [18500000, 26500000, 28900000, 41000000],
      areas: [820, 1240, 1340, 1890],
    },
    {
      name: "Aurelia Parkside",
      city: "Bengaluru, Karnataka",
      area: "Whitefield, Bengaluru",
      description:
        "Biophilic smart homes overlooking a landscaped central park in Whitefield with EV charging bays, rooftop observatory, and cross-ventilated corner suites.",
      possessionDate: "2028-06-10T00:00:00.000Z",
      towers: [
        { name: "Park Tower 1", code: "P1", floors: 8, unitsPerFloor: 4 },
        { name: "Park Tower 2", code: "P2", floors: 8, unitsPerFloor: 4 },
      ],
      basePrices: [7800000, 10800000, 11500000, 15900000],
      areas: [710, 1060, 1140, 1520],
    },
    {
      name: "Solstice Meridian",
      city: "Hyderabad, Telangana",
      area: "Financial District, Hyderabad",
      description:
        "Architectural twin towers engineered for urban executives in Hyderabad's Financial District featuring sky terraces, fitness pavilion, and 24/7 smart access.",
      possessionDate: "2028-11-25T00:00:00.000Z",
      towers: [
        { name: "Meridian Alpha", code: "MA", floors: 7, unitsPerFloor: 4 },
        { name: "Meridian Beta", code: "MB", floors: 7, unitsPerFloor: 4 },
      ],
      basePrices: [6850000, 9200000, 9850000, 13600000],
      areas: [670, 990, 1060, 1410],
    },
  ];

  for (const projCfg of additionalProjects) {
    const dup = await prisma.project.findFirst({
      where: { name: projCfg.name, builderId: builder.id },
    });
    if (dup) {
      await prisma.project.delete({ where: { id: dup.id } });
    }

    const createdProj = await prisma.project.create({
      data: {
        name: projCfg.name,
        city: projCfg.city,
        area: projCfg.area,
        description: projCfg.description,
        possessionDate: new Date(projCfg.possessionDate),
        coverImage: "/images/green-valley.svg",
        builderId: builder.id,
      },
    });

    for (const tCfg of projCfg.towers) {
      const createdTower = await prisma.tower.create({
        data: {
          name: tCfg.name,
          code: tCfg.code,
          totalFloors: tCfg.floors,
          unitsPerFloor: tCfg.unitsPerFloor,
          projectId: createdProj.id,
        },
      });

      const unitRows = [];
      for (let floor = 1; floor <= tCfg.floors; floor += 1) {
        for (let pos = 1; pos <= tCfg.unitsPerFloor; pos += 1) {
          const idx = pos - 1;
          const isBooked = (floor + pos) % 5 === 0 || (floor === 1 && pos === 1);
          unitRows.push({
            unitNumber: formatUnitNumber(tCfg.code, floor, pos),
            floor,
            unitPosition: pos,
            bhk: bhkByPos[idx],
            carpetArea: projCfg.areas[idx],
            price: projCfg.basePrices[idx] + (floor - 1) * 140000,
            facing: facings[idx],
            status: (isBooked ? "BOOKED" : "AVAILABLE") as UnitStatus,
            towerId: createdTower.id,
          });
        }
      }
      await prisma.unit.createMany({ data: unitRows });
    }
  }

  console.log("Seed completed:");
  console.log(`- Builder: builder@test.com / Builder@123`);
  console.log(`- Buyer:   buyer@test.com / Buyer@123 (holds ${heldUnitIdsForPrimaryBuyer.length} unit)`);
  console.log(`- Buyer 2: ananya@test.com / Buyer@123 (holds ${heldUnitIdsForSecondaryBuyer.length} units)`);
  console.log(`- Projects: ${project.name} + ${additionalProjects.length} new projects (6 total)`);
}

main()
  .catch((err) => {
    console.error("Seed error:", err);
    process.exit(1);
  })
  .finally(async () => {
    await prisma.$disconnect();
  });
