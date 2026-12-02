# AGRICONNECT — Direct Farmer-to-Dealer Marketplace

AGRICONNECT is a full-stack agri-tech web application built with **Next.js (App Router)**, **TypeScript**, **Tailwind CSS**, **Prisma ORM**, and **SQLite** that eliminates middlemen so farmers can sell directly to verified dealers for maximum farm-gate profit.

---

## Key Features

- **Persistent SQLite + Prisma Backend:** Every entity (`User`, `CropLot`, `Offer`, `Deal`, `Review`) uses full **Create, Read, Update, and Delete (CRUD)** API routes persisted in SQLite (`prisma/dev.db`).
- **Authentication & 1-Click Demo Login:**
  - Real email/password registration & sign-in with `bcryptjs` password hashing and signed HTTP-only JWT session cookies (`jose`).
  - Quick **1-Click Demo Login** buttons for **Verified Farmer**, **Pending Farmer**, **Verified Dealer**, and **Admin**.
- **Dynamic Trust Score Engine (`0–100`):**
  - Automatically recalculated and persisted in SQLite whenever KYC verification status, completed deals, or mutual reviews change:
    - **Verification Status:** `+20 pts` when `Verified`
    - **Completed Deals:** `6 pts` per completed deal (max `30 pts`)
    - **Weighted Mutual Ratings (max `50 pts`):** Payment Promptness (`35%`), On-Time Pickup (`30%`), and Quality & Weight Accuracy (`35%`)
  - Click any **Trust Score** badge across dashboards to open the **Trust Score Breakdown Modal**.
- **Role-Based Dashboards:**
  - **Farmer Dashboard:** Profit Saved vs. Middleman KPI cards (`12%` middleman deduction benchmark), Recharts price comparison chart, Crop Lot CRUD, Incoming Offer management (`Accept`, `Counter`, `Reject`), Deal progression, and Dealer reviews.
  - **Dealer Dashboard:** Marketplace filters (crop search, category, district, grade, **Verified Farmers Only**, and minimum Trust Score), Direct Offer CRUD (submit, edit, accept counter-offers, withdraw/delete), Order tracking, Recharts spend analytics, and Farmer reviews.
  - **Admin Verification Console:** Review pending KYC requests (Kisan ID, farm size, Mandi License, GSTIN), Approve/Reject profiles, deactivate/remove users, and moderate crop lots and deals.

---

## Tech Stack

- **Framework:** Next.js 15 (App Router), React 19, TypeScript
- **Styling:** Tailwind CSS (emerald green & warm earth tones)
- **Icons & Charts:** `lucide-react`, `recharts`
- **Database & ORM:** SQLite + Prisma ORM (`@prisma/client`)
- **Validation & Auth:** `zod`, `bcryptjs`, `jose`

---

## Getting Started

### 1. Install Dependencies
```bash
npm install
```

### 2. Configure Environment
`.env` is preconfigured for local SQLite development:
```env
DATABASE_URL="file:./dev.db"
AUTH_SECRET="agriconnect-local-dev-secret-key-change-in-prod-2026"
```

### 3. Push Database Schema & Generate Prisma Client
```bash
npx prisma generate
npx prisma db push
```

### 4. Seed Initial Demo Data (Only If Database Is Empty)
```bash
npm run db:seed
```
> The seed script checks `prisma.user.count()` and populates initial Farmers, Dealers, Admin, Crop Lots, Offers, Deals, and Reviews **only when the database is empty**.

### 5. Run Development Server
```bash
npm run dev
```
Open [http://localhost:3000](http://localhost:3000) in your browser.

### 6. Production Build & Start
```bash
npm run build
npm run start
```

---

## Seeded Demo Accounts (`demo1234`)

| Role | Email | Status |
| --- | --- | --- |
| **Verified Farmer** | `farmer.verified@agriconnect.in` | Verified (Nashik) |
| **Pending Farmer** | `farmer.pending@agriconnect.in` | Pending KYC (Ludhiana) |
| **Verified Dealer** | `dealer.verified@agriconnect.in` | Verified (Pune) |
| **Admin Officer** | `admin@agriconnect.in` | Verified (New Delhi) |

---

## REST API Endpoints

- `POST /api/auth/register`, `POST /api/auth/login`, `POST /api/auth/demo`, `POST /api/auth/logout`, `GET /api/auth/me`
- `GET /api/users`, `GET / PATCH / DELETE /api/users/[id]`
- `GET / POST /api/lots`, `GET / PATCH / DELETE /api/lots/[id]`
- `GET / POST /api/offers`, `PATCH / DELETE /api/offers/[id]`
- `GET /api/deals`, `PATCH / DELETE /api/deals/[id]`
- `GET / POST /api/reviews`, `PATCH / DELETE /api/reviews/[id]`
