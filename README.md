# MSC Computer Store — Shopee Affiliate E-Commerce Platform

Production-grade IT & Computer Affiliate E-Commerce Platform built with **Next.js App Router, TypeScript (Strict Mode), Tailwind CSS, PostgreSQL, Prisma ORM, Auth.js (RBAC), Redis, BullMQ, Recharts, Vitest, Playwright, and Docker**.

## Key Features

- **Shopee Affiliate Open API (Thailand) Integration** (`https://open-api.affiliate.shopee.co.th/graphql`)
  - Official SHA-256 request signing (`AppId + Timestamp + Payload + Secret`)
  - Operations: `productOfferV2`, `shopeeOfferV2`, `shopOfferV2`, `generateShortLink`, `conversionReport`
  - Rate limiting, exponential backoff retries, Zod schema validation, API logging
  - **Manual Affiliate Import Mode** (Single form + Bulk CSV/Excel) ready out of the box before API credentials are approved
- **Affiliate Link Generator & Compliant Buy Button**
  - Strict Shopee Thailand domain allowlist (`shopee.co.th`, `s.shopee.co.th`, `shope.ee`, `shp.ee`)
  - Up to 5 Sub IDs, QR Code generation, `rel="sponsored noopener noreferrer"`
  - Non-blocking click tracking via `navigator.sendBeacon`
  - Buy button automatically disabled when a product lacks a verified affiliate URL
- **Advanced Search & Hardware Filtering**: Price, Category (34 IT categories), Brand, Socket, RAM, VRAM, Sort, Autocomplete
- **PC Builder**: 12 hardware slots, budget tiers (10,000–100,000 THB + custom), real-time compatibility checks with strict **Unknown Compatibility** reporting when specs are incomplete, wattage estimator, save/share, and print/PDF export
- **Product Comparison**: Compare 2–4 products side-by-side with **Highlight Differences**
- **Admin Dashboard**: KPIs, Click & Conversion trends, Commission breakdown (Pending / Approved / Rejected / Paid from real Shopee reports), Manual/Bulk Import, Link Generator, Sync Job controller
- **BullMQ Background Worker**: Scheduled price sync, discovery, conversion sync, distributed Redis locks, and Dead Letter Queue (DLQ)

## Quick Start (Local Development)

```bash
cp .env.example .env
npm install --legacy-peer-deps
npx prisma generate
npx prisma db push
npm run db:seed
npm run dev
```

Run the BullMQ background worker in a second terminal:
```bash
npm run worker
```

## Production Deployment (Docker Compose)

```bash
cp .env.example .env
# Edit .env with strong POSTGRES_PASSWORD, AUTH_SECRET, and optional Shopee API keys
docker compose up -d --build
docker compose exec web npx prisma db push
docker compose exec web npx tsx prisma/seed.ts
```

## Verification Commands

```bash
npm run typecheck
npm run lint
npm test
npm run build
```
