# Invoice App — Kazoku & Kizuna

A small single-user invoicing tool for billing my gym clients (Gym Kazoku and Gym Kizuna) a monthly fee. Backend on **Railway**, frontend on **Vercel**. The backend is turned off when I'm not using it, to keep costs low.

> **For Claude Code:** This same file lives in **both** repositories. Read the whole file first, then work **only on the part that belongs to the repo you are in** (see §2). Build **one phase at a time** (§14), stop at the end of each phase, summarize what was done, and wait for my go-ahead before the next one. Follow the conventions (§13) strictly. If something is ambiguous, ask instead of guessing.

---

## 1. Goals

- Generate a monthly invoice per active client (default Rp350.000).
- Track payment status: unpaid → paid (or cancelled), with overdue shown automatically.
- Print / save each invoice as a clean A4 PDF from the browser.
- Send the invoice and payment reminders via WhatsApp (prefilled `wa.me` link).
- Cheap to run: backend can be stopped/asleep; the frontend handles that gracefully.

### Non-goals (do NOT build)

- No multi-user accounts or roles (single admin password only).
- No payment proof upload (a text `paymentRef` field is enough).
- No partial payments.
- No server-side PDF generation (no Puppeteer, no pdfkit) in the MVP.
- No TypeScript, no Zod.

---

## 2. Repositories

| Repo | URL | Contains |
|---|---|---|
| Backend | https://github.com/evancendekia/my-invoice-be.git | Express API, Prisma schema/migrations/seed, local `docker-compose.yml`, backup script |
| Frontend | https://github.com/evancendekia/my-invoice-fe.git | React + Vite + Mantine app, print page, WhatsApp helpers, theme |

Ownership of sections:
- **Backend repo:** §4 (BE parts), §5, §6, §7, §11 (BE), §12 (BE), phases marked **[BE]**.
- **Frontend repo:** §4 (FE parts), §8, §9, §10, §11 (FE), §12 (FE), phases marked **[FE]**.
- §6 business rules: enforced on the backend, mirrored in the UI (which actions to show).

The API contract in §7 is the source of truth between the two repos. Neither repo should assume anything not written there; if a change is needed, update §7 in this file in both repos.

---

## 3. Tech stack

| Layer | Choice |
|---|---|
| Runtime | Node.js (LTS) |
| Backend | Express, `cors`, `jsonwebtoken`, `express-rate-limit` |
| ORM | Prisma |
| Database | PostgreSQL on Railway (prod), PostgreSQL 16 in Docker (local dev) |
| Frontend | React + Vite, `react-router-dom` |
| UI library | Mantine (`@mantine/core`, `hooks`, `form`, `dates`, `notifications`) |
| Dates | `dayjs` with `utc` + `timezone` plugins, always `Asia/Jakarta` |
| Icons | `@tabler/icons-react` |
| PDF | Dedicated print route, plain HTML + CSS (`@media print`), browser "Save as PDF" |
| WhatsApp | `https://wa.me/<phone>?text=<encoded>` links, no API |
| Excel export (phase 4) | `exceljs` (frontend, client-side) |
| Hosting | Railway (BE + Postgres), Vercel (FE) |

---

## 4. Project structure

### Backend — `my-invoice-be`

```
my-invoice-be/
├── PROJECT.md
├── package.json
├── docker-compose.yml        # local Postgres only
├── .env.example
├── .gitignore                # node_modules, .env, data/, backup/
├── prisma/
│   ├── schema.prisma
│   ├── migrations/
│   └── seed.js
├── scripts/
│   └── backup.js             # pg_dump wrapper
└── src/
    ├── index.js              # app setup, CORS, listen on 0.0.0.0:$PORT
    ├── prisma.js             # prisma client singleton (+ idle disconnect, §12)
    ├── middleware/
    │   └── auth.js           # verifies Bearer JWT
    ├── lib/
    │   ├── dates.js          # today(), date string helpers, period helpers
    │   ├── invoiceNumber.js
    │   └── status.js         # derived displayStatus (OVERDUE)
    └── routes/
        ├── auth.js
        ├── health.js
        ├── clients.js
        ├── invoices.js
        ├── settings.js
        └── dashboard.js
```

### Frontend — `my-invoice-fe`

```
my-invoice-fe/
├── PROJECT.md
├── package.json
├── vite.config.js            # dev proxy /api -> http://localhost:3000
├── vercel.json               # SPA rewrite to index.html
├── .env.example
└── src/
    ├── main.jsx
    ├── App.jsx               # router, AppShell, auth guard, server-status gate
    ├── theme.js
    ├── api.js                # fetch wrapper: base URL, Bearer token, 401 → logout
    ├── auth.js               # token in localStorage
    ├── lib/
    │   ├── dates.js          # Asia/Jakarta helpers
    │   ├── format.js         # formatRupiah, formatDate (id-ID)
    │   ├── status.js         # allowed actions per status (mirror of §6)
    │   └── whatsapp.js
    ├── pages/
    │   ├── Login.jsx
    │   ├── Dashboard.jsx
    │   ├── Invoices.jsx
    │   ├── InvoiceDetail.jsx
    │   ├── InvoicePrint.jsx  # A4 print layout, NO Mantine components inside
    │   ├── Clients.jsx
    │   └── Settings.jsx
    └── components/
        ├── ServerStatusGate.jsx
        ├── StatusBadge.jsx
        ├── GenerateModal.jsx
        ├── MarkPaidModal.jsx
        └── ItemsEditor.jsx
```

---

## 5. Data model (Prisma) — [BE]

```prisma
generator client {
  provider = "prisma-client-js"
}

datasource db {
  provider = "postgresql"
  url      = env("DATABASE_URL")
}

model Client {
  id          Int       @id @default(autoincrement())
  code        String    @unique          // "KZK", "KZN" — used in invoice number
  name        String                     // "Gym Kazoku"
  billTo      String?                    // owner / company name shown on invoice
  address     String?
  phone       String?                    // WhatsApp number, stored as entered
  monthlyRate Int       @default(350000) // rupiah, integer
  isActive    Boolean   @default(true)
  invoices    Invoice[]
  createdAt   DateTime  @default(now())
  updatedAt   DateTime  @updatedAt
}

model Invoice {
  id            Int           @id @default(autoincrement())
  number        String        @unique    // INV/2026/12/KZK/001
  clientId      Int
  client        Client        @relation(fields: [clientId], references: [id])
  period        String                   // "2026-12"
  issueDate     DateTime      @db.Date
  dueDate       DateTime      @db.Date
  status        InvoiceStatus @default(UNPAID)
  sentAt        DateTime?
  paidAt        DateTime?     @db.Date
  paymentMethod String?
  paymentRef    String?
  paymentNote   String?
  total         Int
  items         InvoiceItem[]
  createdAt     DateTime      @default(now())
  updatedAt     DateTime      @updatedAt

  @@unique([clientId, period])
}

model InvoiceItem {
  id          Int     @id @default(autoincrement())
  invoiceId   Int
  invoice     Invoice @relation(fields: [invoiceId], references: [id], onDelete: Cascade)
  description String
  qty         Int     @default(1)
  unitPrice   Int                        // snapshot at creation time
  amount      Int                        // qty * unitPrice
  sortOrder   Int     @default(0)
}

model Setting {
  key   String @id
  value String
}

enum InvoiceStatus {
  UNPAID
  PAID
  CANCELLED
}
```

### Settings keys (seeded, editable in Settings page)

| Key | Default |
|---|---|
| `senderName`, `senderAddress`, `senderPhone`, `senderEmail` | `""` |
| `bankName`, `bankAccountNumber`, `bankAccountName` | `""` |
| `dueDays` | `"7"` |
| `invoicePrefix` | `"INV"` |
| `defaultItemDescription` | `"Maintenance & hosting sistem - {periodLabel}"` |
| `waTemplateInvoice`, `waTemplateReminder` | see §9 |

### Seed

- Clients `KZK` / "Gym Kazoku" and `KZN` / "Gym Kizuna", `monthlyRate: 350000`, active.
- All settings keys with defaults. Use upsert so re-running is safe.

---

## 6. Business rules

1. **Money** is always an integer in rupiah. Format with `Intl.NumberFormat('id-ID')` → `Rp350.000`.
2. **Dates**: "today" is computed in `Asia/Jakarta` on both sides, never from the server/browser local zone. Date-only fields (`issueDate`, `dueDate`, `paidAt`) travel over the API as `YYYY-MM-DD` strings. Convert at the boundary in `lib/dates.js`.
3. **Period** is `YYYY-MM`, labelled in Indonesian (`"Desember 2026"`).
4. **Overdue is derived**: `displayStatus = 'OVERDUE'` when `status === 'UNPAID' && dueDate < today`. The backend returns `displayStatus` on every invoice.
5. **Sent** is tracked by `sentAt`, not a status.
6. **One invoice per client per period** (unique constraint). Generate skips existing ones.
7. **Invoice number**: `{prefix}/{YYYY}/{MM}/{clientCode}/{seq}`, 3-digit `seq` per client, reset yearly (issue year), allocated inside `prisma.$transaction`. Never reused, including for cancelled invoices.
8. **Items** carry a price snapshot. `total` is recalculated on the server whenever items change.
9. **Editing items** only when `status === 'UNPAID'`. If `sentAt` is set, the UI warns "Invoice sudah dikirim ke klien" but allows it.
10. **No delete** for invoices. Use cancel. Cancelled is final.
11. **Mark paid** requires `paidAt` (default today); `paymentMethod`, `paymentRef`, `paymentNote` optional.
12. **Unpay** moves PAID → UNPAID and clears `paidAt`, `paymentMethod`, `paymentRef`, `paymentNote`.
13. **Inactive clients** are skipped by generate but keep their history.

### Allowed actions per status

| Status | Edit items | Mark sent | Mark paid | Unpay | Cancel |
|---|---|---|---|---|---|
| UNPAID (incl. overdue) | yes | yes | yes | — | yes |
| PAID | no | — | — | yes | no |
| CANCELLED | no | no | no | no | — |

Backend enforces this and returns `400 { error }` with an Indonesian message. Frontend only shows allowed actions.

---

## 7. API contract

Base URL: `VITE_API_URL` (FE) → e.g. `https://my-invoice-be-production.up.railway.app`. All routes under `/api`. JSON in/out. Errors: `{ error: "pesan" }`.

**Auth:** every route except `/api/health` and `/api/auth/login` requires `Authorization: Bearer <token>`. Invalid/expired token → `401`.

```
GET    /api/health                   → { ok: true, db: true|false }   (public, used to wake/check BE)
POST   /api/auth/login               { password } → { token }         (public, rate-limited)

GET    /api/settings                 → { key: value, ... }
PUT    /api/settings                 { key: value, ... }  (known keys only)

GET    /api/clients
POST   /api/clients
PUT    /api/clients/:id              (no delete; use isActive=false)

GET    /api/invoices?status=&clientId=&period=
       status accepts UNPAID | OVERDUE | PAID | CANCELLED (OVERDUE derived)
GET    /api/invoices/:id             → invoice + client + items + displayStatus
GET    /api/invoices/generate/preview?period=YYYY-MM
       → [{ client, willCreate, reason?, items, total, issueDate, dueDate }]
POST   /api/invoices/generate        { period } → created invoices (skips existing)
POST   /api/invoices                 { clientId, period, items[] }
PUT    /api/invoices/:id/items       { items: [{ description, qty, unitPrice }] }
PATCH  /api/invoices/:id/send
PATCH  /api/invoices/:id/pay         { paidAt, paymentMethod?, paymentRef?, paymentNote? }
PATCH  /api/invoices/:id/unpay
PATCH  /api/invoices/:id/cancel

GET    /api/dashboard/summary
       → { outstandingTotal, outstandingCount, paidThisMonthTotal, overdue: [...],
           currentPeriod, currentPeriodGenerated }
```

Invoice JSON shape (dates as `YYYY-MM-DD`, `sentAt` as ISO timestamp):

```json
{
  "id": 1, "number": "INV/2026/12/KZK/001", "period": "2026-12",
  "issueDate": "2026-12-01", "dueDate": "2026-12-08",
  "status": "UNPAID", "displayStatus": "OVERDUE",
  "sentAt": "2026-12-01T03:12:00.000Z", "paidAt": null,
  "paymentMethod": null, "paymentRef": null, "paymentNote": null,
  "total": 350000,
  "client": { "id": 1, "code": "KZK", "name": "Gym Kazoku", "...": "..." },
  "items": [{ "id": 1, "description": "...", "qty": 1, "unitPrice": 350000, "amount": 350000 }]
}
```

---

## 8. Frontend — [FE]

### App shell & gates

Order of gates in `App.jsx`:

1. **ServerStatusGate**: on load, call `GET /api/health` with retries (every 3s, up to ~60s), showing "Menghubungkan ke server…" (Railway cold start). If it never responds: full-page message "Server sedang mati. Nyalakan service backend di Railway, lalu coba lagi." with a **Coba lagi** button. The print route is also behind this gate.
2. **Auth guard**: no token → `/login`. Any `401` from the API clears the token and redirects to `/login`.
3. Mantine `AppShell` with navy header, nav: **Dashboard**, **Invoices**, **Clients**, **Settings**, and **Keluar** (logout).

UI copy is in **Indonesian**.

### Pages

1. **Login**: single password field → `POST /api/auth/login`, store token, go to Dashboard.
2. **Dashboard**
   - Banner when `currentPeriodGenerated === false`: "Invoice {periodLabel} belum dibuat" + **Generate** (opens `GenerateModal`).
   - Metric cards: Outstanding (total + count), Dibayar bulan ini, Overdue (count).
   - Overdue list with **Buka** and **Kirim pengingat** (WA).
3. **Invoices**: filters (period month picker, client select, status segmented: Semua / Unpaid / Overdue / Paid / Cancelled); table: Nomor, Client, Periode, Total, Jatuh tempo, Status (+ "Terkirim / Belum dikirim"), actions menu; **Buat manual** button.
4. **InvoiceDetail**: info, status badge, timeline (dibuat, terkirim, dibayar), `ItemsEditor` (UNPAID only), buttons **Print / PDF** (new tab), **Kirim via WA**, **Tandai terkirim**, **Tandai lunas**, **Batalkan pelunasan**, **Batalkan invoice** (confirm).
5. **InvoicePrint** (`/invoices/:id/print`)
   - Outside `AppShell`, plain HTML + its own CSS file, **no Mantine components**.
   - `@page { size: A4; margin: 15mm; }`, navy text, thin `#219EBC` rule under header.
   - **No logo** (personal invoice). Header layout: left = `senderName` in large navy text (~20pt, weight 600) with address / phone / email in small gray lines below; right = "INVOICE" title, number, issue date, due date, period. A thin `#219EBC` rule separates the header from the body.
   - Then bill-to, items table (Deskripsi, Qty, Harga, Jumlah), total, bank info (account name must match `senderName`), footer note "Terima kasih atas kepercayaannya."
   - PAID → green rotated **LUNAS** stamp with paid date. CANCELLED → gray **DIBATALKAN** stamp.
   - Shows a "Print / Save PDF" button hidden in `@media print`; auto-print only with `?print=1`.
6. **Clients**: table + add/edit modal.
7. **Settings**: grouped form: Pengirim, Rekening, Invoice, Template WhatsApp.

### Components

- `StatusBadge` — `displayStatus` → `statusColor`, `variant="light"`.
- `GenerateModal` — month picker (default current period), preview rows, confirm.
- `MarkPaidModal` — `DatePickerInput` (default today), method select (Transfer BCA, Transfer Mandiri, Cash, Lainnya), paymentRef, note.
- `ItemsEditor` — editable rows, live total, save.

Toasts via `@mantine/notifications`.

---

## 9. WhatsApp — [FE]

`src/lib/whatsapp.js`:

- `normalizePhone(phone)`: digits only; `08…` → `628…`; `+62…` → `62…`.
- `fillTemplate(template, data)`: replace `{placeholder}` tokens.
- `buildWaLink(phone, text)`: `https://wa.me/${normalized}?text=${encodeURIComponent(text)}`; empty phone → `https://wa.me/?text=...`.

Placeholders: `{client}`, `{nomor}`, `{periode}`, `{nominal}`, `{jatuhTempo}`, `{bank}`, `{rekening}`, `{atasNama}`, `{pengirim}`.

Default `waTemplateInvoice` (seeded by BE):

```
Halo {client},

Berikut invoice {nomor} untuk periode {periode}.
Total: {nominal}
Jatuh tempo: {jatuhTempo}

Pembayaran dapat ditransfer ke:
{bank} {rekening} a.n. {atasNama}

PDF invoice terlampir. Terima kasih.
{pengirim}
```

Default `waTemplateReminder`:

```
Halo {client},

Mengingatkan invoice {nomor} periode {periode} sebesar {nominal} yang jatuh tempo pada {jatuhTempo}.

Pembayaran dapat ditransfer ke:
{bank} {rekening} a.n. {atasNama}

Jika sudah melakukan pembayaran, mohon abaikan pesan ini. Terima kasih.
{pengirim}
```

PDF is attached manually. After opening the WA link for an unsent invoice, prompt "Tandai sebagai terkirim?".

---

## 10. Theme — [FE]

| Role | Hex |
|---|---|
| Primary (brand) | `#219EBC` |
| Navy (header, headings, text) | `#023047` |
| Light blue (selected rows, highlights, table header bg) | `#8ECAE6` |
| Sun yellow (UNPAID badge only) | `#FFB703` |
| Orange (small accents only, e.g. outstanding number) | `#FB8500` |

```js
// src/theme.js
import { createTheme } from '@mantine/core';

export const theme = createTheme({
  primaryColor: 'brand',
  primaryShade: 6,
  colors: {
    brand: ['#e5f6fb','#c9ebf5','#a3dcee','#7ccce6','#4fb9dc','#33accd','#219ebc','#1a87a1','#146f85','#0d566a'],
    navy:  ['#e6eef2','#c2d4de','#9bb8c8','#6f98af','#477a96','#2a6180','#134d6b','#0a3f59','#023047','#01202f'],
    sun:   ['#fff8e1','#fff1cc','#ffe499','#ffd666','#ffc933','#ffbf1a','#ffb703','#e3a200','#b88300','#7a5200'],
  },
});

export const statusColor = {
  UNPAID: 'sun',
  OVERDUE: 'red',
  PAID: 'green',
  CANCELLED: 'gray',
};
```

Rules: never use `#FFB703` / `#FB8500` as text on white; orange is never a status color; light mode only; the print page uses navy text, one `#219EBC` rule, green LUNAS stamp, no yellow/orange.

---

## 11. Environment variables

### Backend (`.env.example`)

```
DATABASE_URL="postgresql://invoice:invoice@localhost:5432/invoice"
PORT=3000
TZ=Asia/Jakarta
FRONTEND_URL=http://localhost:5173        # comma-separated allowed origins for CORS
ADMIN_PASSWORD=change-me
JWT_SECRET=change-me-long-random-string
JWT_EXPIRES_IN=30d
PRISMA_IDLE_DISCONNECT_MINUTES=5          # 0 = never disconnect (see §12)
```

On Railway:
- `DATABASE_URL` = `${{Postgres.DATABASE_URL}}` (private network, no egress cost).
- `FRONTEND_URL` = the Vercel production URL (plus preview URL if needed).
- `PORT` is provided by Railway; server listens on `0.0.0.0`.

### Frontend (`.env.example`)

```
VITE_API_URL=http://localhost:3000
```

On Vercel: `VITE_API_URL` = Railway backend public URL. Do **not** rely on a `TZ` env var on Vercel (reserved); the app always uses `dayjs.tz(..., 'Asia/Jakarta')`.

---

## 12. Deployment & operations

### Backend on Railway — [BE]

- Services: **backend** (from `my-invoice-be` repo) + **Postgres** (Railway template), same project.
- Build: `npm ci && npx prisma generate`. Pre-deploy / start: `npx prisma migrate deploy && node src/index.js`.
- Seed once manually: `railway run npm run db:seed` (or via a one-off command).
- **Turning the backend off when not in use** — two options, document both in README:
  1. **Manual**: stop/remove the active deployment of the backend service in the Railway dashboard; redeploy when needed.
  2. **Serverless (auto-sleep)** on the **backend service only**: Railway sleeps a service after ~10 minutes with no outbound traffic, and open DB connections count as traffic. That's why `src/prisma.js` must call `prisma.$disconnect()` after `PRISMA_IDLE_DISCONNECT_MINUTES` without requests (Prisma reconnects lazily on the next query).
- **Never enable Serverless on the Postgres service.** Sleeping databases on Railway have known wake-up problems and risk. Postgres stays running (small idle cost); only the backend sleeps or stops.
- `GET /api/health` must respond fast and also report `db` reachability (`SELECT 1` with a short timeout) so the FE can show a clear state during cold starts.
- CORS: allow only origins in `FRONTEND_URL`.
- Login rate limit: e.g. 10 attempts / 15 minutes per IP. Compare password with `crypto.timingSafeEqual`.

### Frontend on Vercel — [FE]

- Framework preset: Vite. Output: `dist`.
- `vercel.json`:
  ```json
  { "rewrites": [{ "source": "/(.*)", "destination": "/index.html" }] }
  ```
- Frontend stays online 24/7 (free); when the backend is off, `ServerStatusGate` explains it.

### Local development

- BE: `docker compose up -d` (local Postgres) → `npx prisma migrate dev` → `npm run db:seed` → `npm run dev` (nodemon, port 3000).
- FE: `npm run dev` (Vite, port 5173, proxy `/api` → `http://localhost:3000`, or set `VITE_API_URL`).

### Backup — [BE]

- `npm run backup` runs `scripts/backup.js`: `pg_dump "$BACKUP_DATABASE_URL" > backup/invoice-YYYY-MM-DD.sql`.
- `BACKUP_DATABASE_URL` = Railway Postgres **public** connection URL (`DATABASE_PUBLIC_URL`), set only in my local `.env`.
- Restore: `psql "$URL" < backup/invoice-YYYY-MM-DD.sql`.
- Phase 4 also adds client-side Excel export as a human-readable copy.

### Backend scripts

| Script | Does |
|---|---|
| `npm run dev` | nodemon `src/index.js` |
| `npm start` | `node src/index.js` |
| `npm run db:migrate` | `prisma migrate dev` |
| `npm run db:deploy` | `prisma migrate deploy` |
| `npm run db:seed` | `node prisma/seed.js` |
| `npm run backup` | `node scripts/backup.js` |

### Frontend scripts

`dev`, `build`, `preview` (standard Vite).

---

## 13. Conventions

- **Plain JavaScript** (ESM) in both repos. No TypeScript.
- No Zod. Validate with plain `if` checks.
- No Redux / React Query. `useState`/`useEffect` + `api.js` is enough.
- Never define a React component inside another component's body.
- With Prisma, omit optional relation fields instead of passing `null`.
- Multi-step writes (generate, number allocation, item replace) run in `prisma.$transaction`.
- API error messages and UI copy in Indonesian. Code, comments, commits in English.
- Never commit `.env`. Keep `.env.example` up to date.

---

## 14. Build phases

### Phase 1 — Foundation
- [x] **[BE]** Repo setup, `docker-compose.yml`, `.env.example`, Prisma schema + first migration + seed
- [x] **[BE]** Express app: CORS, JSON, error handler, `/api/health` (with db check), auth (`/api/auth/login` + middleware), idle Prisma disconnect
- [x] **[BE]** `lib/dates.js`, `lib/status.js`
- [x] **[FE]** Vite + Mantine + router + theme, `api.js`, `auth.js`, `ServerStatusGate`, Login page, AppShell with empty pages
- [ ] **[FE]** `lib/dates.js`, `lib/format.js`, `lib/status.js`

**Done when:** locally, FE shows the "connecting" state while BE is down, then the login page once BE is up, and logging in reaches the empty Dashboard.

### Phase 2 — Core invoicing
- [ ] **[BE]** Settings, Clients, invoice number allocation, generate preview + generate, invoices list/detail, items update, send/pay/unpay/cancel with allowed-actions enforcement, manual create
- [ ] **[FE]** Settings page, Clients page, Invoices list + filters + `StatusBadge`, `GenerateModal`, InvoiceDetail with `ItemsEditor`, `MarkPaidModal`, all actions, manual create

**Done when:** I can generate December invoices for both gyms, edit an item, mark one paid, unpay it, cancel one, and see OVERDUE for a past due date.

### Phase 3 — Output & delivery
- [ ] **[BE]** `/api/dashboard/summary`
- [ ] **[FE]** Print page with LUNAS / DIBATALKAN stamps, WhatsApp helpers + buttons + "Tandai sebagai terkirim?" prompt, Dashboard with banner and metrics

**Done when:** a one-page A4 PDF looks right in black-and-white, and the WhatsApp message opens correctly prefilled.

### Phase 4 — Deploy, safety & polish
- [ ] **[BE]** Railway setup notes in README, migrate-on-deploy, backup script, README for turning the backend off (manual vs Serverless)
- [ ] **[FE]** `vercel.json`, Vercel env notes in README, Excel export of the invoice list (respects filters)

**Done when:** FE on Vercel talks to BE on Railway; stopping the BE shows the "server sedang mati" page; starting it again works without data loss; a backup `.sql` file is produced locally.

---

## 15. Open questions

Configurable, so don't hard-code:

1. Rp350.000 **per gym** (two invoices) or **combined**? Default assumption: per gym.
2. ~~Personal name or brand?~~ **Decided: issued as a personal invoice, no logo.** `senderName` = my full name. The print header uses a text-only layout (see §8 InvoicePrint). Logo support is not needed.
3. **Start month**, and whether to enter past months (manual create supports it).
4. **Due days** → `dueDays` (default 7).
5. **Tax**: not in MVP. If needed, add a tax line as an item.
