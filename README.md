# EstateFlow — Real Estate Builder & Unit Inventory Management
<img width="2000" height="1600" alt="Untitled design (1)" src="https://github.com/user-attachments/assets/8a9f9158-81f8-4d85-893f-8dbc94b1cf69" />




EstateFlow is a full-stack **Real Estate Builder Project Management & Unit Inventory Management** SaaS platform built with **Next.js (App Router)**, **TypeScript**, **Tailwind CSS**, **React Three Fiber (Three.js)**, **PostgreSQL**, and **Prisma ORM**.

It enables real estate builders (`BUILDER`) to manage residential projects, towers, floor-wise unit generation, custom building images, analytics, and bookings—while allowing homebuyers (`BUYER`) to explore projects via an interactive **3D Building Viewer** and **2D Floor × Unit Grid** and atomically hold up to **2 available units** for 24 hours without double-booking race conditions.

---

## Key Features

- **Role-Based Authentication & Account Settings**
  - Email/password registration and login with `bcryptjs` password hashing and `httpOnly` signed JWT cookies (`jose`).
  - Route & API enforcement via Next.js Middleware (`src/middleware.ts`) and server-side guards (`requireSession`, `requireRole`).
  - In-app **Settings** for **Light Mode** (Warm Ivory & Emerald) / **Dark Mode** (Charcoal & Emerald), **Company / Account Name** editing (`PATCH /api/auth/me`), **Change Password** (`POST /api/auth/change-password`), and session logout.
- **Builder Studio (`/builder/*`)**
  - **Real-Time Portfolio, Buyers, Bookings & Reports**: Live KPI cards, interactive visualizations (Available vs On-Hold vs Booked, Tower-Wise Occupancy, Project-Wise Inventory, BHK Distribution), live registered **Buyers Directory** (`GET /api/builder/buyers`), and **Bookings Ledger** (`GET /api/builder/bookings`), all powered by PostgreSQL and auto-synced every 10 seconds + on tab focus (`src/hooks/useLivePolling.ts`).
  - **Project & Tower Management**: Create, edit, and safely delete projects/towers (deletion blocked when units are `ON_HOLD` or `BOOKED`).
  - **Custom Building Image Upload**: Upload `JPG`, `JPEG`, `PNG`, or `WEBP` images (max 5 MB) to Supabase Storage (`project-images` bucket) or local storage in dev, with live preview, replace/remove controls, and automatic fallback to `/images/green-valley.svg`.
  - **Automatic Unit Generation**: Generate floor-wise units (`A-101`, `A-102`, ..., `A-1004`) with duplicate prevention.
  - **Unit Management**: Update BHK, carpet area, price, facing direction, and booking status (`AVAILABLE`, `ON_HOLD`, `BOOKED`).
- **Buyer Portal (`/buyer/*`)**
  - **3D Building Viewer & 2D Inventory Grid**: Rotate/zoom architectural 3D towers with floor explorer, hover tooltips, WebGL fallback, and color-coded statuses (**Emerald** = Available, **Amber** = On Hold, **Coral** = Booked, **Purple** = Selected / Held by You).
  - **Unit Details & Pricing**: Automatic `Price per sq ft = Unit Price / Carpet Area` calculation.
  - **My Holds (`/buyer/my-holds`)**: Live 24-hour countdown badge (`Expires in HHh MMm SSs`) with automatic server & UI release when expired, plus manual release.

---

## Setup Steps

### 1. Prerequisites
- **Node.js** 20+
- **PostgreSQL** 15+ (local or hosted, e.g., Supabase)

### 2. Install Dependencies
```bash
npm install
```

### 3. Configure Environment Variables
Copy `.env.example` to `.env` and fill in your values:
```env
# Pooled connection string (used by Prisma at runtime)
DATABASE_URL="postgresql://postgres:postgres@localhost:5432/realestate_inventory?pgbouncer=true&connection_limit=1"

# Direct connection string (used by Prisma migrations)
DIRECT_URL="postgresql://postgres:postgres@localhost:5432/realestate_inventory"

# Secret for signing JWT session cookies (minimum 16 chars; 32+ random bytes recommended)
JWT_SECRET="replace-with-a-long-random-secret"

# Optional public app URL
NEXT_PUBLIC_APP_URL="http://localhost:3000"

# Optional: Supabase Storage for Builder building-image uploads (bucket: project-images)
SUPABASE_URL="https://your-project-ref.supabase.co"
SUPABASE_SERVICE_ROLE_KEY="your-supabase-service-role-key"
```

### 4. Apply Database Migrations & Seed Data
```bash
npx prisma migrate deploy
npm run db:seed
```
This creates all tables, enums, indexes, and the partial unique constraint, and seeds **6 projects** (`Green Valley Residency` + 5 additional multi-tower residential projects) along with demo accounts:

| Role | Email | Password |
| :--- | :--- | :--- |
| **Builder** | `builder@test.com` | `Builder@123` |
| **Buyer** | `buyer@test.com` | `Buyer@123` |
| **Buyer (Secondary)** | `ananya@test.com` | `Buyer@123` |

### 5. Run the Application
```bash
# Development
npm run dev

# Production build & start
npm run build
npm run start
```

### 6. Run Verification & Concurrency Tests
```bash
npm run typecheck
npm run lint
npm run test:concurrency
```

---

## Database Schema & Design Rationale

### Entity-Relationship Diagram
```mermaid
erDiagram
    User ||--o{ Project : "builds (BuilderProjects)"
    User ||--o{ UnitHold : "places (BuyerHolds)"
    Project ||--o{ Tower : "contains"
    Tower ||--o{ Unit : "contains"
    Unit ||--o{ UnitHold : "tracked by"

    User {
        string id PK
        string name
        string email UK
        string passwordHash
        Role role
        datetime createdAt
        datetime updatedAt
    }

    Project {
        string id PK
        string name
        string city
        string area
        string description
        datetime possessionDate
        string coverImage
        string builderId FK
        datetime createdAt
        datetime updatedAt
    }

    Tower {
        string id PK
        string name
        string code
        int totalFloors
        int unitsPerFloor
        string projectId FK
        datetime createdAt
        datetime updatedAt
    }

    Unit {
        string id PK
        string unitNumber
        int floor
        int unitPosition
        int bhk
        float carpetArea
        decimal price
        Facing facing
        UnitStatus status
        string towerId FK
        datetime createdAt
        datetime updatedAt
    }

    UnitHold {
        string id PK
        string unitId FK
        string buyerId FK
        HoldStatus status
        datetime heldAt
        datetime expiresAt
        datetime releasedAt
        datetime createdAt
        datetime updatedAt
    }
```

### Table Summary

| Table | Key Columns & Types | Constraints & Indexes | Purpose |
| :--- | :--- | :--- | :--- |
| **`User`** | `id` (cuid), `name`, `email`, `passwordHash`, `role` (`BUILDER \| BUYER`) | `email` UNIQUE, `@@index([role])` | Stores authenticated builders and buyers. |
| **`Project`** | `id`, `name`, `city`, `area`, `description` (Text), `possessionDate`, `coverImage?`, `builderId` | `builderId` FK (`ON DELETE CASCADE`), `@@index([builderId])`, `@@index([city])` | Residential developments owned by a builder; `coverImage` stores a public URL or path (never binary blobs). |
| **`Tower`** | `id`, `name`, `code`, `totalFloors`, `unitsPerFloor`, `projectId` | `projectId` FK (`ON DELETE CASCADE`), `@@unique([projectId, name])`, `@@unique([projectId, code])` | Individual towers within a project; unique codes (`A`, `B`, `CN`) drive unit numbering. |
| **`Unit`** | `id`, `unitNumber`, `floor`, `unitPosition`, `bhk`, `carpetArea`, `price` (`Decimal(14,2)`), `facing`, `status` (`AVAILABLE \| ON_HOLD \| BOOKED`), `towerId` | `towerId` FK (`ON DELETE CASCADE`), `@@unique([towerId, unitNumber])`, `@@unique([towerId, floor, unitPosition])`, `@@index([towerId, floor])`, `@@index([towerId, status])` | Individual apartments; composite unique keys make duplicate unit generation impossible. |
| **`UnitHold`** | `id`, `unitId`, `buyerId`, `status` (`ACTIVE \| RELEASED \| CONVERTED`), `heldAt`, `expiresAt`, `releasedAt?` | `unitId` & `buyerId` FKs (`ON DELETE CASCADE`), `@@index([buyerId, status])`, `@@index([unitId, status])`, `@@index([status, expiresAt])`, plus partial unique index `"UnitHold_unitId_active_key"` | Audit-friendly reservation history and 24-hour expiration tracking for holds. |

### Why It Was Designed This Way
1. **Normalized 3NF Hierarchy (`Project → Tower → Unit`)**: Avoids repeating project/tower metadata across hundreds of unit rows and allows fast tower-level aggregations and cascading deletes (guarded at the API layer when active holds or bookings exist).
2. **Separate `UnitHold` Table + `Unit.status`**: Keeping `Unit.status` on `Unit` makes inventory grid and 3D queries fast with a single indexed scan (`[towerId, status]`), while `UnitHold` preserves full reservation history (`ACTIVE`, `RELEASED`, `CONVERTED`), buyer ownership, and `expiresAt` expiration timestamps.
3. **Exact Monetary Precision (`Decimal(14, 2)`)**: Prices are stored as `DECIMAL(14,2)` in PostgreSQL rather than floating-point numbers to prevent rounding errors in INR crore/lakh calculations and price-per-sq-ft metrics.
4. **URL-Only Image Storage (`coverImage`)**: Images are stored in Supabase Storage (`project-images` bucket) or static assets (`/images/green-valley.svg`), keeping PostgreSQL lightweight and fast.

---

## How Double Holds & Race Conditions Are Prevented

All hold operations are executed in [`src/lib/hold-service.ts`](src/lib/hold-service.ts) using a **3-layer defense** inside PostgreSQL:

1. **Expired Hold Cleanup Before Locking (`releaseExpiredHolds`)**
   - An atomic PostgreSQL CTE (`WITH expired AS (UPDATE "UnitHold" ... WHERE status = 'ACTIVE' AND "expiresAt" <= NOW() RETURNING "unitId") UPDATE "Unit" ...`) releases expired holds and restores units to `AVAILABLE` before evaluating availability or hold quotas.
2. **Deterministic Pessimistic Row Locking (`SELECT ... FOR UPDATE`)**
   - Inside `prisma.$transaction`, `holdUnitForBuyer(unitId, buyerId)` always locks rows in the same order—**`User` first, then `Unit` second**:
     - Locking the `User` row serializes concurrent requests from the *same buyer*, guaranteeing the **2-unit maximum** (`MAX_ACTIVE_HOLDS_PER_BUYER = 2`) is checked and enforced atomically even when 4+ requests arrive simultaneously.
     - Locking the `Unit` row serializes concurrent requests from *different buyers* targeting the *same unit*, rejecting `BOOKED` or `ON_HOLD` units with `409 Conflict`.
     - Consistent lock ordering (`User -> Unit`) eliminates deadlocks.
3. **PostgreSQL Partial Unique Index (`"UnitHold_unitId_active_key"`)**
   - Enforced at the database engine level on `UnitHold("unitId") WHERE status = 'ACTIVE'`. Even if application code were bypassed, PostgreSQL physically rejects two `ACTIVE` holds on the same unit while still allowing multiple historical `RELEASED` or `CONVERTED` rows.

This is verified by `npm run test:concurrency` (`scripts/test-concurrency.ts`), which fires 5 simultaneous hold requests at the same unit (`1` succeeds, `4` return `409`) and 4 simultaneous hold requests from the same buyer (`2` succeed, `2` return `409`).

---

## What I'd Improve With More Time

1. **Dedicated `Booking` & Historical Snapshot Models**: Add a dedicated `Booking` table tracking token amounts, payment milestones, and buyer contact numbers, plus monthly historical snapshots to replace the remaining demonstration trend charts in **Reports & Analytics** (`DEMO_MONTHLY_TRENDS`).
2. **Proactive Scheduled Hold Expiration & Notifications**: Add a scheduled cron job (`pg_cron` or Vercel Cron) to sweep expired holds proactively and send email/in-app warnings 2 hours before a buyer's hold expires.
3. **Real CSV / PDF Report Exports**: Wire the **Reports & Analytics** export buttons to generate downloadable inventory, tower-occupancy, and booking summary reports.
4. **Bulk Unit Pricing & Floor-Plan Attachments**: Allow builders to select multiple units (e.g., an entire floor or BHK type) to update pricing in bulk, and attach per-BHK floor-plan diagrams for buyers.
5. **Automated CI/CD Pipeline**: Add a GitHub Actions workflow running `typecheck`, `lint`, `next build`, `test:concurrency`, and Playwright E2E tests on every pull request.
