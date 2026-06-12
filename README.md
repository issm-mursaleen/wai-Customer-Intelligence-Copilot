# wAI Customer Segmentation & Upsell / Cross-Sell Intelligence Copilot

A Next.js 14 POC for customer intelligence, segmentation, and personalised outreach in financial services.

## Stack

- **Next.js 14.2** (App Router, React Server Components)
- **TypeScript** (strict mode)
- **Tailwind CSS** (Stitch design tokens)
- **Prisma + SQLite** — local file `dev.db`
- **Custom JWT auth** via `jose` (no NextAuth)
- **SheetJS** for Excel parsing
- **Recharts** for analytics charts
- **Vitest** for unit tests

## Quick start

```bash
# 1. Install dependencies
npm install

# 2. Push the database schema
npm run db:push

# 3. Seed the demo user (demo@wai.com / demo1234)
npm run db:seed

# 4. Generate the sample Excel dataset
npm run generate-sample

# 5. Start the dev server
npm run dev
```

Open [http://localhost:3000](http://localhost:3000) — you will be redirected to `/login`.

**Demo credentials**
| Field | Value |
|-------|-------|
| Email | `demo@issm.ai` |
| Password | `123` |

## Demo workflow

1. **Login** → `demo@issm.ai / 123`
2. **Upload Data** → drag-and-drop or browse `public/sample_customers.xlsx` (155 rows, 150 valid)
3. **Overview Dashboard** → KPIs, segment breakdown, tier distribution, opportunity totals
4. **Customer Intelligence** → filter by segment / tier / channel / probability; grid or list view
5. **Customer Detail** → intelligence scores, upsell / cross-sell cards, churn rationale, send outreach
6. **Action Center** → set probability and churn thresholds, select customers, bulk send
7. **Analytics** → Recharts bar / pie / funnel charts from real upload data
8. **Outreach** → 3-panel chat view; see agent messages and simulated customer replies

## Commands

| Command | Description |
|---------|-------------|
| `npm run dev` | Start dev server at :3000 |
| `npm run build` | Production build |
| `npm run db:push` | Apply Prisma schema to SQLite |
| `npm run db:seed` | Seed demo user |
| `npm run generate-sample` | Regenerate `public/sample_customers.xlsx` |
| `npm test` | Run 36 unit tests (Vitest) |

## Intelligence engine

Scores are computed deterministically from the uploaded dataset using dataset-level min-max normalisation:

| Score | Formula weights |
|-------|----------------|
| Value | 45% value · 30% spend · 15% tenure · 10% products |
| Engagement | 35% activity · 30% txFreq · 20% products · 15% inv. complaints |
| Purchase probability | 30% engagement · 25% value · 20% rec compat · 15% tenure · 10% activity |
| Churn risk | 40% inactivity · 20% low engagement · 20% complaints · 10% low attachment · 10% low value |

**Segments:** At Risk, High Value Active, High Value Passive, Loyal, New Customer, Growth Potential, Low Engagement, Standard

**Tiers:** Platinum (top 10%), Gold (next 20%), Silver (middle 40%), Bronze (bottom 30%)

## Project structure

```
src/
  app/
    (auth)/login/       Login page
    (app)/              Protected routes (shared Sidebar + TopNav)
      dashboard/        Overview Dashboard
      upload/           Excel Upload
      customers/        Customer Intelligence list + [id] detail
      action-center/    Bulk outreach with threshold sliders
      analytics/        Recharts portfolio charts
      outreach/         3-panel conversation view
      settings/         Settings stub
  api/
    auth/signin|signout Custom JWT auth endpoints
    upload/             POST parse+store Excel, GET latest upload
    customers/          GET with filters/sort/pagination + [id] detail
    action-center/      GET filtered customers for outreach
    dashboard/          GET aggregated KPIs and distributions
    outreach/           POST send outreach, GET conversations
  lib/
    auth.ts             JWT session using jose
    db.ts               Prisma singleton
    utils.ts            cn(), formatCurrency(), clampScore()
    excel/              columnMap.ts, parser.ts
    engine/             scoring.ts, segments.ts, tiers.ts, recommendations.ts, messages.ts
  __tests__/            Vitest unit tests (36 tests)
```
