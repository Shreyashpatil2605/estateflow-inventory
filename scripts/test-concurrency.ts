import assert from "node:assert/strict";
import bcrypt from "bcryptjs";
import { prisma } from "../src/lib/prisma";
import {
  holdUnitForBuyer,
  releaseUnitHoldForBuyer,
} from "../src/lib/hold-service";
import { ApiError } from "../src/lib/api-response";

async function main() {
  console.log("Running unit hold concurrency & business rule verification...\n");

  const passwordHash = await bcrypt.hash("TestPass@123", 10);

  // Create isolated test buyers so seeded accounts stay untouched
  const testBuyers = await Promise.all(
    [1, 2, 3, 4, 5].map((i) =>
      prisma.user.upsert({
        where: { email: `concurrency.buyer${i}@test.com` },
        update: { role: "BUYER", passwordHash },
        create: {
          name: `Concurrency Buyer ${i}`,
          email: `concurrency.buyer${i}@test.com`,
          passwordHash,
          role: "BUYER",
        },
      })
    )
  );

  // Pick 5 available units and 1 booked unit from seeded inventory
  const availableUnits = await prisma.unit.findMany({
    where: { status: "AVAILABLE" },
    take: 5,
    orderBy: { unitNumber: "asc" },
  });
  const bookedUnit = await prisma.unit.findFirst({
    where: { status: "BOOKED" },
  });

  assert(
    availableUnits.length >= 5,
    "Expected at least 5 AVAILABLE seeded units to run concurrency test."
  );
  assert(bookedUnit, "Expected at least 1 BOOKED seeded unit.");

  const contestedUnit = availableUnits[0];

  try {
    // ------------------------------------------------------------------
    // Test 1: 5 different buyers simultaneously race to hold the SAME unit
    // ------------------------------------------------------------------
    const raceResults = await Promise.allSettled(
      testBuyers.map((buyer) => holdUnitForBuyer(contestedUnit.id, buyer.id))
    );

    const raceSuccesses = raceResults.filter((r) => r.status === "fulfilled");
    const raceFailures = raceResults.filter((r) => r.status === "rejected");

    assert.equal(
      raceSuccesses.length,
      1,
      `Expected exactly 1 buyer to win race on ${contestedUnit.unitNumber}, got ${raceSuccesses.length}`
    );
    assert.equal(raceFailures.length, 4);

    for (const failed of raceFailures) {
      assert(failed.reason instanceof ApiError);
      assert.equal(failed.reason.status, 409);
    }

    const activeOnContested = await prisma.unitHold.findMany({
      where: { unitId: contestedUnit.id, status: "ACTIVE" },
    });
    assert.equal(activeOnContested.length, 1);

    const winnerBuyerId = activeOnContested[0].buyerId;
    const loserBuyer = testBuyers.find((b) => b.id !== winnerBuyerId)!;

    console.log(
      `PASS [Test 1]: 5 concurrent holds on ${contestedUnit.unitNumber} -> 1 succeeded, 4 rejected (409 Conflict).`
    );

    // ------------------------------------------------------------------
    // Test 2: Another buyer cannot release someone else's hold
    // ------------------------------------------------------------------
    await assert.rejects(
      () => releaseUnitHoldForBuyer(contestedUnit.id, loserBuyer.id),
      (err: unknown) => err instanceof ApiError && err.status === 403
    );
    console.log(
      "PASS [Test 2]: Cross-buyer release rejected with 403 Forbidden."
    );

    // Release contested unit by winner so it returns to AVAILABLE
    const released = await releaseUnitHoldForBuyer(
      contestedUnit.id,
      winnerBuyerId
    );
    assert.equal(released.unit.status, "AVAILABLE");
    console.log(
      "PASS [Test 3]: Owner released hold -> unit status returned to AVAILABLE."
    );

    // ------------------------------------------------------------------
    // Test 4: Same buyer fires 4 simultaneous hold requests (max 2 limit)
    // ------------------------------------------------------------------
    const singleBuyer = testBuyers[0];
    const fourUnits = availableUnits.slice(1, 5);

    const multiHoldResults = await Promise.allSettled(
      fourUnits.map((u) => holdUnitForBuyer(u.id, singleBuyer.id))
    );

    const multiSuccesses = multiHoldResults.filter(
      (r) => r.status === "fulfilled"
    );
    const multiFailures = multiHoldResults.filter(
      (r) => r.status === "rejected"
    );

    assert.equal(
      multiSuccesses.length,
      2,
      `Expected max 2 holds for same buyer under concurrent load, got ${multiSuccesses.length}`
    );
    assert.equal(multiFailures.length, 2);

    const buyerActiveCount = await prisma.unitHold.count({
      where: { buyerId: singleBuyer.id, status: "ACTIVE" },
    });
    assert.equal(buyerActiveCount, 2);

    console.log(
      "PASS [Test 4]: 4 concurrent hold requests by same buyer -> 2 succeeded, 2 rejected (max 2 limit enforced atomically)."
    );

    // ------------------------------------------------------------------
    // Test 5: Booked unit cannot be held
    // ------------------------------------------------------------------
    await assert.rejects(
      () => holdUnitForBuyer(bookedUnit.id, testBuyers[1].id),
      (err: unknown) => err instanceof ApiError && err.status === 409
    );
    console.log(
      `PASS [Test 5]: Hold attempt on BOOKED unit ${bookedUnit.unitNumber} rejected with 409 Conflict.`
    );
  } finally {
    // Cleanup temporary holds & test buyer accounts
    const testBuyerIds = testBuyers.map((b) => b.id);
    const activeTestHolds = await prisma.unitHold.findMany({
      where: { buyerId: { in: testBuyerIds }, status: "ACTIVE" },
      select: { unitId: true },
    });

    if (activeTestHolds.length > 0) {
      await prisma.unit.updateMany({
        where: { id: { in: activeTestHolds.map((h) => h.unitId) } },
        data: { status: "AVAILABLE" },
      });
    }

    await prisma.unitHold.deleteMany({
      where: { buyerId: { in: testBuyerIds } },
    });
    await prisma.user.deleteMany({
      where: { id: { in: testBuyerIds } },
    });
  }

  console.log("\nAll concurrency and business-rule checks passed!");
}

main()
  .catch((err) => {
    console.error("Concurrency test failed:", err);
    process.exit(1);
  })
  .finally(async () => {
    await prisma.$disconnect();
  });
