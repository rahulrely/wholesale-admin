# OCTEN Merchant Admin

OCTEN Merchant Admin is the web dashboard wholesale business owners use to manage day-to-day operations. This repository contains the **admin frontend only**. It is one part of the OCTEN platform, which consists of three coordinated applications:

1. **Admin dashboard (this app)** — browser-based workspace for the merchant/owner.
2. **Backend API** — shared service for authentication, business records, permissions, calculations, and persistence. The deployed API is a separate project (NestJS, normally mounted at `/api/v1`).
3. **Android app** — customer-facing mobile app for retailers to view their account and receive updates in their notification inbox.

The dashboard and Android app use the backend as the source of truth. For example, the admin records an order decision or payment in the dashboard; the backend validates and saves it; the Android app reads the customer-facing account and notification data from the backend. This repository does not contain the backend implementation or Android application.

## What the dashboard does

After owner authentication, the dashboard provides an operational overview and pages for the following workflows:

- **Customers** — browse and search retailer accounts, view billing/shop/contact and state details, maintain customer information, manage saved customer prices, and archive or restore accounts where permitted.
- **Products & stock** — manage the catalog, product images, GST rates and prices, stock thresholds, and one-, two-, or three-level quantity configurations. Product/order unit relationships use backend UUIDs internally; human-readable product codes are shown in the interface.
- **Orders** — review incoming orders, inspect items and suggested prices, choose accepted unit prices, optionally save those prices for future orders, and confirm or reject orders.
- **Invoices** — view invoice snapshots and line items, print invoice details in the browser, and request an authenticated invoice PDF from the backend.
- **Payments** — record customer collections and optionally apply a payment to an open invoice.
- **Khata / ledger** — review customer debit/credit activity and outstanding balances, send payment-due inbox reminders, and open a WhatsApp reminder using the customer’s phone number.
- **Deliveries** — schedule deliveries and advance their status, reschedule for tomorrow (with an editable date/time), or record a failed delivery.
- **Routes** — maintain delivery routes and send delivery-update notices to customers assigned to a route.
- **Notifications** — view admin-facing notifications and mark them as read.

The dashboard uses human-readable business identifiers in customer-facing admin UI (customer, product, order, and invoice codes or names where appropriate). UUIDs remain internal for API paths, entity relationships, and React keys.

### Android notifications

Notification actions in this dashboard call the backend’s customer notification endpoint. The documented endpoint stores an item in the customer’s Android-app inbox; it does **not by itself send an operating-system push notification**. Push delivery requires backend integration with the configured push provider. See [`docs/backend-api-requirements.md`](docs/backend-api-requirements.md) for known API requirements, including this distinction.

## Technology and architecture

- Next.js 16 App Router, React 19, TypeScript
- Tailwind CSS 4 and Lucide icons
- Server-rendered dashboard pages for authenticated data loading
- Client components for interactive forms, tables, decisions, and actions
- Same-origin Next.js API routes as a backend-for-frontend (BFF): browser requests go through `/api/backend/*`, which adds the owner access token and forwards requests to the configured API
- Access and refresh tokens are kept in HTTP-only cookies; backend credentials are not embedded in client code

The dashboard requires an owner account. Requests that do not meet the owner role requirement are rejected by the login/session flow and/or backend.

## Local development

### Requirements

- Node.js compatible with the installed Next.js 16 release
- npm
- A running OCTEN backend API and an owner account for authenticated pages

### Configure the API URL

Create a local `.env` file from the example and set the backend base URL. Include the API prefix:

```env
BACKEND_API_URL=http://localhost:8000/api/v1
```

The repository’s `.env.example` shows the default local value. Do not commit real credentials or secrets.

### Install and run

```bash
npm install
npm run dev
```

Open [http://localhost:3000](http://localhost:3000). Sign in using an owner account supported by the backend.

For a production build:

```bash
npm run build
npm run start
```

`npm run start` serves the previously built Next.js app; run `npm run build` after source or environment configuration changes. For linting, run:

```bash
npm run lint
```

## API behavior and integration notes

- Frontend API calls use the configured `BACKEND_API_URL`; the browser should call this app’s `/api/backend/*` proxy rather than the backend host directly.
- API request relationships use UUIDs. Visible labels should use human-readable codes/names; do not display UUIDs as fallbacks.
- Financial calculations, permissions, invoice payment status, stock changes, and record persistence belong to the backend. The frontend submits the requested operation and renders the backend result.
- Invoice PDF generation and temporary authenticated download links are provided by the backend. The frontend downloads the returned PDF as a Blob; it does not generate or store PDFs.
- Notification inbox records and Android push delivery are separate backend capabilities.
- Some navigation areas may show an API-gap notice until their backend endpoints are available. The dashboard does not replace those services with local or duplicate business logic.

## Repository layout

```text
src/
  app/                       App Router pages, layouts, and BFF/auth routes
  components/forms/          Create and edit forms
  components/layout/         Dashboard shell and navigation
  components/shared/         Reusable tables, detail views, and actions
  lib/                       API types, authentication, and shared utilities
public/                      Static assets such as logos and icons
docs/                        Integration notes and backend API requirements
```

## Related applications

This is the OCTEN **admin web client**, not the full three-app product. Backend API contracts and deployment are maintained with the backend project. The Android customer application is maintained separately and consumes customer-scoped APIs exposed by that backend.
