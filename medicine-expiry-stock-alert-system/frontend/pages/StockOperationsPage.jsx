import React, { useEffect, useMemo, useState } from "react";
import {
  ArrowDownToLine,
  ArrowUpFromLine,
  Download,
  History,
  Printer,
  RefreshCw,
  Search
} from "lucide-react";
import {
  EmptyState,
  ErrorState,
  Field,
  LoadingSkeleton,
  Pagination,
  StatusBadge
} from "../components/UI.jsx";
import {
  STOCK_OUT_REASONS,
  downloadCsv,
  formatDate,
  getTodayInput
} from "../utils/formatters.js";

export function StockOperationsPage({
  mode = "in",
  medicines,
  transactions,
  loadingTransactions,
  errorTransactions,
  preselectedMedicineId,
  defaultRowsPerPage = 10,
  onSubmitTransaction,
  onRefreshTransactions
}) {
  const isStockIn = mode === "in";
  const isStockOut = mode === "out";
  const isHistory = mode === "history";

  const [selectedId, setSelectedId] = useState(preselectedMedicineId || "");
  const [quantity, setQuantity] = useState("");
  const [txDate, setTxDate] = useState(getTodayInput());
  const [reference, setReference] = useState("");
  const [notes, setNotes] = useState("");
  const [formErrors, setFormErrors] = useState({});
  const [submitting, setSubmitting] = useState(false);

  // History filters
  const [search, setSearch] = useState("");
  const [typeFilter, setTypeFilter] = useState("all");
  const [page, setPage] = useState(1);
  const [pageSize, setPageSize] = useState(defaultRowsPerPage);

  useEffect(() => {
    if (preselectedMedicineId) {
      setSelectedId(preselectedMedicineId);
    } else if (!selectedId && medicines.length > 0) {
      setSelectedId(medicines[0]._id);
    }
  }, [preselectedMedicineId, medicines, mode]);

  useEffect(() => {
    setFormErrors({});
    setQuantity("");
    setReference("");
    setNotes("");
    setTxDate(getTodayInput());
  }, [mode]);

  const selectedMed = useMemo(
    () => medicines.find(m => m._id === selectedId) || null,
    [medicines, selectedId]
  );

  const handleSave = async e => {
    e.preventDefault();
    const nextErr = {};
    if (!selectedId || !selectedMed) nextErr.medicine = "Please select a medicine.";
    const amt = Number(quantity);
    if (!quantity || !Number.isInteger(amt) || amt <= 0) {
      nextErr.quantity = "Enter a positive whole-number quantity.";
    } else if (isStockOut && selectedMed && amt > Number(selectedMed.quantity)) {
      nextErr.quantity = `Cannot reduce by ${amt}; only ${selectedMed.quantity} available.`;
    }
    if (!txDate) nextErr.date = "Transaction date is required.";

    setFormErrors(nextErr);
    if (Object.keys(nextErr).length > 0) return;

    setSubmitting(true);
    try {
      const ok = await onSubmitTransaction(selectedId, {
        transactionType: isStockIn ? "ADD" : "REDUCE",
        quantity: amt,
        date: txDate,
        reference: reference.trim(),
        notes: notes.trim()
      });
      if (ok) {
        setQuantity("");
        setReference("");
        setNotes("");
      }
    } finally {
      setSubmitting(false);
    }
  };

  const filteredTransactions = useMemo(() => {
    const q = search.trim().toLowerCase();
    return transactions.filter(t => {
      if (isStockIn && t.transactionType !== "ADD") return false;
      if (isStockOut && t.transactionType !== "REDUCE") return false;
      if (isHistory && typeFilter !== "all" && t.transactionType !== typeFilter) return false;
      if (q) {
        const hay = [t.medicineName, t.batchNumber, t.reference, t.notes].join(" ").toLowerCase();
        if (!hay.includes(q)) return false;
      }
      return true;
    });
  }, [transactions, isStockIn, isStockOut, isHistory, typeFilter, search]);

  const totalPages = Math.max(1, Math.ceil(filteredTransactions.length / pageSize));
  const safePage = Math.min(page, totalPages);
  const pagedTransactions = filteredTransactions.slice(
    (safePage - 1) * pageSize,
    safePage * pageSize
  );

  if (isHistory) {
    return (
      <div className="page-stack">
        <div className="page-header">
          <div>
            <span className="eyebrow">STOCK MANAGEMENT</span>
            <h1>Stock Movement History</h1>
            <p className="muted">
              Complete audit trail of Stock In receipts and Stock Out dispatches persisted in MongoDB.
            </p>
          </div>
          <div className="page-actions">
            <button
              type="button"
              className="btn btn-outline"
              disabled={!filteredTransactions.length}
              onClick={() =>
                downloadCsv(
                  filteredTransactions,
                  [
                    { label: "Date", value: r => formatDate(r.date) },
                    { label: "Medicine", key: "medicineName" },
                    { label: "Batch", key: "batchNumber" },
                    { label: "Type", value: r => (r.transactionType === "ADD" ? "Stock In" : "Stock Out") },
                    { label: "Quantity Changed", key: "quantityChanged" },
                    { label: "Previous Stock", key: "previousQuantity" },
                    { label: "Updated Stock", key: "updatedQuantity" },
                    { label: "Reference / Reason", key: "reference" }
                  ],
                  "medstock-stock-movements.csv"
                )
              }
            >
              <Download size={15} /> Export CSV
            </button>
            <button type="button" className="btn btn-outline" onClick={() => window.print()}>
              <Printer size={15} /> Print
            </button>
            <button type="button" className="btn btn-primary" onClick={onRefreshTransactions}>
              <RefreshCw size={15} /> Refresh
            </button>
          </div>
        </div>

        <section className="panel table-panel">
          <div className="panel-head table-panel-head">
            <div>
              <h3>
                Transaction Ledger <span className="count-pill">{filteredTransactions.length}</span>
              </h3>
              <p>Newest stock movements shown first</p>
            </div>
          </div>

          <div className="filter-toolbar">
            <div className="search-input-box">
              <Search size={16} />
              <input
                type="search"
                value={search}
                onChange={e => {
                  setSearch(e.target.value);
                  setPage(1);
                }}
                placeholder="Search medicine, batch number, or reference…"
              />
            </div>

            <select
              value={typeFilter}
              onChange={e => {
                setTypeFilter(e.target.value);
                setPage(1);
              }}
            >
              <option value="all">All Movement Types</option>
              <option value="ADD">Stock In (+)</option>
              <option value="REDUCE">Stock Out (−)</option>
            </select>
          </div>

          {loadingTransactions ? (
            <LoadingSkeleton />
          ) : errorTransactions ? (
            <ErrorState message={errorTransactions} onRetry={onRefreshTransactions} />
          ) : pagedTransactions.length ? (
            <>
              <div className="table-wrap">
                <table className="data-table">
                  <thead>
                    <tr>
                      <th>Date</th>
                      <th>Medicine</th>
                      <th>Batch</th>
                      <th>Movement</th>
                      <th>Qty Changed</th>
                      <th>Previous</th>
                      <th>Updated</th>
                      <th>Reference / Reason</th>
                    </tr>
                  </thead>
                  <tbody>
                    {pagedTransactions.map(t => (
                      <tr key={t._id}>
                        <td>{formatDate(t.date)}</td>
                        <td>
                          <strong>{t.medicineName || "Medicine"}</strong>
                          {t.notes ? <small>{t.notes}</small> : null}
                        </td>
                        <td>
                          <span className="mono-chip">{t.batchNumber || "—"}</span>
                        </td>
                        <td>
                          <StatusBadge value={t.transactionType} />
                        </td>
                        <td>
                          <strong className={t.transactionType === "ADD" ? "text-success" : "text-danger"}>
                            {t.transactionType === "ADD" ? "+" : "−"}
                            {t.quantityChanged}
                          </strong>
                        </td>
                        <td>{t.previousQuantity}</td>
                        <td>
                          <strong>{t.updatedQuantity}</strong>
                        </td>
                        <td>{t.reference || "—"}</td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
              <Pagination
                totalItems={filteredTransactions.length}
                page={safePage}
                pageSize={pageSize}
                onPageChange={setPage}
                onPageSizeChange={s => {
                  setPageSize(s);
                  setPage(1);
                }}
              />
            </>
          ) : (
            <EmptyState
              icon={History}
              title="No stock movements found"
              text="Record Stock In or Stock Out transactions to see ledger entries here."
            />
          )}
        </section>
      </div>
    );
  }

  return (
    <div className="page-stack">
      <div className="page-header">
        <div>
          <span className="eyebrow">STOCK MANAGEMENT</span>
          <h1>{isStockIn ? "Stock In — Receive Inventory" : "Stock Out — Issue / Deduct Stock"}</h1>
          <p className="muted">
            {isStockIn
              ? "Add newly received units to an existing medicine batch and log the supplier reference."
              : "Deduct dispensed, transferred, or disposed units while enforcing non-negative stock."}
          </p>
        </div>
      </div>

      <div className="stock-ops-grid">
        <section className="panel form-panel">
          <div className="form-section-head">
            <span className={`section-badge ${isStockIn ? "tone-teal" : "tone-amber"}`}>
              {isStockIn ? <ArrowDownToLine size={18} /> : <ArrowUpFromLine size={18} />}
            </span>
            <div>
              <h3>{isStockIn ? "Stock In Transaction" : "Stock Out Transaction"}</h3>
              <p>Updates live MongoDB inventory and records transaction history</p>
            </div>
          </div>

          {medicines.length ? (
            <form onSubmit={handleSave} className="form-stack" noValidate>
              <Field label="Select Medicine & Batch" required error={formErrors.medicine}>
                <select
                  value={selectedId}
                  onChange={e => {
                    setSelectedId(e.target.value);
                    setFormErrors(prev => ({ ...prev, medicine: "", quantity: "" }));
                  }}
                >
                  <option value="">Choose medicine…</option>
                  {medicines.map(m => (
                    <option key={m._id} value={m._id}>
                      {m.medicineName} ({m.medicineId}) — Batch: {m.batchNumber || "N/A"} — Stock: {m.quantity}
                    </option>
                  ))}
                </select>
              </Field>

              {selectedMed && (
                <div className="selected-batch-banner">
                  <div>
                    <small>Batch Number</small>
                    <strong>{selectedMed.batchNumber || "—"}</strong>
                  </div>
                  <div>
                    <small>Current Available Stock</small>
                    <strong>
                      {selectedMed.quantity} {selectedMed.unitOfMeasurement || "Units"}
                    </strong>
                  </div>
                  <div>
                    <small>Min Level</small>
                    <strong>{selectedMed.minimumStockLevel}</strong>
                  </div>
                  <div>
                    <small>Status</small>
                    <StatusBadge value={selectedMed.status} />
                  </div>
                </div>
              )}

              <div className="form-grid-2">
                <Field
                  label={isStockIn ? "Quantity to Add" : "Quantity to Deduct"}
                  required
                  error={formErrors.quantity}
                  hint={
                    isStockOut && selectedMed
                      ? `Maximum available: ${selectedMed.quantity}`
                      : "Whole positive integers only"
                  }
                >
                  <input
                    type="number"
                    min="1"
                    max={isStockOut && selectedMed ? selectedMed.quantity : undefined}
                    step="1"
                    value={quantity}
                    onChange={e => {
                      setQuantity(e.target.value);
                      if (formErrors.quantity) setFormErrors(p => ({ ...p, quantity: "" }));
                    }}
                    placeholder="Enter quantity"
                  />
                </Field>

                <Field label="Transaction Date" required error={formErrors.date}>
                  <input
                    type="date"
                    value={txDate}
                    onChange={e => {
                      setTxDate(e.target.value);
                      if (formErrors.date) setFormErrors(p => ({ ...p, date: "" }));
                    }}
                  />
                </Field>
              </div>

              {isStockIn ? (
                <Field label="Supplier / Invoice Reference">
                  <input
                    type="text"
                    value={reference}
                    onChange={e => setReference(e.target.value)}
                    placeholder={
                      selectedMed?.supplierName
                        ? `e.g., ${selectedMed.supplierName} / INV-2026-104`
                        : "Supplier name or invoice reference"
                    }
                  />
                </Field>
              ) : (
                <Field label="Reason / Reference">
                  <select
                    value={STOCK_OUT_REASONS.includes(reference) ? reference : reference ? "__custom__" : ""}
                    onChange={e => {
                      if (e.target.value !== "__custom__") setReference(e.target.value);
                    }}
                  >
                    <option value="">Select reason (optional)</option>
                    {STOCK_OUT_REASONS.map(r => (
                      <option key={r} value={r}>
                        {r}
                      </option>
                    ))}
                  </select>
                </Field>
              )}

              <Field label="Notes / Remarks">
                <textarea
                  rows={2}
                  value={notes}
                  onChange={e => setNotes(e.target.value)}
                  placeholder="Optional reference details or remarks…"
                />
              </Field>

              <button
                type="submit"
                className={`btn ${isStockIn ? "btn-primary" : "btn-amber"}`}
                disabled={submitting}
              >
                {isStockIn ? <ArrowDownToLine size={16} /> : <ArrowUpFromLine size={16} />}
                {submitting
                  ? "Recording Transaction…"
                  : isStockIn
                    ? "Confirm Stock In"
                    : "Confirm Stock Out"}
              </button>
            </form>
          ) : (
            <EmptyState
              title="No medicines available"
              text="Add a medicine record before recording stock transactions."
            />
          )}
        </section>

        <section className="panel">
          <div className="panel-head">
            <div>
              <h3>Recent {isStockIn ? "Stock In" : "Stock Out"} Activity</h3>
              <p>Latest recorded {isStockIn ? "additions" : "deductions"}</p>
            </div>
            <button type="button" className="btn btn-ghost btn-sm" onClick={onRefreshTransactions}>
              <RefreshCw size={14} /> Refresh
            </button>
          </div>

          {loadingTransactions ? (
            <LoadingSkeleton />
          ) : filteredTransactions.length ? (
            <div className="tx-feed">
              {filteredTransactions.slice(0, 8).map(t => (
                <div className="tx-feed-item" key={t._id}>
                  <div>
                    <strong>{t.medicineName || "Medicine"}</strong>
                    <small>
                      {formatDate(t.date)}
                      {t.reference ? ` · ${t.reference}` : ""}
                    </small>
                  </div>
                  <div className="tx-feed-right">
                    <span className={t.transactionType === "ADD" ? "text-success" : "text-danger"}>
                      {t.transactionType === "ADD" ? "+" : "−"}
                      {t.quantityChanged}
                    </span>
                    <small>
                      {t.previousQuantity} → {t.updatedQuantity}
                    </small>
                  </div>
                </div>
              ))}
            </div>
          ) : (
            <EmptyState
              icon={History}
              title={`No ${isStockIn ? "Stock In" : "Stock Out"} history`}
              text="Transactions recorded here will appear immediately."
            />
          )}
        </section>
      </div>
    </div>
  );
}
