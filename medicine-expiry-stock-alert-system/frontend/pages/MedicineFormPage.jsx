import React, { useState } from "react";
import { Building2, CalendarClock, Package, Pill, Save, X } from "lucide-react";
import { Field } from "../components/UI.jsx";
import { CATEGORIES, MEDICINE_TYPES, UNITS_OF_MEASUREMENT } from "../utils/formatters.js";

export function MedicineFormPage({ form, setForm, onSubmit, editing, busy, onCancel }) {
  const [errors, setErrors] = useState({});

  const update = (key, value) => {
    setForm(prev => ({ ...prev, [key]: value }));
    if (errors[key]) setErrors(prev => ({ ...prev, [key]: "" }));
  };

  const validate = () => {
    const next = {};
    if (!form.medicineName?.trim()) next.medicineName = "Medicine name is required.";
    if (!form.medicineId?.trim()) next.medicineId = "Medicine ID / SKU is required.";
    if (!CATEGORIES.includes(form.category)) next.category = "Select a valid category.";

    const qty = Number(form.quantity);
    const min = Number(form.minimumStockLevel);
    const buy = Number(form.purchasePrice);
    const sell = Number(form.sellingPrice);

    if (form.quantity === "" || Number.isNaN(qty) || qty < 0) {
      next.quantity = "Available quantity must be 0 or greater.";
    }
    if (form.minimumStockLevel === "" || Number.isNaN(min) || min < 0) {
      next.minimumStockLevel = "Minimum stock level must be 0 or greater.";
    }
    if (form.purchasePrice === "" || Number.isNaN(buy) || buy < 0) {
      next.purchasePrice = "Purchase price cannot be negative.";
    }
    if (form.sellingPrice === "" || Number.isNaN(sell) || sell < 0) {
      next.sellingPrice = "Selling price cannot be negative.";
    }

    if (!form.manufacturingDate) next.manufacturingDate = "Manufacturing date is required.";
    if (!form.expiryDate) next.expiryDate = "Expiry date is required.";
    if (form.manufacturingDate && form.expiryDate) {
      if (new Date(form.expiryDate) <= new Date(form.manufacturingDate)) {
        next.expiryDate = "Expiry date must be later than manufacturing date.";
      }
    }

    setErrors(next);
    return Object.keys(next).length === 0;
  };

  const handleSubmit = e => {
    e.preventDefault();
    if (!validate()) return;
    onSubmit();
  };

  return (
    <div className="page-stack">
      <div className="page-header">
        <div>
          <span className="eyebrow">INVENTORY RECORD</span>
          <h1>{editing ? "Edit Medicine Record" : "Add New Medicine"}</h1>
          <p className="muted">
            Provide complete product, batch, stock, and supplier details to ensure accurate monitoring.
          </p>
        </div>
      </div>

      <form className="panel form-panel" onSubmit={handleSubmit} noValidate>
        <div className="form-section">
          <div className="form-section-head">
            <span className="section-badge tone-teal">
              <Pill size={18} />
            </span>
            <div>
              <h3>Medicine Information</h3>
              <p>Core product identification, classification, and clinical storage notes</p>
            </div>
          </div>

          <div className="form-grid-2">
            <Field label="Medicine Name" required error={errors.medicineName}>
              <input
                type="text"
                value={form.medicineName}
                onChange={e => update("medicineName", e.target.value)}
                placeholder="e.g., Amoxicillin 500mg"
              />
            </Field>

            <Field label="Medicine ID / SKU" required error={errors.medicineId}>
              <input
                type="text"
                value={form.medicineId}
                onChange={e => update("medicineId", e.target.value)}
                placeholder="e.g., MED-AMX-500"
              />
            </Field>

            <Field label="Category" required error={errors.category}>
              <select value={form.category} onChange={e => update("category", e.target.value)}>
                {CATEGORIES.map(c => (
                  <option key={c} value={c}>
                    {c}
                  </option>
                ))}
              </select>
            </Field>

            <Field label="Medicine Type">
              <select value={form.medicineType} onChange={e => update("medicineType", e.target.value)}>
                <option value="">Select type (optional)</option>
                {MEDICINE_TYPES.map(t => (
                  <option key={t} value={t}>
                    {t}
                  </option>
                ))}
              </select>
            </Field>

            <Field label="Manufacturer">
              <input
                type="text"
                value={form.manufacturer}
                onChange={e => update("manufacturer", e.target.value)}
                placeholder="e.g., Cipla Ltd."
              />
            </Field>

            <Field label="Storage Instructions">
              <input
                type="text"
                value={form.storageInstructions}
                onChange={e => update("storageInstructions", e.target.value)}
                placeholder="e.g., Store below 25°C in a dry place"
              />
            </Field>

            <Field label="Medicine Description" className="span-full">
              <textarea
                rows={3}
                value={form.description}
                onChange={e => update("description", e.target.value)}
                placeholder="Dosage notes, active ingredients, or handling remarks…"
              />
            </Field>
          </div>
        </div>

        <div className="form-section separated">
          <div className="form-section-head">
            <span className="section-badge tone-amber">
              <CalendarClock size={18} />
            </span>
            <div>
              <h3>Batch Information</h3>
              <p>Batch tracking and automated expiry window calculation</p>
            </div>
          </div>

          <div className="form-grid-3">
            <Field label="Batch Number">
              <input
                type="text"
                value={form.batchNumber}
                onChange={e => update("batchNumber", e.target.value)}
                placeholder="e.g., BTH-2026-09A"
              />
            </Field>

            <Field label="Manufacturing Date" required error={errors.manufacturingDate}>
              <input
                type="date"
                value={form.manufacturingDate}
                onChange={e => update("manufacturingDate", e.target.value)}
              />
            </Field>

            <Field label="Expiry Date" required error={errors.expiryDate}>
              <input
                type="date"
                value={form.expiryDate}
                onChange={e => update("expiryDate", e.target.value)}
              />
            </Field>
          </div>
        </div>

        <div className="form-section separated">
          <div className="form-section-head">
            <span className="section-badge tone-blue">
              <Package size={18} />
            </span>
            <div>
              <h3>Stock &amp; Pricing Information</h3>
              <p>Unit counts, low-stock threshold, and unit valuation</p>
            </div>
          </div>

          <div className="form-grid-3">
            <Field label="Available Quantity" required error={errors.quantity}>
              <input
                type="number"
                min="0"
                step="1"
                value={form.quantity}
                onChange={e => update("quantity", e.target.value)}
                placeholder="0"
              />
            </Field>

            <Field label="Minimum Stock Level" required error={errors.minimumStockLevel}>
              <input
                type="number"
                min="0"
                step="1"
                value={form.minimumStockLevel}
                onChange={e => update("minimumStockLevel", e.target.value)}
                placeholder="10"
              />
            </Field>

            <Field label="Unit of Measurement">
              <select
                value={form.unitOfMeasurement || "Units"}
                onChange={e => update("unitOfMeasurement", e.target.value)}
              >
                {UNITS_OF_MEASUREMENT.map(u => (
                  <option key={u} value={u}>
                    {u}
                  </option>
                ))}
              </select>
            </Field>

            <Field label="Purchase Price (₹)" required error={errors.purchasePrice}>
              <input
                type="number"
                min="0"
                step="0.01"
                value={form.purchasePrice}
                onChange={e => update("purchasePrice", e.target.value)}
                placeholder="0.00"
              />
            </Field>

            <Field label="Selling Price (₹)" required error={errors.sellingPrice}>
              <input
                type="number"
                min="0"
                step="0.01"
                value={form.sellingPrice}
                onChange={e => update("sellingPrice", e.target.value)}
                placeholder="0.00"
              />
            </Field>
          </div>
        </div>

        <div className="form-section separated">
          <div className="form-section-head">
            <span className="section-badge tone-cyan">
              <Building2 size={18} />
            </span>
            <div>
              <h3>Supplier Information</h3>
              <p>Vendor details stored with this batch for procurement reference</p>
            </div>
          </div>

          <div className="form-grid-2">
            <Field label="Supplier Name">
              <input
                type="text"
                value={form.supplierName}
                onChange={e => update("supplierName", e.target.value)}
                placeholder="e.g., MedCare Distributors"
              />
            </Field>

            <Field label="Supplier Contact">
              <input
                type="tel"
                value={form.supplierContact}
                onChange={e => update("supplierContact", e.target.value)}
                placeholder="e.g., +91 98111 22334"
              />
            </Field>

            <Field label="Supplier Address" className="span-full">
              <input
                type="text"
                value={form.supplierAddress}
                onChange={e => update("supplierAddress", e.target.value)}
                placeholder="Warehouse / office street address"
              />
            </Field>
          </div>
        </div>

        <div className="form-actions-bar">
          <button type="button" className="btn btn-outline" onClick={onCancel} disabled={busy}>
            <X size={15} /> Cancel
          </button>
          <button type="submit" className="btn btn-primary" disabled={busy}>
            <Save size={15} /> {busy ? "Saving…" : editing ? "Save Changes" : "Save Medicine"}
          </button>
        </div>
      </form>
    </div>
  );
}
