# MedStock Upgrade Notes

## Preserved existing modules
- Admin login and registration flow
- Medicine add, edit, view and delete
- Medicine search, category filters, expiry filters and stock filters
- Expiry and low-stock calculations
- Stock add/reduce workflow and per-medicine transaction history
- Dashboard charts and attention cards
- CSV reports and print view
- Admin profile and password change

## Added in this upgrade
- Corrected `npm run dev` and `npm start` to launch `backend/server.js`.
- Added a Batch Management workspace. Existing medicine entries already contain batch number, dates and quantity, so this workspace treats each medicine record as a batch-level record without destructive data migration.
- Added a Supplier Directory summarised from supplier information already present in medicine records.
- Added a Stock Movements workspace backed by a new authenticated `/api/transactions` endpoint.
- Added an Inventory Analytics workspace with live inventory cost estimates, expired stock cost estimate, expiry chart and category chart.
- Added responsive styling for the expanded navigation and new workspaces.
- Added a production build script (`npm run build`).
- Added metadata and setup/upgrade documentation.

## Data safety
No existing database collections or existing medicine records are dropped or rewritten by this upgrade. New pages read the current data. Existing APIs remain available.

## Not included as working integrations
AI demand forecasting, OCR invoice extraction, email/WhatsApp delivery, supplier purchase-order workflow, disposal approval, medicine recall automation, full RBAC and multi-branch inventory are not represented as completed features in this ZIP. They require dedicated implementation, credentials or operational rules and should not be presented as live until tested.

## Start
1. Install Node.js 18 or later and MongoDB.
2. Copy `.env.example` to `.env` and set `MONGODB_URI` and a unique `JWT_SECRET`.
3. Run `npm install`.
4. Run `npm run dev`.
5. Open `http://localhost:5000`.
