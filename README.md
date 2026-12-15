# EstateFlow — Real Estate Builder Project & Unit Inventory Management

EstateFlow is a full-stack Real Estate Builder Project Management and Unit Inventory Management web application built with **Next.js (App Router)**, **TypeScript**, **Tailwind CSS**, **PostgreSQL**, and **Prisma ORM**. It enables real estate developers (`BUILDER`) to manage residential projects, towers, floor-wise unit generation, and booking statuses, while allowing homebuyers (`BUYER`) to explore projects through an interactive floor-by-floor inventory grid and atomically hold up to 2 available units without race conditions.

---

## Features

### Authentication & Role-Based Access Control
- Email & password registration and login with `bcryptjs` password hashing.
- Signed `httpOnly` JWT session cookies (`jose`) protected via Next.js Middleware (`src/middleware.ts`) and server-side API route guards (`src/lib/auth.ts`).
- Strict separation between **Builder** (`/builder/*`) and **Buyer** (`/buyer/*`) portals and API endpoints.

### Builder Dashboard
- **Portfolio Analytics**: Live totals for projects, towers, total units, available units, units on hold, and booked units, plus a **Tower-Wise Inventory Statistics** breakdown.
- **Project Management**: Create, edit, and delete projects (deletion is safely blocked when units are `BOOKED` or `ON_HOLD`).
- **Tower Management**: Add, edit, and delete towers (deletion blocked when booked/held units exist).
- **Automatic Unit Generation**: Select a tower, specify number of floors and units per floor, preview unit numbering (`A-101`, `A-102`, ..., `A-1004`), and generate units automatically while preventing duplicates.
- **Unit Management**: Edit BHK configuration (1, 2, or 3 BHK), carpet area (sq ft), unit price, facing direction, and unit status (`AVAILABLE`, `ON_HOLD`, `BOOKED`). Transitioning an `ON_HOLD` unit to `AVAILABLE` or `BOOKED` closes any active hold record atomically.

### Buyer Portal & Interactive Inventory Grid
- **Project Listing**: Searchable catalog of residential developments displaying cover image, location, starting price, possession date, and live available unit counts.
- **Interactive Floor × Unit Matrix**:
  - Floors displayed as rows and unit positions as columns.
  - Colour-coded statuses: **Green** = Available, **Yellow/Amber** = On Hold (with a `Yours` badge for the buyer's own holds), **Red/Rose** = Booked.
  - Filterable by status and BHK configuration with floor-order toggle.
- **Unit Details Modal**: Displays unit number, tower, floor, BHK, carpet area, price, facing, and automatically calculated **Price per sq ft** (`Unit Price / Carpet Area`).
- **My Holds Page**: Dedicated view (`/buyer/my-holds`) showing active held units (`X / 2`), project & tower details, pricing metrics, hold status, and one-click release.

---

## Technology Stack

- **Frontend**: Next.js 15 (App Router), React 19, TypeScript, Tailwind CSS, Lucide React
- **Backend**: Next.js API Route Handlers (Node.js runtime), Zod validation
- **Database**: PostgreSQL, Prisma ORM (`@prisma/client`)
- **Auth & Security**: `bcryptjs`, `jose` (HS256 JWT in `httpOnly` cookie)

---

## Folder Structure

```text
├── prisma/
│   ├── migrations/              # Versioned PostgreSQL migrations + partial unique index
│   ├── schema.prisma            # Normalized User, Project, Tower, Unit, UnitHold models
│   └── seed.ts                  # Realistic seed script (Green Valley Residency + test users)
├── public/
│   └── images/green-valley.svg  # Curated architectural cover illustration
├── scripts/
│   └── test-concurrency.ts      # Concurrent hold & business rule verification suite
├── src/
│   ├── app/
│   │   ├── api/                 # Auth, Projects, Towers, Units, Holds, Analytics APIs
│   │   ├── builder/             # Builder dashboard & project/tower/unit management pages
│   │   ├── buyer/               # Buyer project listing, inventory grid, and My Holds page
│   │   ├── login/               # Login page with quick demo credentials
│   │   ├── register/            # Role-selectable registration page
│   │   └── page.tsx             # Server-side role-based redirect
│   ├── components/              # Reusable Navbar, InventoryGrid, UnitDetailsModal, etc.
│   ├── lib/                     # Prisma client, auth, validators, formatting, hold-service
│   ├── types/                   # Shared TypeScript interfaces
│   └── middleware.ts            # Edge route protection by JWT & role
├── .env.example                 # Environment variable template
└── package.json
```

---

## Database Schema & Relationships

The schema in `prisma/schema.prisma` defines 5 normalized models:

1. **`User`** (`id`, `name`, `email` unique, `passwordHash`, `role`: `BUILDER | BUYER`)
   - One-to-many with `Project` (`BuilderProjects`)
   - One-to-many with `UnitHold` (`BuyerHolds`)
2. **`Project`** (`id`, `name`, `city`, `area`, `description`, `possessionDate`, `coverImage`, `builderId`)
   - Belongs to `User` (`builderId`)
   - One-to-many with `Tower` (cascade delete)
3. **`Tower`** (`id`, `name`, `code`, `totalFloors`, `unitsPerFloor`, `projectId`)
   - Belongs to `Project` (`projectId`)
   - Unique constraints on `(projectId, name)` and `(projectId, code)`
   - One-to-many with `Unit` (cascade delete)
4. **`Unit`** (`id`, `unitNumber`, `floor`, `unitPosition`, `bhk`, `carpetArea`, `price`, `facing`, `status`: `AVAILABLE | ON_HOLD | BOOKED`, `towerId`)
   - Belongs to `Tower` (`towerId`)
   - Unique constraints on `(towerId, unitNumber)` and `(towerId, floor, unitPosition)`
   - One-to-many with `UnitHold` (cascade delete)
5. **`UnitHold`** (`id`, `unitId`, `buyerId`, `status`: `ACTIVE | RELEASED | CONVERTED`, `heldAt`, `releasedAt`)
   - Belongs to `Unit` (`unitId`) and `User` (`buyerId`)

---

## How Double Holds & Race Conditions Are Prevented

All buyer hold and release mutations execute server-side in `src/lib/hold-service.ts` inside an atomic PostgreSQL transaction (`prisma.$transaction`) backed by database-level locking and constraints:

1. **Consistent Row-Level Locking (`SELECT ... FOR UPDATE`)**:
   - The transaction first locks the buyer's `User` row (`FOR UPDATE`). This serializes simultaneous hold attempts from the **same buyer**, ensuring the active hold count (`< 2`) is checked and incremented atomically.
   - Next, it locks the target `Unit` row (`FOR UPDATE`). This serializes simultaneous hold attempts for the **same unit** across different buyers. Because every hold acquires locks in `User -> Unit` order, deadlocks are avoided.
2. **PostgreSQL Partial Unique Index**:
   - The initial migration (`prisma/migrations/20261214123520_init/migration.sql`) creates:
     ```sql
     CREATE UNIQUE INDEX "UnitHold_unitId_active_key"
     ON "UnitHold" ("unitId")
     WHERE "status" = 'ACTIVE';
     ```
   - This guarantees at the PostgreSQL engine level that at most one `ACTIVE` hold can ever exist for any unit, while still preserving `RELEASED` and `CONVERTED` hold history.

---

## Test Credentials

Seeded automatically by `npm run db:seed`:

| Role | Email | Password | Notes |
| --- | --- | --- | --- |
| **Builder** | `builder@test.com` | `Builder@123` | Owns *Green Valley Residency* (Pune, Maharashtra) |
| **Buyer** | `buyer@test.com` | `Buyer@123` | Holds 1 unit initially (can hold 1 more) |
| **Buyer 2** | `ananya@test.com` | `Buyer@123` | Holds 2 units (used to demonstrate cross-buyer isolation) |

---

## Local Setup & Installation

1. **Install dependencies**:
   ```bash
   npm install
   ```

2. **Configure environment variables**:
   Copy `.env.example` to `.env` and set your PostgreSQL connection string and `JWT_SECRET`:
   ```bash
   cp .env.example .env
   ```
   *(If you do not have PostgreSQL installed locally, you can start Prisma's built-in local Postgres server with `npx prisma dev` and paste its `DATABASE_URL` into `.env`.)*

3. **Run Prisma migrations and generate client**:
   ```bash
   npx prisma migrate deploy
   npx prisma generate
   ```

4. **Seed the database**:
   ```bash
   npm run db:seed
   ```

5. **Run the development server**:
   ```bash
   npm run dev
   ```
   Open [http://localhost:3000](http://localhost:3000).

6. **Run verification checks**:
   ```bash
   npm run typecheck
   npm run lint
   npm run test:concurrency
   npm run build
   ```

---

## Deployment Instructions (Vercel + Hosted PostgreSQL)

1. **Provision a Hosted PostgreSQL Database** (e.g., [Neon](https://neon.tech), [Supabase](https://supabase.com), or [Railway](https://railway.app)) and copy the pooled/direct `DATABASE_URL`.
2. **Push the repository to GitHub / GitLab / Bitbucket**.
3. **Create a new Vercel Project** importing the repository.
4. **Configure Environment Variables in Vercel**:
   - `DATABASE_URL`: Your hosted PostgreSQL connection string (with `?sslmode=require` if required by provider; include `&pgbouncer=true` when connecting through PgBouncer / Supabase Transaction Pooler).
   - `JWT_SECRET`: A cryptographically random secret (32+ characters).
   - `NEXT_PUBLIC_APP_NAME`: `EstateFlow Inventory`
5. **Run Production Migrations & Seed**:
   From your CI step or local terminal pointing at the production `DATABASE_URL`:
   ```bash
   npx prisma migrate deploy
   npm run db:seed
   ```
6. **Build Command on Vercel**:
   Vercel automatically uses `npm run build` (`prisma generate && next build`).

---

## Future Improvements

- Automatic hold expiration (e.g., 24-hour or 48-hour hold TTL with scheduled cleanup).
- Payment gateway / token booking deposit integration for converting holds into confirmed bookings.
- Bulk CSV/Excel unit pricing upload and floor-plan PDF attachments per unit.
- Audit log timeline for price changes, unit status transitions, and hold events.
#   e s t a t e f l o w - i n v e n t o r y  
 