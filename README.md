# MedStock – Medicine Expiry and Stock Alert Management System

A full-stack pharmacy inventory management SaaS platform built with **React 18**, **Node.js / Express**, **MongoDB / Mongoose**, **Chart.js**, and **JWT + bcrypt** authentication.

---

## 1. Problem Identification & Project Overview

Pharmacies, clinics, and hospital dispensaries face recurring operational losses and patient-safety risks from **expired medicine batches**, **unmonitored stockouts**, and **manual spreadsheet tracking**.

**MedStock** solves this by providing a centralized, real-time inventory control platform that:
- Tracks every medicine batch with manufacturing and expiry dates.
- Dynamically classifies batches into **Expired**, **Expiring within 30 / 60 / 90 days**, and **Safe**.
- Triggers live **Low Stock Alerts** whenever available stock drops to or below the configured minimum threshold.
- Enforces **non-negative stock integrity** with a complete **Stock In / Stock Out** audit ledger.

### Target Users
- Community & retail pharmacy administrators
- Hospital and clinic dispensary managers
- Medical store inventory coordinators

---

## 2. Technology Stack

| Layer | Technology |
| --- | --- |
| **Frontend** | React 18, JavaScript (ES Modules), CSS3, Vite 6, Lucide React, Chart.js (`react-chartjs-2`), Axios |
| **Backend** | Node.js, Express.js, REST API, CORS, dotenv |
| **Database** | MongoDB, Mongoose ODM |
| **Security** | JWT (`jsonwebtoken`), password hashing (`bcryptjs`) |
| **Testing** | Node.js built-in test runner (`node --test`) |

---

## 3. Application Modules & Workflow

- **Authentication & Security:** Administrator registration, login, JWT session protection, profile management, and password change.
- **Dashboard:** Live KPI cards (Total Medicines, Active Stock, Expiring Soon, Expired, Low Stock, Categories), 4 Chart.js visualizations (Category Doughnut, Monthly Stock Movement Bar, Expiry Distribution Doughnut, 6-Month Stock Trends Line), and action tables.
- **All Medicines & Add/Edit Form:** Search, multi-filter (category, expiry, stock), column sorting, pagination, CSV export, Print, and 4-section validated medicine form.
- **Batch Management:** Batch-level tracking of batch numbers, manufacturing/expiry dates, quantities, and expiry windows.
- **Expiry Management:** Dedicated **Expiry Overview** (`Expired`, `0–30d`, `31–60d`, `61–90d`, `Safe`), **Expiring Soon**, and **Expired Medicines** views.
- **Stock Management:** Dedicated **Stock In**, **Stock Out** (prevents negative stock), **Stock Movement History**, and **Low Stock Alerts**.
- **Categories & Supplier Directory:** Category-wise inventory breakdown and supplier directory aggregated from stored medicine records.
- **Analytics & Reports:** Purchase/retail inventory valuation, expired exposure, category & movement analysis, and filterable Printable/CSV reports.
- **Settings:** MongoDB-persisted workspace preferences (pharmacy name, default minimum stock, table page size, alert toggles).

---

## 4. Database Collections (MongoDB / Mongoose)

1. **`admins`**: `name`, `email` (unique), `password` (bcrypt hash), `contactNumber`, `role`, `settings`
2. **`medicines`**: `medicineName`, `medicineId` (unique uppercase SKU), `category`, `medicineType`, `manufacturer`, `batchNumber`, `purchasePrice`, `sellingPrice`, `quantity`, `minimumStockLevel`, `unitOfMeasurement`, `manufacturingDate`, `expiryDate`, `supplierName`, `supplierContact`, `supplierAddress`, `storageInstructions`, `description`
3. **`stocktransactions`**: `medicine` (ObjectId ref), `medicineName`, `batchNumber`, `transactionType` (`ADD` / `REDUCE`), `quantityChanged`, `previousQuantity`, `updatedQuantity`, `reference`, `notes`, `date`

---

## 5. REST API Endpoints

| Method | Endpoint | Description | Auth |
| --- | --- | --- | --- |
| `GET` | `/api/health` | Server & MongoDB connectivity check | Public |
| `POST` | `/api/auth/register` | Register admin account | Public |
| `POST` | `/api/auth/login` | Authenticate & issue JWT | Public |
| `GET` / `PUT` | `/api/auth/me`, `/api/auth/profile` | Fetch / update admin profile | JWT |
| `PUT` | `/api/auth/password` | Change password | JWT |
| `GET` / `PUT` | `/api/settings` | Read / update workspace settings | JWT |
| `GET` / `POST` | `/api/medicines` | List (filtered/sorted) or create medicine | JWT |
| `GET` / `PUT` / `DELETE` | `/api/medicines/:id` | Read, update, or delete medicine | JWT |
| `POST` | `/api/medicines/:id/stock` | Record Stock In (`ADD`) / Stock Out (`REDUCE`) | JWT |
| `GET` | `/api/transactions` | Global stock movement history | JWT |
| `GET` | `/api/dashboard` | Live counts, charts, and alert tables | JWT |
| `GET` | `/api/alerts` | Expired, expiring soon, and low-stock lists | JWT |
| `GET` | `/api/reports` | Filtered inventory or movement reports | JWT |

---

## 6. Local Setup & Running

### Prerequisites
- Node.js 18+
- MongoDB Community Server (running locally) or a MongoDB Atlas connection string

### Steps
```bash
npm install
cp .env.example .env   # Configure MONGODB_URI and JWT_SECRET
npm run dev            # Starts Express + Vite on http://localhost:5000
```

On Windows, you can also double-click `START_MEDSTOCK.bat`.

### Optional Sample Data
```bash
npm run seed           # Inserts 6 realistic sample medicine batches & transactions (only if empty)
```

---

## 7. Testing & Verification

```bash
npm run check          # Backend syntax check
npm run build          # Production Vite build into dist/
npm test               # Automated end-to-end API, validation, and MongoDB test suite
```

---

## 8. Live Cloud Deployment Guide

### Option A: Single-Service Deployment on Render (`render.yaml` included)
1. Push the project to GitHub.
2. Create a free **MongoDB Atlas** cluster and copy its connection URI (`MONGODB_URI`).
3. On **Render**, create a **New Web Service** (or Blueprint using `render.yaml`):
   - **Build Command:** `npm install && npm run build`
   - **Start Command:** `NODE_ENV=production npm start`
   - **Environment Variables:** `NODE_ENV=production`, `MONGODB_URI=<your-atlas-uri>`, `JWT_SECRET=<random-secret>`
4. Express serves both the compiled React production bundle (`dist/`) and `/api/*` routes on the live HTTPS URL.

### Option B: Split Hosting (Vercel Frontend + Render Backend)
1. Deploy the backend on Render (`npm install` / `npm start`) with `CORS_ORIGIN=https://<your-vercel-app>.vercel.app`.
2. Deploy the frontend on **Vercel** (`vercel.json` included for SPA routing) with **Build Command:** `npm run build`, **Output Directory:** `dist`, and environment variable `VITE_API_URL=https://<your-render-backend>.onrender.com`.
