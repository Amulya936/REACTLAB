import React, { useMemo, useState } from "react";
import {
  AlertOctagon,
  AlertTriangle,
  ArrowDownToLine,
  ArrowUpFromLine,
  Boxes,
  Download,
  IndianRupee,
  Printer,
  RotateCcw,
  TrendingUp
} from "lucide-react";
import { Bar, Doughnut, Line } from "react-chartjs-2";
import {
  EmptyState,
  ErrorState,
  LoadingSkeleton,
  Pagination,
  StatCard,
  StatusBadge
} from "../components/UI.jsx";
import {
  CATEGORIES,
  downloadCsv,
  formatDate,
  formatMoney,
  getDaysLabel,
  getExpiryBucket
} from "../utils/formatters.js";

const PALETTE = [
  "#0f766e",
  "#0369a1",
  "#14b8a6",
  "#38bdf8",
  "#6366f1",
  "#f59e0b",
  "#10b981",
  "#8b5cf6",
  "#64748b"
];

export function InventoryAnalyticsPage({
  medicines,
  dashboard,
  transactions,
  loading,
  error,
  onRetry
}) {
  const summary = useMemo(() => {
    const totalUnits = medicines.reduce((s, m) => s + Number(m.quantity || 0), 0);
    const purchaseVal = medicines.reduce(
      (s, m) => s + Number(m.quantity || 0) * Number(m.purchasePrice || 0),
      0
    );
    const sellingVal = medicines.reduce(
      (s, m) => s + Number(m.quantity || 0) * Number(m.sellingPrice || 0),
      0
    );
    const expiredVal = medicines
      .filter(m => m.status === "EXPIRED")
      .reduce((s, m) => s + Number(m.quantity || 0) * Number(m.purchasePrice || 0), 0);
    const lowStockCount = medicines.filter(m => m.stockStatus === "LOW STOCK").length;
    const totalDeficit = medicines
      .filter(m => m.stockStatus === "LOW STOCK")
      .reduce((s, m) => s + Math.max(0, Number(m.minimumStockLevel) - Number(m.quantity)), 0);

    const totalIn = transactions
      .filter(t => t.transactionType === "ADD")
      .reduce((s, t) => s + Number(t.quantityChanged || 0), 0);
    const totalOut = transactions
      .filter(t => t.transactionType === "REDUCE")
      .reduce((s, t) => s + Number(t.quantityChanged || 0), 0);

    return {
      totalUnits,
      purchaseVal,
      sellingVal,
      expiredVal,
      lowStockCount,
      totalDeficit,
      totalIn,
      totalOut
    };
  }, [medicines, transactions]);

  const categoryBreakdown = useMemo(
    () =>
      CATEGORIES.map(cat => {
        const items = medicines.filter(m => m.category === cat);
        const units = items.reduce((s, m) => s + Number(m.quantity || 0), 0);
        const value = items.reduce(
          (s, m) => s + Number(m.quantity || 0) * Number(m.purchasePrice || 0),
          0
        );
        return { cat, count: items.length, units, value };
      }).filter(c => c.count > 0),
    [medicines]
  );

  const expiryBuckets = useMemo(() => {
    const b = { expired: 0, within30: 0, within60: 0, within90: 0, safe: 0 };
    medicines.forEach(m => {
      b[getExpiryBucket(m.daysRemaining)] += 1;
    });
    return b;
  }, [medicines]);

  if (loading && !medicines.length) return <LoadingSkeleton variant="dashboard" />;
  if (error && !medicines.length) return <ErrorState message={error} onRetry={onRetry} />;

  const chartOpts = {
    responsive: true,
    maintainAspectRatio: false,
    plugins: {
      legend: {
        position: "bottom",
        labels: { usePointStyle: true, boxWidth: 8, padding: 14, font: { size: 11 } }
      }
    }
  };

  const scaleOpts = {
    ...chartOpts,
    scales: {
      y: { beginAtZero: true, ticks: { precision: 0 }, grid: { color: "#f1f5f9" } },
      x: { grid: { display: false } }
    }
  };

  const movements = dashboard?.monthlyMovements || [];
  const trends = dashboard?.stockTrends || [];

  return (
    <div className="page-stack">
      <div className="page-header">
        <div>
          <span className="eyebrow">ANALYTICS</span>
          <h1>Inventory Analytics</h1>
          <p className="muted">
            Live valuation, category breakdown, expiry exposure, and stock movement trends from your database.
          </p>
        </div>
      </div>

      <div className="kpi-grid">
        <StatCard
          label="Inventory Cost Value"
          value={formatMoney(summary.purchaseVal)}
          sub="Quantity × purchase price"
          icon={IndianRupee}
          tone="teal"
        />
        <StatCard
          label="Potential Retail Value"
          value={formatMoney(summary.sellingVal)}
          sub="Quantity × selling price"
          icon={TrendingUp}
          tone="blue"
        />
        <StatCard
          label="Expired Stock Exposure"
          value={formatMoney(summary.expiredVal)}
          sub="Cost value of expired batches"
          icon={AlertOctagon}
          tone="red"
        />
        <StatCard
          label="Total Units on Hand"
          value={summary.totalUnits.toLocaleString("en-IN")}
          sub={`Across ${medicines.length} batches`}
          icon={Boxes}
          tone="cyan"
        />
        <StatCard
          label="Recorded Stock In / Out"
          value={`${summary.totalIn.toLocaleString("en-IN")} / ${summary.totalOut.toLocaleString("en-IN")}`}
          sub="Units added vs deducted"
          icon={ArrowDownToLine}
          tone="green"
        />
        <StatCard
          label="Low Stock Deficit"
          value={summary.lowStockCount}
          sub={`${summary.totalDeficit.toLocaleString("en-IN")} units below min levels`}
          icon={AlertTriangle}
          tone="amber"
        />
      </div>

      <div className="charts-grid">
        <article className="panel chart-card">
          <div className="panel-head">
            <div>
              <h3>Category-wise Distribution</h3>
              <p>Active records per pharmaceutical category</p>
            </div>
          </div>
          <div className="chart-canvas-wrap">
            {categoryBreakdown.length ? (
              <Doughnut
                data={{
                  labels: categoryBreakdown.map(c => c.cat),
                  datasets: [
                    {
                      data: categoryBreakdown.map(c => c.count),
                      backgroundColor: PALETTE,
                      borderWidth: 2,
                      borderColor: "#ffffff"
                    }
                  ]
                }}
                options={{ ...chartOpts, cutout: "62%" }}
              />
            ) : (
              <EmptyState title="No category data" text="Add medicines to view category distribution." />
            )}
          </div>
        </article>

        <article className="panel chart-card">
          <div className="panel-head">
            <div>
              <h3>Expiry Window Analysis</h3>
              <p>Batches segmented into 0, 30, 60, 90, and &gt;90 day windows</p>
            </div>
          </div>
          <div className="chart-canvas-wrap">
            {medicines.length ? (
              <Bar
                data={{
                  labels: ["Expired", "0–30d", "31–60d", "61–90d", "Safe (>90d)"],
                  datasets: [
                    {
                      label: "Batches",
                      data: [
                        expiryBuckets.expired,
                        expiryBuckets.within30,
                        expiryBuckets.within60,
                        expiryBuckets.within90,
                        expiryBuckets.safe
                      ],
                      backgroundColor: ["#ef4444", "#f59e0b", "#0ea5e9", "#14b8a6", "#10b981"],
                      borderRadius: 6
                    }
                  ]
                }}
                options={{ ...scaleOpts, plugins: { legend: { display: false } } }}
              />
            ) : (
              <EmptyState title="No expiry data" text="Add medicines to inspect expiry exposure." />
            )}
          </div>
        </article>

        <article className="panel chart-card">
          <div className="panel-head">
            <div>
              <h3>Stock Movement Analysis</h3>
              <p>6-month Stock In vs Stock Out volume</p>
            </div>
          </div>
          <div className="chart-canvas-wrap">
            {movements.some(m => m.stockIn > 0 || m.stockOut > 0) ? (
              <Bar
                data={{
                  labels: movements.map(m => m.label),
                  datasets: [
                    { label: "Stock In", data: movements.map(m => m.stockIn), backgroundColor: "#0f766e", borderRadius: 6 },
                    { label: "Stock Out", data: movements.map(m => m.stockOut), backgroundColor: "#0369a1", borderRadius: 6 }
                  ]
                }}
                options={scaleOpts}
              />
            ) : (
              <EmptyState title="No movements yet" text="Record Stock In or Stock Out transactions to populate." />
            )}
          </div>
        </article>

        <article className="panel chart-card">
          <div className="panel-head">
            <div>
              <h3>Monthly Inventory Trends</h3>
              <p>Total units trajectory across recent months</p>
            </div>
          </div>
          <div className="chart-canvas-wrap">
            {medicines.length ? (
              <Line
                data={{
                  labels: trends.map(t => t.label),
                  datasets: [
                    {
                      label: "Total Stock Units",
                      data: trends.map(t => t.totalUnits),
                      borderColor: "#0f766e",
                      backgroundColor: "rgba(20, 184, 166, 0.14)",
                      fill: true,
                      tension: 0.35
                    }
                  ]
                }}
                options={scaleOpts}
              />
            ) : (
              <EmptyState title="No trend data" text="Add medicines to view monthly stock trends." />
            )}
          </div>
        </article>
      </div>

      <section className="panel table-panel">
        <div className="panel-head table-panel-head">
          <div>
            <h3>Category Valuation Breakdown</h3>
            <p>Stock counts and cost value grouped by category</p>
          </div>
        </div>
        {categoryBreakdown.length ? (
          <div className="table-wrap">
            <table className="data-table">
              <thead>
                <tr>
                  <th>Category</th>
                  <th>Medicine Batches</th>
                  <th>Total Units</th>
                  <th>Cost Valuation</th>
                </tr>
              </thead>
              <tbody>
                {categoryBreakdown.map(c => (
                  <tr key={c.cat}>
                    <td>
                      <strong>{c.cat}</strong>
                    </td>
                    <td>{c.count}</td>
                    <td>{c.units.toLocaleString("en-IN")}</td>
                    <td>
                      <strong>{formatMoney(c.value)}</strong>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        ) : (
          <EmptyState title="No category records" text="Add medicines to view category valuation." />
        )}
      </section>
    </div>
  );
}

export function ReportsPage({
  medicines,
  transactions,
  loading,
  error,
  onRetry,
  defaultRowsPerPage = 10
}) {
  const [reportType, setReportType] = useState("all");
  const [categoryFilter, setCategoryFilter] = useState("all");
  const [dateFrom, setDateFrom] = useState("");
  const [dateTo, setDateTo] = useState("");
  const [page, setPage] = useState(1);
  const [pageSize, setPageSize] = useState(defaultRowsPerPage);

  const medicineRows = useMemo(() => {
    return medicines.filter(m => {
      if (reportType === "expiry" && m.status !== "EXPIRED" && m.status !== "EXPIRING SOON") return false;
      if (reportType === "low" && m.stockStatus !== "LOW STOCK") return false;
      if (categoryFilter !== "all" && m.category !== categoryFilter) return false;
      if (dateFrom && new Date(m.expiryDate) < new Date(dateFrom)) return false;
      if (dateTo && new Date(m.expiryDate) > new Date(dateTo)) return false;
      return true;
    });
  }, [medicines, reportType, categoryFilter, dateFrom, dateTo]);

  const movementRows = useMemo(() => {
    return transactions.filter(t => {
      if (dateFrom && new Date(t.date) < new Date(dateFrom)) return false;
      if (dateTo) {
        const end = new Date(dateTo);
        end.setHours(23, 59, 59, 999);
        if (new Date(t.date) > end) return false;
      }
      return true;
    });
  }, [transactions, dateFrom, dateTo]);

  const activeRows = reportType === "movements" ? movementRows : medicineRows;
  const totalPages = Math.max(1, Math.ceil(activeRows.length / pageSize));
  const safePage = Math.min(page, totalPages);
  const pagedRows = activeRows.slice((safePage - 1) * pageSize, safePage * pageSize);

  const exportCurrentReport = () => {
    if (reportType === "movements") {
      downloadCsv(
        movementRows,
        [
          { label: "Date", value: r => formatDate(r.date) },
          { label: "Medicine Name", key: "medicineName" },
          { label: "Batch Number", key: "batchNumber" },
          { label: "Transaction Type", value: r => (r.transactionType === "ADD" ? "Stock In" : "Stock Out") },
          { label: "Quantity Changed", key: "quantityChanged" },
          { label: "Previous Stock", key: "previousQuantity" },
          { label: "Updated Stock", key: "updatedQuantity" },
          { label: "Reference / Reason", key: "reference" }
        ],
        "medstock-stock-movement-report.csv"
      );
      return;
    }

    downloadCsv(
      medicineRows,
      [
        { label: "Medicine Name", key: "medicineName" },
        { label: "Medicine ID", key: "medicineId" },
        { label: "Batch Number", key: "batchNumber" },
        { label: "Category", key: "category" },
        { label: "Supplier", key: "supplierName" },
        { label: "Quantity", key: "quantity" },
        { label: "Min Stock Level", key: "minimumStockLevel" },
        { label: "Purchase Price", key: "purchasePrice" },
        { label: "Selling Price", key: "sellingPrice" },
        { label: "Expiry Date", value: r => formatDate(r.expiryDate) },
        { label: "Expiry Status", key: "status" },
        { label: "Stock Status", key: "stockStatus" }
      ],
      `medstock-${reportType}-report.csv`
    );
  };

  return (
    <div className="page-stack">
      <div className="page-header">
        <div>
          <span className="eyebrow">ANALYTICS &amp; EXPORTS</span>
          <h1>Inventory Reports</h1>
          <p className="muted">
            Generate, filter, print, and export CSV reports for inventory, expiry, low-stock, and stock movements.
          </p>
        </div>
        <div className="page-actions">
          <button
            type="button"
            className="btn btn-outline"
            onClick={exportCurrentReport}
            disabled={!activeRows.length}
          >
            <Download size={15} /> Export CSV
          </button>
          <button type="button" className="btn btn-primary" onClick={() => window.print()}>
            <Printer size={15} /> Print Report
          </button>
        </div>
      </div>

      <div className="segmented-tabs">
        <button
          type="button"
          className={reportType === "all" ? "active" : ""}
          onClick={() => {
            setReportType("all");
            setPage(1);
          }}
        >
          Complete Inventory
        </button>
        <button
          type="button"
          className={reportType === "expiry" ? "active" : ""}
          onClick={() => {
            setReportType("expiry");
            setPage(1);
          }}
        >
          Expiry Report
        </button>
        <button
          type="button"
          className={reportType === "low" ? "active" : ""}
          onClick={() => {
            setReportType("low");
            setPage(1);
          }}
        >
          Low-Stock Report
        </button>
        <button
          type="button"
          className={reportType === "movements" ? "active" : ""}
          onClick={() => {
            setReportType("movements");
            setPage(1);
          }}
        >
          Stock Movement Report
        </button>
      </div>

      <section className="panel table-panel">
        <div className="panel-head table-panel-head">
          <div>
            <h3>
              Report Preview <span className="count-pill">{activeRows.length}</span>
            </h3>
            <p>
              {reportType === "movements"
                ? "Filtered by transaction date range"
                : "Filtered by category and expiry date range"}
            </p>
          </div>
          {(categoryFilter !== "all" || dateFrom || dateTo) && (
            <button
              type="button"
              className="btn btn-ghost btn-sm"
              onClick={() => {
                setCategoryFilter("all");
                setDateFrom("");
                setDateTo("");
                setPage(1);
              }}
            >
              <RotateCcw size={14} /> Clear Filters
            </button>
          )}
        </div>

        <div className="filter-toolbar">
          {reportType !== "movements" && (
            <select
              value={categoryFilter}
              onChange={e => {
                setCategoryFilter(e.target.value);
                setPage(1);
              }}
            >
              <option value="all">All Categories</option>
              {CATEGORIES.map(c => (
                <option key={c} value={c}>
                  {c}
                </option>
              ))}
            </select>
          )}

          <label className="date-filter-chip">
            <span>From:</span>
            <input
              type="date"
              value={dateFrom}
              onChange={e => {
                setDateFrom(e.target.value);
                setPage(1);
              }}
            />
          </label>

          <label className="date-filter-chip">
            <span>To:</span>
            <input
              type="date"
              value={dateTo}
              onChange={e => {
                setDateTo(e.target.value);
                setPage(1);
              }}
            />
          </label>
        </div>

        {loading ? (
          <LoadingSkeleton />
        ) : error ? (
          <ErrorState message={error} onRetry={onRetry} />
        ) : pagedRows.length ? (
          <>
            <div className="table-wrap">
              {reportType === "movements" ? (
                <table className="data-table">
                  <thead>
                    <tr>
                      <th>Date</th>
                      <th>Medicine</th>
                      <th>Batch</th>
                      <th>Type</th>
                      <th>Qty Changed</th>
                      <th>Previous</th>
                      <th>Updated</th>
                      <th>Reference</th>
                    </tr>
                  </thead>
                  <tbody>
                    {pagedRows.map(t => (
                      <tr key={t._id}>
                        <td>{formatDate(t.date)}</td>
                        <td>
                          <strong>{t.medicineName || "Medicine"}</strong>
                        </td>
                        <td>{t.batchNumber || "—"}</td>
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
                        <td>{t.updatedQuantity}</td>
                        <td>{t.reference || "—"}</td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              ) : (
                <table className="data-table">
                  <thead>
                    <tr>
                      <th>Medicine</th>
                      <th>Batch</th>
                      <th>Category</th>
                      <th>Qty / Min</th>
                      <th>Purchase Price</th>
                      <th>Selling Price</th>
                      <th>Expiry Date</th>
                      <th>Status</th>
                    </tr>
                  </thead>
                  <tbody>
                    {pagedRows.map(m => (
                      <tr key={m._id}>
                        <td>
                          <strong>{m.medicineName}</strong>
                          <small>{m.medicineId}</small>
                        </td>
                        <td>{m.batchNumber || "—"}</td>
                        <td>{m.category}</td>
                        <td>
                          <strong>{m.quantity}</strong> / {m.minimumStockLevel}
                        </td>
                        <td>{formatMoney(m.purchasePrice)}</td>
                        <td>{formatMoney(m.sellingPrice)}</td>
                        <td>
                          <span>{formatDate(m.expiryDate)}</span>
                          <small>{getDaysLabel(m)}</small>
                        </td>
                        <td>
                          <div className="badge-stack">
                            <StatusBadge value={m.status} />
                            {m.stockStatus === "LOW STOCK" && <StatusBadge value="LOW STOCK" />}
                          </div>
                        </td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              )}
            </div>
            <Pagination
              totalItems={activeRows.length}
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
            title="No matching records for this report"
            text="Adjust your report type, category, or date range filters."
          />
        )}
      </section>
    </div>
  );
}
