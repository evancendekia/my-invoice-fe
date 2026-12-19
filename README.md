# my-invoice-fe

Frontend for the Kazoku & Kizuna invoice app: React + Vite + Mantine.
The full spec, including the API contract (§7), is in [PROJECT.md](PROJECT.md).

## Requirements

- Node.js 22 LTS (see `.nvmrc`; Vite 7 needs Node 20.19+)
- The backend ([my-invoice-be](https://github.com/evancendekia/my-invoice-be)) running locally or on Railway

## Local development

```bash
npm install
npm run dev        # http://localhost:5173
```

API calls go to `VITE_API_URL` when it is set; otherwise they use relative `/api/...` paths, which the
Vite dev server proxies to `http://localhost:3000` (see `vite.config.js`).

```bash
cp .env.example .env.local     # VITE_API_URL=http://localhost:3000
```

If you call the backend directly via `VITE_API_URL`, its `FRONTEND_URL` must include `http://localhost:5173` (CORS).

| Script | Does |
|---|---|
| `npm run dev` | Vite dev server (port 5173) |
| `npm run build` | Production build into `dist/` |
| `npm run preview` | Serve the production build locally |

## Deploying to Vercel

1. Import this repo in Vercel. Framework preset: **Vite**. Build command `npm run build`, output directory `dist`.
2. **Environment variables**: `VITE_API_URL` = the Railway backend public URL,
   e.g. `https://my-invoice-be-production.up.railway.app` (no trailing slash).
   - `VITE_*` values are baked in at **build time**, so redeploy after changing them.
   - Do not set `TZ` on Vercel (it is reserved). The app always uses `Asia/Jakarta` through dayjs.
3. Add the Vercel production URL (plus preview URLs if you use them) to the backend's `FRONTEND_URL`
   on Railway, comma-separated.
4. `vercel.json` rewrites every path to `index.html`, so deep links like `/invoices/12/print` work on reload.

The frontend stays online 24/7. When the backend is stopped or asleep, the app shows
"Menghubungkan ke server…" (it retries `GET /api/health` every 3 s for ~60 s) and then
"Server sedang mati. Nyalakan service backend di Railway, lalu coba lagi." with a **Coba lagi** button.

## Printing invoices / PDF

- Open an invoice → **Print / PDF** (opens `/invoices/:id/print` in a new tab) → **Print / Save PDF**.
  `/invoices/:id/print?print=1` opens the print dialog automatically.
- In the print dialog choose **A4** and **Default** margins (the page sets 15 mm), and turn **off**
  "Headers and footers" for a clean result. The suggested PDF file name is the invoice number.
- Paid invoices get a green **LUNAS** stamp, cancelled ones a gray **DIBATALKAN** stamp.

## WhatsApp

**Kirim via WA** / **Kirim pengingat** open a prefilled `wa.me` message built from the templates in
Settings. Attach the PDF manually. For an invoice that hasn't been sent yet, the app then asks
"Tandai sebagai terkirim?".

## Project layout

```
src/
  main.jsx, App.jsx      providers, router, server-status gate, auth guard, AppShell
  theme.js               Mantine theme + status colors
  api.js, auth.js        fetch wrapper (Bearer token, 401 → login), token storage
  lib/                   dates, format, status, whatsapp, invoiceApi, invoiceActions, notify
  pages/                 Login, Dashboard, Invoices, InvoiceDetail, InvoicePrint (+ .css), Clients, Settings
  components/            ServerStatusGate, StatusBadge, GenerateModal, MarkPaidModal, ItemsEditor,
                         ManualInvoiceModal, WhatsAppButton, ConfirmModal, PageState
```
