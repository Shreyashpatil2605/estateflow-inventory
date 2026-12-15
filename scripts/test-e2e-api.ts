import assert from "node:assert/strict";
import { PrismaClient } from "@prisma/client";

const prisma = new PrismaClient();
const BASE_URL = process.env.TEST_BASE_URL || "http://127.0.0.1:3100";

function extractCookie(setCookieHeader: string | null): string {
  assert(setCookieHeader, "Expected Set-Cookie header");
  return setCookieHeader.split(";")[0];
}

async function apiFetch(
  path: string,
  options: RequestInit & { cookie?: string } = {}
) {
  const headers = new Headers(options.headers);
  if (options.cookie) {
    headers.set("Cookie", options.cookie);
  }
  if (options.body && !headers.has("Content-Type")) {
    headers.set("Content-Type", "application/json");
  }
  const res = await fetch(`${BASE_URL}${path}`, {
    ...options,
    headers,
    redirect: "manual",
  });
  const text = await res.text();
  let json: Record<string, unknown> = {};
  try {
    json = text ? JSON.parse(text) : {};
  } catch {
    json = { raw: text };
  }
  return { status: res.status, headers: res.headers, json };
}

async function main() {
  console.log(`Testing live Next.js server at ${BASE_URL}...\n`);

  // 1. Health, invalid cookie & unauthenticated guard
  const health = await apiFetch("/api/health");
  assert.equal(health.status, 200);
  assert.equal(health.json.ok, true);

  const unauthProjects = await apiFetch("/api/projects");
  assert.equal(unauthProjects.status, 401);

  const badCookieProjects = await apiFetch("/api/projects", {
    cookie: "estateflow_session=invalid.tampered.jwt",
  });
  assert.equal(badCookieProjects.status, 401);
  console.log("PASS: /api/health connected & unauthenticated/tampered JWT rejected (401).");

  // 2. Login as seeded builder & seeded buyer + verify cookie security attributes
  const builderLogin = await apiFetch("/api/auth/login", {
    method: "POST",
    body: JSON.stringify({
      email: "builder@test.com",
      password: "Builder@123",
    }),
  });
  assert.equal(builderLogin.status, 200);
  const builderSetCookie = builderLogin.headers.get("set-cookie") || "";
  assert(builderSetCookie.toLowerCase().includes("httponly"), "Cookie must be HttpOnly");
  assert(builderSetCookie.toLowerCase().includes("samesite=lax"), "Cookie must include SameSite=Lax");
  const builderCookie = extractCookie(builderSetCookie);

  const buyerLogin = await apiFetch("/api/auth/login", {
    method: "POST",
    body: JSON.stringify({
      email: "buyer@test.com",
      password: "Buyer@123",
    }),
  });
  assert.equal(buyerLogin.status, 200);
  const buyerCookie = extractCookie(buyerLogin.headers.get("set-cookie"));

  // Register a fresh second buyer for concurrent HTTP hold test
  const uniqueEmail = `e2e.buyer.${Date.now()}@test.com`;
  const buyer2Reg = await apiFetch("/api/auth/register", {
    method: "POST",
    body: JSON.stringify({
      name: "E2E Buyer 2",
      email: uniqueEmail,
      password: "Password@123",
      role: "BUYER",
    }),
  });
  assert.equal(buyer2Reg.status, 201);
  const buyer2Cookie = extractCookie(buyer2Reg.headers.get("set-cookie"));
  console.log("PASS: Builder login, Buyer login, and Buyer registration succeeded.");

  // 3. Role-based authorization checks
  const buyerAnalytics = await apiFetch("/api/builder/analytics", {
    cookie: buyerCookie,
  });
  assert.equal(buyerAnalytics.status, 403);

  const buyerCreateProject = await apiFetch("/api/projects", {
    method: "POST",
    cookie: buyerCookie,
    body: JSON.stringify({
      name: "Unauthorized Project",
      city: "Pune",
      area: "Baner",
      description: "Should fail with 403 Forbidden",
      possessionDate: "2028-01-01",
    }),
  });
  assert.equal(buyerCreateProject.status, 403);
  console.log("PASS: Buyer blocked from builder-only routes (403 Forbidden).");

  // 4. Builder Analytics + Project/Tower/Unit CRUD & Duplicate-safe Generation
  const analytics = await apiFetch("/api/builder/analytics", {
    cookie: builderCookie,
  });
  assert.equal(analytics.status, 200);
  const summary = analytics.json.summary as Record<string, number>;
  assert(summary.totalProjects >= 1);
  assert(summary.totalUnits >= 80);

  const createdProj = await apiFetch("/api/projects", {
    method: "POST",
    cookie: builderCookie,
    body: JSON.stringify({
      name: "E2E Test Heights",
      city: "Pune, Maharashtra",
      area: "Kharadi",
      description: "Temporary automated test project for full lifecycle check.",
      possessionDate: "2028-08-01",
    }),
  });
  assert.equal(createdProj.status, 201);
  const projId = (createdProj.json.project as { id: string }).id;

  const createdTower = await apiFetch(`/api/projects/${projId}/towers`, {
    method: "POST",
    cookie: builderCookie,
    body: JSON.stringify({ name: "Tower Z", code: "Z" }),
  });
  assert.equal(createdTower.status, 201);
  const towerId = (createdTower.json.tower as { id: string }).id;

  // Validation checks for invalid floors, unit counts, prices, carpet area, empty PATCH, malformed JSON
  const invalidGenFloors = await apiFetch(`/api/towers/${towerId}/generate-units`, {
    method: "POST",
    cookie: builderCookie,
    body: JSON.stringify({ floors: 0, unitsPerFloor: 4 }),
  });
  assert.equal(invalidGenFloors.status, 400);

  const invalidGenUnits = await apiFetch(`/api/towers/${towerId}/generate-units`, {
    method: "POST",
    cookie: builderCookie,
    body: JSON.stringify({ floors: 2, unitsPerFloor: 50 }),
  });
  assert.equal(invalidGenUnits.status, 400);

  const malformedJson = await fetch(`${BASE_URL}/api/projects/${projId}`, {
    method: "PATCH",
    headers: {
      Cookie: builderCookie,
      "Content-Type": "application/json",
    },
    body: "{bad-json",
  });
  assert.equal(malformedJson.status, 400);

  // Generate 2 floors x 3 units = 6 units
  const gen1 = await apiFetch(`/api/towers/${towerId}/generate-units`, {
    method: "POST",
    cookie: builderCookie,
    body: JSON.stringify({
      floors: 2,
      unitsPerFloor: 3,
      defaultBhk: 2,
      defaultCarpetArea: 1000,
      defaultPrice: 9000000,
      defaultFacing: "EAST",
    }),
  });
  assert.equal(gen1.status, 201);
  assert.equal(gen1.json.createdCount, 6);

  // Re-run generation -> 0 duplicates created, 6 skipped
  const gen2 = await apiFetch(`/api/towers/${towerId}/generate-units`, {
    method: "POST",
    cookie: builderCookie,
    body: JSON.stringify({
      floors: 2,
      unitsPerFloor: 3,
      defaultBhk: 2,
      defaultCarpetArea: 1000,
      defaultPrice: 9000000,
      defaultFacing: "EAST",
    }),
  });
  assert.equal(gen2.status, 201);
  assert.equal(gen2.json.createdCount, 0);
  assert.equal(gen2.json.skippedCount, 6);

  const inventory = await apiFetch(`/api/towers/${towerId}/inventory`, {
    cookie: builderCookie,
  });
  assert.equal(inventory.status, 200);
  const units = inventory.json.units as Array<{
    id: string;
    unitNumber: string;
    pricePerSqFt: number;
  }>;
  assert.equal(units.length, 6);
  assert.equal(units[0].unitNumber, "Z-101");
  assert.equal(units[0].pricePerSqFt, 9000);
  console.log(
    "PASS: Project, Tower, duplicate-safe Unit Generation (Z-101..Z-203), and Price/sq ft verified."
  );

  // 5. Buyer vs Builder unit edit guard & invalid price/area checks
  const targetUnitId = units[0].id;
  const secondUnitId = units[1].id;
  const buyerPatchUnit = await apiFetch(`/api/units/${targetUnitId}`, {
    method: "PATCH",
    cookie: buyerCookie,
    body: JSON.stringify({ price: 1000 }),
  });
  assert.equal(buyerPatchUnit.status, 403);

  const invalidPricePatch = await apiFetch(`/api/units/${targetUnitId}`, {
    method: "PATCH",
    cookie: builderCookie,
    body: JSON.stringify({ price: -5000 }),
  });
  assert.equal(invalidPricePatch.status, 400);

  const invalidAreaPatch = await apiFetch(`/api/units/${targetUnitId}`, {
    method: "PATCH",
    cookie: builderCookie,
    body: JSON.stringify({ carpetArea: 0 }),
  });
  assert.equal(invalidAreaPatch.status, 400);

  const emptyPatch = await apiFetch(`/api/units/${targetUnitId}`, {
    method: "PATCH",
    cookie: builderCookie,
    body: JSON.stringify({}),
  });
  assert.equal(emptyPatch.status, 400);
  console.log("PASS: Invalid floors/units/price/carpetArea/empty PATCH/malformed JSON rejected (400).");

  const builderHoldAttempt = await apiFetch(`/api/units/${targetUnitId}/hold`, {
    method: "POST",
    cookie: builderCookie,
  });
  assert.equal(builderHoldAttempt.status, 403);

  // 6. Simultaneous HTTP Hold Race between Buyer 1 and Buyer 2 on targetUnitId
  const [holdRes1, holdRes2] = await Promise.all([
    apiFetch(`/api/units/${targetUnitId}/hold`, {
      method: "POST",
      cookie: buyerCookie,
    }),
    apiFetch(`/api/units/${targetUnitId}/hold`, {
      method: "POST",
      cookie: buyer2Cookie,
    }),
  ]);

  const statuses = [holdRes1.status, holdRes2.status].sort((a, b) => a - b);
  assert.deepEqual(
    statuses,
    [201, 409],
    `Expected [201, 409] on concurrent HTTP holds, got ${statuses}`
  );
  const winnerCookie = holdRes1.status === 201 ? buyerCookie : buyer2Cookie;
  const loserCookie = holdRes1.status === 201 ? buyer2Cookie : buyerCookie;

  // Loser cannot release winner's hold
  const crossRelease = await apiFetch(`/api/units/${targetUnitId}/release`, {
    method: "POST",
    cookie: loserCookie,
  });
  assert.equal(crossRelease.status, 403);

  // Tower & Project deletion blocked while unit is ON_HOLD
  const blockedTowerDelete = await apiFetch(`/api/towers/${towerId}`, {
    method: "DELETE",
    cookie: builderCookie,
  });
  assert.equal(blockedTowerDelete.status, 409);

  const blockedDelete = await apiFetch(`/api/projects/${projId}`, {
    method: "DELETE",
    cookie: builderCookie,
  });
  assert.equal(blockedDelete.status, 409);

  // Winner releases hold -> unit becomes AVAILABLE
  const validRelease = await apiFetch(`/api/units/${targetUnitId}/release`, {
    method: "POST",
    cookie: winnerCookie,
  });
  assert.equal(validRelease.status, 200);

  // Buyer 2 holds secondUnitId, then Builder marks it BOOKED -> hold converts & tower delete blocked
  const buyer2Hold = await apiFetch(`/api/units/${secondUnitId}/hold`, {
    method: "POST",
    cookie: buyer2Cookie,
  });
  assert.equal(buyer2Hold.status, 201);

  const builderBook = await apiFetch(`/api/units/${secondUnitId}`, {
    method: "PATCH",
    cookie: builderCookie,
    body: JSON.stringify({ status: "BOOKED" }),
  });
  assert.equal(builderBook.status, 200);

  const buyer2HoldsAfterBook = await apiFetch("/api/my-holds", {
    cookie: buyer2Cookie,
  });
  assert.equal(buyer2HoldsAfterBook.status, 200);
  assert.equal(buyer2HoldsAfterBook.json.activeCount, 0);

  // Revert booked unit to AVAILABLE so project deletion is permitted
  const unbook = await apiFetch(`/api/units/${secondUnitId}`, {
    method: "PATCH",
    cookie: builderCookie,
    body: JSON.stringify({ status: "AVAILABLE" }),
  });
  assert.equal(unbook.status, 200);

  const cleanDelete = await apiFetch(`/api/projects/${projId}`, {
    method: "DELETE",
    cookie: builderCookie,
  });
  assert.equal(cleanDelete.status, 200);
  console.log(
    "PASS: Concurrent HTTP race ([201, 409]), cross-buyer release (403), builder BOOKED conversion, tower/project delete guards (409 -> 200), and cleanup verified."
  );

  await prisma.user.deleteMany({
    where: { email: { startsWith: "e2e.buyer." } },
  });
  await prisma.$disconnect();

  console.log("\nAll live end-to-end API checks passed!");
}

main().catch(async (err) => {
  await prisma.$disconnect();
  console.error("E2E verification failed:", err);
  process.exit(1);
});
