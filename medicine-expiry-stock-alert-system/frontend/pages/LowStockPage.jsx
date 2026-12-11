import React, { useMemo, useState } from "react";
import { AlertTriangle, ArrowDownToLine, Download, Eye, Search } from "lucide-react";
import {
  EmptyState,
  ErrorState,
  LoadingSkeleton,
  Pagination,
  StatCard,
  StatusBadge
} from "../components/UI.jsx";
import { downloadCsv } from "../utils/formatters.js";

export function LowStockPage({
  medicines,
  loading,
  error,
  onRetry,
  defaultRowsPerPage = 10,
  onView,
  onQuickStockIn
}) {
  const [term, setTerm] = useState("");
  const [page, setPage] = useState(1);
  const [pageSize, setPageSize] = useState(defaultRowsPerPage);

  const lowItems = useMemo(() => {
    const q = term.trim().toLowerCase();
    return medicines
      .filter(m => Number(m.quantity) <= Number(m.minimumStockLevel))
      .filter(m => {
        if (!q) return true;
        return [m.medicineName, m.medicineId, m.supplierName, m.category]
          .join(" ")
          .toLowerCase()
          .includes(q);
      })
      .sort((a, b) => a.quantity - a.minimumStockLevel - (b.quantity - b.minimumStockLevel));
  }, [medicines, term]);

  const outOfStockCount = useMemo(
    () => lowItems.filter(m => Number(m.quantity) === 0).length,
    [lowItems]
  );

  const totalShortage = useMemo(
    () =>
      lowItems.reduce(
        (sum, m) => sum + Math.max(0, Number(m.minimumStockLevel) - Number(m.quantity)),
        0
      ),
    [lowItems]
  );

  const totalPages = Math.max(1, Math.ceil(lowItems.length / pageSize));
  const safePage = Math.min(page, totalPages);
  const paged = lowItems.slice((safePage - 1) * pageSize, safePage * pageSize);

  const getSuggestion = m => {
    const qty = Number(m.quantity);
    const min = Number(m.minimumStockLevel);
    if (qty === 0) return `Urgent restock needed (0 left; target ≥ ${min})`;
    if (qty < min) return `Reorder at least ${min - qty} ${m.unitOfMeasurement || "units"} to meet minimum`;
    return `At minimum threshold — schedule replenishment`;
  };

  return (
    <div className="page-stack">
      <div className="page-header">
        <div>
          <span className="eyebrow">STOCK MANAGEMENT</span>
          <h1>Low Stock Alerts</h1>
          <p className="muted">
            Live alerts for medicines whose available quantity is at or below their configured minimum stock level.
          </p>
        </div>
        <div className="page-actions">
          <button
            type="button"
            className="btn btn-outline"
            disabled={!lowItems.length}
            onClick={() =>
              downloadCsv(
                lowItems,
                [
                  { label: "Medicine Name", key: "medicineName" },
                  { label: "Medicine ID", key: "medicineId" },
                  { label: "Current Quantity", key: "quantity" },
                  { label: "Minimum Stock Level", key: "minimumStockLevel" },
                  {
                    label: "Stock Shortage",
                    value: r => Math.max(0, Number(r.minimumStockLevel) - Number(r.quantity))
                  },
                  { label: "Supplier", key: "supplierName" },
                  { label: "Supplier Contact", key: "supplierContact" }
                ],
                "medstock-low-stock-alerts.csv"
              )
            }
          >
            <Download size={15} /> Export CSV
          </button>
        </div>
      </div>

      <div className="kpi-grid kpi-3">
        <StatCard
          label="Low Stock Medicines"
          value={lowItems.length}
          sub="At or below minimum level"
          icon={AlertTriangle}
          tone="amber"
        />
        <StatCard
          label="Out of Stock"
          value={outOfStockCount}
          sub="Zero available units"
          icon={AlertTriangle}
          tone="red"
        />
        <StatCard
          label="Total Unit Deficit"
          value={totalShortage.toLocaleString("en-IN")}
          sub="Units needed to reach minimums"
          icon={ArrowDownToLine}
          tone="teal"
        />
      </div>

      <section className="panel table-panel">
        <div className="panel-head table-panel-head">
          <div>
            <h3>
              Replenishment Queue <span className="count-pill">{lowItems.length}</span>
            </h3>
            <p>Calculated dynamically from database quantities and minimum thresholds</p>
          </div>
        </div>

        <div className="filter-toolbar">
          <div className="search-input-box">
            <Search size={16} />
            <input
              type="search"
              value={term}
              onChange={e => {
                setTerm(e.target.value);
                setPage(1);
              }}
              placeholder="Search low-stock medicines or suppliers…"
            />
          </div>
        </div>

        {loading ? (
          <LoadingSkeleton />
        ) : error ? (
          <ErrorState message={error} onRetry={onRetry} />
        ) : paged.length ? (
          <>
            <div className="table-wrap">
              <table className="data-table">
                <thead>
                  <tr>
                    <th>Medicine Name</th>
                    <th>Current Qty</th>
                    <th>Min Stock Level</th>
                    <th>Stock Shortage</th>
                    <th>Supplier</th>
                    <th>Suggested Action</th>
                    <th className="actions-col">Quick Action</th>
                  </tr>
                </thead>
                <tbody>
                  {paged.map(m => {
                    const shortage = Math.max(0, Number(m.minimumStockLevel) - Number(m.quantity));
                    return (
                      <tr key={m._id}>
                        <td>
                          <strong>{m.medicineName}</strong>
                          <small>
                            {m.medicineId} · {m.category}
                          </small>
                        </td>
                        <td>
                          <strong className="text-danger">{m.quantity}</strong>{" "}
                          <small className="inline-unit">{m.unitOfMeasurement || "Units"}</small>
                        </td>
                        <td>{m.minimumStockLevel}</td>
                        <td>
                          {shortage > 0 ? (
                            <span className="badge badge-danger">−{shortage} short</span>
                          ) : (
                            <StatusBadge value="LOW STOCK" />
                          )}
                        </td>
                        <td>
                          <span>{m.supplierName || "Not specified"}</span>
                          {m.supplierContact ? <small>{m.supplierContact}</small> : null}
                        </td>
                        <td className="suggestion-cell">{getSuggestion(m)}</td>
                        <td className="actions-col">
                          <div className="row-actions">
                            <button type="button" title="View medicine" onClick={() => onView(m)}>
                              <Eye size={15} />
                            </button>
                            <button
                              type="button"
                              className="btn btn-primary btn-xs"
                              onClick={() => onQuickStockIn(m)}
                            >
                              <ArrowDownToLine size={13} /> Stock In
                            </button>
                          </div>
                        </td>
                      </tr>
                    );
                  })}
                </tbody>
              </table>
            </div>
            <Pagination
              totalItems={lowItems.length}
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
            icon={AlertTriangle}
            title="No low-stock alerts"
            text="Every medicine in your inventory is currently above its minimum stock threshold."
          />
        )}
      </section>
    </div>
  );
}
