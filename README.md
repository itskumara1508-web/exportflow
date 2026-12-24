# ExportFlow

Automated B2B Buyer Discovery & Email Outreach Dashboard built for Indian export businesses (default focus: Singing Bowls & Home Decor exported to the United States, customizable for any product or country).

## Tech Stack
- **Frontend:** Next.js 16 (App Router), React 19, Tailwind CSS v4, Lucide Icons, Recharts
- **Backend:** Next.js Route Handlers (`/api/*`), Zod validation
- **Database:** Prisma ORM with SQLite (`prisma/schema.prisma`, ready to switch to PostgreSQL for serverless deployments)
- **AI Integration:** Google Gemini API REST service with smart rule-based fallback
- **Email Integration:** Nodemailer (Gmail App Password / custom SMTP) with Product Presentation PDF attachments and simulated dry-run mode
- **File Parsing:** SheetJS (`xlsx`) for CSV/Excel import + formula-safe CSV export

## Core Modules
1. **Dashboard Overview (`/`)** — Editorial hero showcase, 6 live KPI cards, Recharts source & location analytics, integration mode strip, and tabbed activity/outreach history.
2. **Buyer Discovery (`/discover`)** — Search by product keyword, country, state, city, and source (`Google Maps`, `LinkedIn`, `Business Directories`, `Company Websites`) with automatic duplicate email & domain blocking.
3. **Buyer Database (`/buyers`)** — Searchable, filterable, sortable 12-column table with CSV/Excel import, email syntax & MX validation, AI B2B vs. Individual classification, inline outreach status updates, and filtered CSV export.
4. **Email Outreach & PDF Sender (`/outreach`)** — Select uncontacted valid B2B buyers, personalize with `{{Company_Name}}`, `{{Contact_Person}}`, `{{Product_Category}}`, attach a Product Presentation PDF, enforce daily limits & send delays, and log every email.
5. **Settings (`/settings`)** — Masked configuration for Gemini API, Gmail/SMTP, Google Maps Places API, and export defaults (environment variables take precedence).

## Local Development

```bash
npm install
cp .env.example .env
# Optional: set GEMINI_API_KEY, GOOGLE_MAPS_API_KEY, Gmail/SMTP credentials
npm run db:push
npm run db:seed
npm run dev
```

Open `http://localhost:3000`.

## Deployment Notes
- **Local / VPS / Railway / Render:** Works directly with SQLite and persistent disk storage.
- **Vercel / Serverless:** Update `datasource db { provider = "postgresql" }` in `prisma/schema.prisma`, point `DATABASE_URL` to a hosted PostgreSQL database (Neon, Supabase, or Vercel Postgres), and run `prisma db push && npm run db:seed`. Add any optional API keys in your host's Environment Variables dashboard.
