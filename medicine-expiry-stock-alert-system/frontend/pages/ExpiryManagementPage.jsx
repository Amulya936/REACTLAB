import React, { useEffect, useMemo, useState } from "react";
import {
  AlertOctagon,
  ArrowUpFromLine,
  CalendarClock,
  CheckCircle2,
  Clock3,
  Download,
  Eye,
  Pencil,
  Search,
  ShieldAlert,
  Trash2
} from "lucide-react";
import {
  EmptyState,
  ErrorState,
  LoadingSkeleton,
  Pagination,
  StatusBadge
} from "../components/UI.jsx";
import {
  downloadCsv,
  formatDate,
  formatMoney,
  getDaysLabel,
  getExpiryBucket
} from "../utils/formatters.js";

const BUCKETS = [
  { key: "expired", label: "Expired", sub: "Past expiry date", tone: "red", Icon: AlertOctagon },
  { key: "within30", label: "Within 30 Days", sub: "0–30 days remaining", tone: "amber", Icon: Clock3 },
  { key: "within60", label: "Within 60 Days", sub: "31–60 days remaining", tone: "blue", Icon: CalendarClock },
  { key: "within90", label: "Within 90 Days", sub: "61–90 days remaining", tone: "cyan", Icon: ShieldAlert },
  { key: "safe", label: "Safe Stock", sub: "More than 90 days", tone: "green", Icon: CheckCircle2 }
];

export function ExpiryManagementPage({
  mode = "overview",
  medicines,
  loading,
  error,
  onRetry,
  defaultRowsPerPage = 10,
  onView,
  onEdit,
  onDelete,
  onStockAction
}) {
  const defaultBucket = mode === "expired" ? "expired" : mode === "soon" ? "within30" : "all";
  const [bucket, setBucket] = useState(defaultBucket);
  const [term, setTerm] = useState("");
  const [page, setPage] = useState(1);
  const [pageSize, setPageSize] = useState(defaultRowsPerPage);

  useEffect(() => {
    setBucket(mode === "expired" ? "expired" : mode === "soon" ? "within30" : "all");
    setPage(1);
  }, [mode]);

  const counts = useMemo(() => {
    const map = { expired: 0, within30: 0, within60: 0, within90: 0, safe: 0 };
    medicines.forEach(m => {
      map[getExpiryBucket(m.daysRemaining)] += 1;
    });
    return map;
  }, [medicines]);

  const filtered = useMemo(() => {
    const q = term.trim().toLowerCase();
    return medicines
      .filter(m => {
        const b = getExpiryBucket(m.daysRemaining);
        if (mode === "expired" && b !== "expired") return false;
        if (mode === "soon" && bucket === "within30" && b !== "within30") return false;
        if (mode === "soon" && bucket === "within60" && b !== "within30" && b !== "within60") return false;
        if (mode === "soon" && bucket === "within90" && !["within30", "within60", "within90"].includes(b)) return false;
        if (mode === "overview" && bucket !== "all" && b !== bucket) return false;

        if (q) {
          const hay = [m.medicineName, m.medicineId, m.batchNumber, m.supplierName].join(" ").toLowerCase();
          if (!hay.includes(q)) return false;
        }
        return true;
      })
      .sort((a, b) => new Date(a.expiryDate) - new Date(b.expiryDate));
  }, [medicines, mode, bucket, term]);

  const expiredExposure = useMemo(
    () =>
      medicines
        .filter(m => m.status === "EXPIRED")
        .reduce((s, m) => s + Number(m.quantity || 0) * Number(m.purchasePrice || 0), 0),
    [medicines]
  );

  const totalPages = Math.max(1, Math.ceil(filtered.length / pageSize));
  const safePage = Math.min(page, totalPages);
  const paged = filtered.slice((safePage - 1) * pageSize, safePage * pageSize);

  const meta =
    mode === "expired"
      ? {
          title: "Expired Medicines",
          subtitle: "Batches past their expiry date requiring quarantine, stock write-off, or disposal."
        }
      : mode === "soon"
        ? {
            title: "Expiring Soon",
            subtitle: "Medicines approaching expiry within 30, 60, or 90 days calculated dynamically from expiry dates."
          }
        : {
            title: "Expiry Overview",
            subtitle: "Organised view across expired, 30-day, 60-day, 90-day, and safe stock buckets."
          };

  const handleExport = () => {
    downloadCsv(
      filtered,
      [
        { label: "Medicine Name", key: "medicineName" },
        { label: "Batch Number", key: "batchNumber" },
        { label: "Quantity", key: "quantity" },
        { label: "Expiry Date", value: r => formatDate(r.expiryDate) },
        { label: "Days Remaining", key: "daysRemaining" },
        { label: "Expiry Status", key: "status" }
      ],
      `medstock-${mode}-expiry.csv`
    );
  };

  return (
    <div className="page-stack">
      <div className="page-header">
        <div>
          <span className="eyebrow">EXPIRY MANAGEMENT</span>
          <h1>{meta.title}</h1>
          <p className="muted">{meta.subtitle}</p>
        </div>
        <div className="page-actions">
          {mode === "expired" && (
            <div className="exposure-pill">
              Expired Value at Cost: <strong>{formatMoney(expiredExposure)}</strong>
            </div>
          )}
          <button type="button" className="btn btn-outline" onClick={handleExport} disabled={!filtered.length}>
            <Download size={15} /> Export CSV
          </button>
        </div>
      </div>

      {mode === "overview" && (
        <div className="expiry-buckets-grid">
          {BUCKETS.map(({ key, label, sub, tone, Icon }) => {
            const active = bucket === key;
            return (
              <button
                key={key}
                type="button"
                className={`bucket-card tone-${tone} ${active ? "selected" : ""}`}
                onClick={() => {
                  setBucket(active ? "all" : key);
                  setPage(1);
                }}
              >
                <div className="bucket-top">
                  <span className={`kpi-icon tone-${tone}`}>
                    <Icon size={17} />
                  </span>
                  <strong className="bucket-count">{counts[key]}</strong>
                </div>
                <div className="bucket-title">{label}</div>
                <div className="bucket-sub">{sub}</div>
              </button>
            );
          })}
        </div>
      )}

      {mode === "soon" && (
        <div className="segmented-tabs">
          <button
            type="button"
            className={bucket === "within30" ? "active" : ""}
            onClick={() => {
              setBucket("within30");
              setPage(1);
            }}
          >
            Within 30 Days ({counts.within30})
          </button>
          <button
            type="button"
            className={bucket === "within60" ? "active" : ""}
            onClick={() => {
              setBucket("within60");
              setPage(1);
            }}
          >
            Within 60 Days ({counts.within30 + counts.within60})
          </button>
          <button
            type="button"
            className={bucket === "within90" ? "active" : ""}
            onClick={() => {
              setBucket("within90");
              setPage(1);
            }}
          >
            Within 90 Days ({counts.within30 + counts.within60 + counts.within90})
          </button>
        </div>
      )}

      <section className="panel table-panel">
        <div className="panel-head table-panel-head">
          <div>
            <h3>
              Expiry Schedule <span className="count-pill">{filtered.length}</span>
            </h3>
            <p>Sorted by earliest expiry date first</p>
          </div>
          {mode === "overview" && bucket !== "all" && (
            <button type="button" className="btn btn-ghost btn-sm" onClick={() => setBucket("all")}>
              Show All Buckets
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
              placeholder="Search medicine name, SKU, batch number, or supplier…"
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
                    <th>Batch Number</th>
                    <th>Quantity</th>
                    <th>Expiry Date</th>
                    <th>Days Remaining</th>
                    <th>Expiry Status</th>
                    <th className="actions-col">Actions</th>
                  </tr>
                </thead>
                <tbody>
                  {paged.map(m => {
                    const b = getExpiryBucket(m.daysRemaining);
                    const badgeVal =
                      b === "within60"
                        ? "WITHIN 60 DAYS"
                        : b === "within90"
                          ? "WITHIN 90 DAYS"
                          : m.status;
                    return (
                      <tr key={m._id}>
                        <td>
                          <strong>{m.medicineName}</strong>
                          <small>
                            {m.medicineId} · {m.category}
                          </small>
                        </td>
                        <td>
                          <span className="mono-chip">{m.batchNumber || "—"}</span>
                        </td>
                        <td>
                          <strong>{m.quantity}</strong>{" "}
                          <small className="inline-unit">{m.unitOfMeasurement || "Units"}</small>
                        </td>
                        <td>{formatDate(m.expiryDate)}</td>
                        <td>
                          <span
                            className={
                              b === "expired"
                                ? "text-danger"
                                : b === "within30"
                                  ? "text-amber"
                                  : b === "within60"
                                    ? "text-info"
                                    : ""
                            }
                          >
                            {getDaysLabel(m)}
                          </span>
                        </td>
                        <td>
                          <StatusBadge value={badgeVal} />
                        </td>
                        <td className="actions-col">
                          <div className="row-actions">
                            <button type="button" title="View details" onClick={() => onView(m)}>
                              <Eye size={15} />
                            </button>
                            <button
                              type="button"
                              title="Stock Out / Dispose"
                              className="action-out"
                              onClick={() => onStockAction(m, "REDUCE")}
                            >
                              <ArrowUpFromLine size={15} />
                            </button>
                            <button type="button" title="Edit" onClick={() => onEdit(m)}>
                              <Pencil size={15} />
                            </button>
                            {mode === "expired" && (
                              <button
                                type="button"
                                title="Delete record"
                                className="action-danger"
                                onClick={() => onDelete(m)}
                              >
                                <Trash2 size={15} />
                              </button>
                            )}
                          </div>
                        </td>
                      </tr>
                    );
                  })}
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
            icon={CalendarClock}
            title="No medicines in this expiry window"
            text="No inventory records match this expiry category."
          />
        )}
      </section>
    </div>
  );
}
