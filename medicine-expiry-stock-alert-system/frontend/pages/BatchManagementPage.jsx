import React, { useMemo, useState } from "react";
import {
  AlertOctagon,
  ArrowDownToLine,
  ArrowUpFromLine,
  Boxes,
  Clock3,
  Eye,
  Layers,
  Pencil,
  RotateCcw,
  Search
} from "lucide-react";
import {
  EmptyState,
  ErrorState,
  LoadingSkeleton,
  Pagination,
  StatCard,
  StatusBadge
} from "../components/UI.jsx";
import { formatDate, getDaysLabel, getExpiryBucket } from "../utils/formatters.js";

export function BatchManagementPage({
  medicines,
  loading,
  error,
  onRetry,
  defaultRowsPerPage = 10,
  onView,
  onEdit,
  onStockAction
}) {
  const [term, setTerm] = useState("");
  const [bucketFilter, setBucketFilter] = useState("all");
  const [sortBy, setSortBy] = useState("expiryDate");
  const [page, setPage] = useState(1);
  const [pageSize, setPageSize] = useState(defaultRowsPerPage);

  const stats = useMemo(() => {
    return {
      total: medicines.length,
      expired: medicines.filter(m => m.status === "EXPIRED").length,
      expiring30: medicines.filter(m => m.daysRemaining >= 0 && m.daysRemaining <= 30).length,
      totalUnits: medicines.reduce((sum, m) => sum + Number(m.quantity || 0), 0)
    };
  }, [medicines]);

  const filtered = useMemo(() => {
    const q = term.trim().toLowerCase();
    return medicines
      .filter(m => {
        if (q) {
          const hay = [m.batchNumber, m.medicineName, m.medicineId, m.manufacturer]
            .join(" ")
            .toLowerCase();
          if (!hay.includes(q)) return false;
        }
        if (bucketFilter !== "all") {
          const b = getExpiryBucket(m.daysRemaining);
          if (bucketFilter !== b) return false;
        }
        return true;
      })
      .sort((a, b) => {
        if (sortBy === "expiryDate") return new Date(a.expiryDate) - new Date(b.expiryDate);
        if (sortBy === "quantity") return Number(b.quantity) - Number(a.quantity);
        if (sortBy === "medicineName") return a.medicineName.localeCompare(b.medicineName);
        return new Date(b.createdAt) - new Date(a.createdAt);
      });
  }, [medicines, term, bucketFilter, sortBy]);

  const totalPages = Math.max(1, Math.ceil(filtered.length / pageSize));
  const safePage = Math.min(page, totalPages);
  const paged = filtered.slice((safePage - 1) * pageSize, safePage * pageSize);

  return (
    <div className="page-stack">
      <div className="page-header">
        <div>
          <span className="eyebrow">INVENTORY MANAGEMENT</span>
          <h1>Batch Management</h1>
          <p className="muted">
            Monitor batch numbers, manufacturing dates, and expiry timelines from stored medicine records.
          </p>
        </div>
      </div>

      <div className="kpi-grid kpi-4">
        <StatCard label="Total Batches" value={stats.total} sub="Tracked medicine batches" icon={Layers} tone="teal" />
        <StatCard label="Expired Batches" value={stats.expired} sub="Past expiry date" icon={AlertOctagon} tone="red" />
        <StatCard label="Expiring ≤ 30 Days" value={stats.expiring30} sub="Immediate attention" icon={Clock3} tone="amber" />
        <StatCard
          label="Total Batch Units"
          value={stats.totalUnits.toLocaleString("en-IN")}
          sub="Across all batches"
          icon={Boxes}
          tone="blue"
        />
      </div>

      <section className="panel table-panel">
        <div className="panel-head table-panel-head">
          <div>
            <h3>
              Batch Register <span className="count-pill">{filtered.length}</span>
            </h3>
            <p>Each medicine record stores its batch number, dates, and active stock quantity</p>
          </div>
          {(term || bucketFilter !== "all") && (
            <button
              type="button"
              className="btn btn-ghost btn-sm"
              onClick={() => {
                setTerm("");
                setBucketFilter("all");
                setPage(1);
              }}
            >
              <RotateCcw size={14} /> Clear Filters
            </button>
          )}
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
              placeholder="Search batch number, medicine name, SKU, or manufacturer…"
            />
          </div>

          <select
            value={bucketFilter}
            onChange={e => {
              setBucketFilter(e.target.value);
              setPage(1);
            }}
          >
            <option value="all">All Expiry Windows</option>
            <option value="expired">Expired</option>
            <option value="within30">Expiring within 30 days</option>
            <option value="within60">Expiring in 31–60 days</option>
            <option value="within90">Expiring in 61–90 days</option>
            <option value="safe">Safe (&gt; 90 days)</option>
          </select>

          <select value={sortBy} onChange={e => setSortBy(e.target.value)}>
            <option value="expiryDate">Sort: Earliest Expiry</option>
            <option value="quantity">Sort: Highest Quantity</option>
            <option value="medicineName">Sort: Medicine Name</option>
            <option value="createdAt">Sort: Recently Added</option>
          </select>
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
                    <th>Batch Number</th>
                    <th>Medicine Name</th>
                    <th>Quantity</th>
                    <th>Manufacturing Date</th>
                    <th>Expiry Date</th>
                    <th>Expiry Status</th>
                    <th className="actions-col">Actions</th>
                  </tr>
                </thead>
                <tbody>
                  {paged.map(m => (
                    <tr key={m._id}>
                      <td>
                        <span className="mono-chip">{m.batchNumber || "Unassigned"}</span>
                      </td>
                      <td>
                        <strong>{m.medicineName}</strong>
                        <small>
                          {m.medicineId}
                          {m.manufacturer ? ` · ${m.manufacturer}` : ""}
                        </small>
                      </td>
                      <td>
                        <strong>{m.quantity}</strong>
                        <small>{m.unitOfMeasurement || "Units"}</small>
                      </td>
                      <td>{formatDate(m.manufacturingDate)}</td>
                      <td>
                        <span>{formatDate(m.expiryDate)}</span>
                        <small className={m.status === "EXPIRED" ? "text-danger" : m.status === "EXPIRING SOON" ? "text-amber" : ""}>
                          {getDaysLabel(m)}
                        </small>
                      </td>
                      <td>
                        <StatusBadge value={m.status} />
                      </td>
                      <td className="actions-col">
                        <div className="row-actions">
                          <button type="button" title="View batch" onClick={() => onView(m)}>
                            <Eye size={15} />
                          </button>
                          <button type="button" title="Stock In" className="action-in" onClick={() => onStockAction(m, "ADD")}>
                            <ArrowDownToLine size={15} />
                          </button>
                          <button type="button" title="Stock Out" className="action-out" onClick={() => onStockAction(m, "REDUCE")}>
                            <ArrowUpFromLine size={15} />
                          </button>
                          <button type="button" title="Edit batch" onClick={() => onEdit(m)}>
                            <Pencil size={15} />
                          </button>
                        </div>
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
            <Pagination
              totalItems={filtered.length}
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
            icon={Layers}
            title="No matching batches"
            text="No medicine batch records match the selected filters."
          />
        )}
      </section>
    </div>
  );
}
