import React from "react";
import {
  AlertOctagon,
  AlertTriangle,
  ArrowDownToLine,
  ArrowUpFromLine,
  Boxes,
  Calendar,
  ChevronRight,
  Clock3,
  FileBarChart2,
  History,
  Pill,
  PlusCircle,
  Tags
} from "lucide-react";
import { Bar, Doughnut, Line } from "react-chartjs-2";
import {
  ArcElement,
  BarElement,
  CategoryScale,
  Chart as ChartJS,
  Filler,
  Legend,
  LineElement,
  LinearScale,
  PointElement,
  Tooltip
} from "chart.js";
import {
  EmptyState,
  ErrorState,
  LoadingSkeleton,
  MedicineAvatar,
  StatCard,
  StatusBadge
} from "../components/UI.jsx";
import { formatDate, getDaysLabel } from "../utils/formatters.js";

ChartJS.register(
  ArcElement,
  Tooltip,
  Legend,
  CategoryScale,
  LinearScale,
  BarElement,
  PointElement,
  LineElement,
  Filler
);

const CHART_PALETTE = [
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

export function DashboardPage({
  admin,
  data,
  loading,
  error,
  onRetry,
  onNavigate,
  onViewMedicine,
  onQuickAction
}) {
  if (loading && !data) return <LoadingSkeleton variant="dashboard" />;
  if (error && !data) return <ErrorState message={error} onRetry={onRetry} />;
  if (!data) return <LoadingSkeleton variant="dashboard" />;

  const c = data.counts || {};
  const totalMeds = Number(c.totalMedicines || 0);
  const pct = n => (totalMeds > 0 ? `${Math.round((n / totalMeds) * 100)}% of catalog` : "No records");

  const hour = new Date().getHours();
  const greeting = hour < 12 ? "Good morning" : hour < 17 ? "Good afternoon" : "Good evening";
  const todayStr = new Date().toLocaleDateString("en-IN", {
    weekday: "long",
    day: "numeric",
    month: "long",
    year: "numeric"
  });

  const baseDoughnutOpts = {
    responsive: true,
    maintainAspectRatio: false,
    cutout: "64%",
    plugins: {
      legend: {
        position: "bottom",
        labels: { usePointStyle: true, boxWidth: 8, padding: 14, font: { size: 11 } }
      }
    }
  };

  const categoryChartData = {
    labels: (data.categoryData || []).map(x => x.label),
    datasets: [
      {
        data: (data.categoryData || []).map(x => x.value),
        backgroundColor: CHART_PALETTE,
        borderWidth: 2,
        borderColor: "#ffffff"
      }
    ]
  };

  const expiryChartData = {
    labels: (data.expiryData || []).map(x => x.label),
    datasets: [
      {
        data: (data.expiryData || []).map(x => x.value),
        backgroundColor: ["#ef4444", "#f59e0b", "#10b981"],
        borderWidth: 2,
        borderColor: "#ffffff"
      }
    ]
  };

  const movements = data.monthlyMovements || [];
  const movementBarData = {
    labels: movements.map(m => m.label),
    datasets: [
      {
        label: "Stock In",
        data: movements.map(m => m.stockIn),
        backgroundColor: "#0f766e",
        borderRadius: 6,
        barPercentage: 0.65
      },
      {
        label: "Stock Out",
        data: movements.map(m => m.stockOut),
        backgroundColor: "#0369a1",
        borderRadius: 6,
        barPercentage: 0.65
      }
    ]
  };

  const trends = data.stockTrends || [];
  const trendLineData = {
    labels: trends.map(t => t.label),
    datasets: [
      {
        label: "Total Stock Units",
        data: trends.map(t => t.totalUnits),
        borderColor: "#0f766e",
        backgroundColor: "rgba(20, 184, 166, 0.14)",
        tension: 0.35,
        fill: true,
        pointBackgroundColor: "#0f766e",
        pointRadius: 4,
        pointHoverRadius: 6
      }
    ]
  };

  const barOpts = {
    responsive: true,
    maintainAspectRatio: false,
    plugins: {
      legend: {
        position: "bottom",
        labels: { usePointStyle: true, boxWidth: 8, padding: 14, font: { size: 11 } }
      }
    },
    scales: {
      y: { beginAtZero: true, ticks: { precision: 0 }, grid: { color: "#f1f5f9" } },
      x: { grid: { display: false } }
    }
  };

  return (
    <div className="page-stack">
      <section className="dashboard-hero">
        <div className="hero-copy">
          <div className="hero-date">
            <Calendar size={14} />
            <span>{todayStr}</span>
          </div>
          <h1>
            {greeting}, {admin?.name?.split(" ")[0] || "Administrator"}
          </h1>
          <p>
            Tracking <strong>{totalMeds}</strong> medicine batches with{" "}
            <strong>{Number(c.totalStock || 0).toLocaleString("en-IN")}</strong> active units in stock.
            {c.expired > 0 || c.nearingExpiry > 0 || c.lowStock > 0
              ? ` ${c.expired + c.nearingExpiry + c.lowStock} items currently need review.`
              : " All inventory thresholds are currently healthy."}
          </p>
        </div>

        <div className="hero-actions">
          <button
            type="button"
            className="btn btn-primary"
            onClick={() => onQuickAction("Add Medicine")}
          >
            <PlusCircle size={16} /> Add Medicine
          </button>
          <button
            type="button"
            className="btn btn-outline"
            onClick={() => onQuickAction("Stock In")}
          >
            <ArrowDownToLine size={16} /> Stock In
          </button>
          <button
            type="button"
            className="btn btn-outline"
            onClick={() => onQuickAction("Stock Out")}
          >
            <ArrowUpFromLine size={16} /> Stock Out
          </button>
          <button
            type="button"
            className="btn btn-ghost"
            onClick={() => onNavigate("Reports")}
          >
            <FileBarChart2 size={16} /> View Reports
          </button>
        </div>
      </section>

      <section className="kpi-grid">
        <StatCard
          label="Total Medicines"
          value={totalMeds}
          sub="Registered medicine batches"
          trend={totalMeds > 0 ? "Active catalog" : undefined}
          icon={Pill}
          tone="teal"
          onClick={() => onNavigate("All Medicines")}
        />
        <StatCard
          label="Total Stock Quantity"
          value={Number(c.totalStock || 0).toLocaleString("en-IN")}
          sub="Non-expired available units"
          trend={c.totalAllUnits > c.totalStock ? `${c.totalAllUnits - c.totalStock} expired units` : undefined}
          icon={Boxes}
          tone="blue"
          onClick={() => onNavigate("Batch Management")}
        />
        <StatCard
          label="Expiring Soon"
          value={c.nearingExpiry ?? 0}
          sub="Within next 30 days"
          trend={totalMeds > 0 ? pct(c.nearingExpiry || 0) : undefined}
          icon={Clock3}
          tone="amber"
          onClick={() => onNavigate("Expiring Soon")}
        />
        <StatCard
          label="Expired Medicines"
          value={c.expired ?? 0}
          sub="Past expiry date"
          trend={totalMeds > 0 ? pct(c.expired || 0) : undefined}
          icon={AlertOctagon}
          tone="red"
          onClick={() => onNavigate("Expired Medicines")}
        />
        <StatCard
          label="Low Stock Items"
          value={c.lowStock ?? 0}
          sub="At or below min level"
          trend={totalMeds > 0 ? pct(c.lowStock || 0) : undefined}
          icon={AlertTriangle}
          tone="amber"
          onClick={() => onNavigate("Low Stock Alerts")}
        />
        <StatCard
          label="Total Categories"
          value={c.categories ?? 0}
          sub="Categories with stock"
          trend={c.categories > 0 ? "9 supported" : undefined}
          icon={Tags}
          tone="cyan"
          onClick={() => onNavigate("Categories")}
        />
      </section>

      <section className="charts-grid">
        <article className="panel chart-card">
          <div className="panel-head">
            <div>
              <h3>Inventory by Category</h3>
              <p>Distribution of active medicine records</p>
            </div>
          </div>
          <div className="chart-canvas-wrap">
            {(data.categoryData || []).length ? (
              <Doughnut data={categoryChartData} options={baseDoughnutOpts} />
            ) : (
              <EmptyState title="No category data" text="Add medicines to view category distribution." />
            )}
          </div>
        </article>

        <article className="panel chart-card">
          <div className="panel-head">
            <div>
              <h3>Monthly Stock Movement</h3>
              <p>Stock In vs Stock Out over the last 6 months</p>
            </div>
          </div>
          <div className="chart-canvas-wrap">
            {movements.some(m => m.stockIn > 0 || m.stockOut > 0) ? (
              <Bar data={movementBarData} options={barOpts} />
            ) : (
              <EmptyState
                icon={History}
                title="No movement history yet"
                text="Record a Stock In or Stock Out transaction to populate monthly comparisons."
              />
            )}
          </div>
        </article>

        <article className="panel chart-card">
          <div className="panel-head">
            <div>
              <h3>Expiry Status Distribution</h3>
              <p>Real-time batch expiry health breakdown</p>
            </div>
          </div>
          <div className="chart-canvas-wrap">
            {totalMeds > 0 ? (
              <Doughnut data={expiryChartData} options={baseDoughnutOpts} />
            ) : (
              <EmptyState title="No expiry data" text="Add medicines with expiry dates to track status." />
            )}
          </div>
        </article>

        <article className="panel chart-card">
          <div className="panel-head">
            <div>
              <h3>Stock Trends</h3>
              <p>6-month inventory unit trajectory from transaction ledger</p>
            </div>
          </div>
          <div className="chart-canvas-wrap">
            {totalMeds > 0 || trends.some(t => t.totalUnits > 0) ? (
              <Line data={trendLineData} options={barOpts} />
            ) : (
              <EmptyState title="No trend data yet" text="Inventory trends appear once medicines are stocked." />
            )}
          </div>
        </article>
      </section>

      <section className="dashboard-tables-grid">
        <article className="panel">
          <div className="panel-head">
            <div>
              <h3>Recently Added Medicines</h3>
              <p>Latest entries added to the inventory</p>
            </div>
            <button type="button" className="text-link" onClick={() => onNavigate("All Medicines")}>
              View All <ChevronRight size={15} />
            </button>
          </div>
          {data.recent?.length ? (
            <div className="table-wrap">
              <table className="data-table compact">
                <thead>
                  <tr>
                    <th>Medicine</th>
                    <th>Category</th>
                    <th>Qty</th>
                    <th>Expiry</th>
                    <th>Status</th>
                  </tr>
                </thead>
                <tbody>
                  {data.recent.map(m => (
                    <tr key={m._id} className="row-interactive" onClick={() => onViewMedicine(m)}>
                      <td>
                        <div className="cell-med">
                          <MedicineAvatar category={m.category} size={15} />
                          <div>
                            <strong>{m.medicineName}</strong>
                            <small>{m.medicineId}</small>
                          </div>
                        </div>
                      </td>
                      <td>{m.category}</td>
                      <td>
                        <strong>{m.quantity}</strong>
                        <small>{m.unitOfMeasurement || "Units"}</small>
                      </td>
                      <td>{formatDate(m.expiryDate)}</td>
                      <td>
                        <StatusBadge value={m.status} />
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          ) : (
            <EmptyState
              title="No medicines yet"
              text="Add your first medicine batch to start tracking stock."
              action={
                <button type="button" className="btn btn-primary btn-sm" onClick={() => onQuickAction("Add Medicine")}>
                  Add Medicine
                </button>
              }
            />
          )}
        </article>

        <article className="panel">
          <div className="panel-head">
            <div>
              <h3>Medicines Nearing Expiry</h3>
              <p>Batches expiring within 30 days</p>
            </div>
            <button type="button" className="text-link" onClick={() => onNavigate("Expiring Soon")}>
              View All <ChevronRight size={15} />
            </button>
          </div>
          {data.nearingExpiryList?.length ? (
            <div className="table-wrap">
              <table className="data-table compact">
                <thead>
                  <tr>
                    <th>Medicine</th>
                    <th>Batch</th>
                    <th>Expiry</th>
                    <th>Remaining</th>
                    <th>Status</th>
                  </tr>
                </thead>
                <tbody>
                  {data.nearingExpiryList.map(m => (
                    <tr key={m._id} className="row-interactive" onClick={() => onViewMedicine(m)}>
                      <td>
                        <strong>{m.medicineName}</strong>
                        <small>{m.quantity} {m.unitOfMeasurement || "Units"}</small>
                      </td>
                      <td>{m.batchNumber || "—"}</td>
                      <td>{formatDate(m.expiryDate)}</td>
                      <td className="text-amber">{getDaysLabel(m)}</td>
                      <td>
                        <StatusBadge value={m.status} />
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          ) : (
            <EmptyState
              icon={Clock3}
              title="No batches expiring soon"
              text="No medicines are within the 30-day expiry window."
            />
          )}
        </article>

        <article className="panel">
          <div className="panel-head">
            <div>
              <h3>Low-Stock Medicines</h3>
              <p>Items at or below minimum stock threshold</p>
            </div>
            <button type="button" className="text-link" onClick={() => onNavigate("Low Stock Alerts")}>
              View All <ChevronRight size={15} />
            </button>
          </div>
          {data.lowStockList?.length ? (
            <div className="table-wrap">
              <table className="data-table compact">
                <thead>
                  <tr>
                    <th>Medicine</th>
                    <th>Current</th>
                    <th>Min Level</th>
                    <th>Supplier</th>
                    <th>Status</th>
                  </tr>
                </thead>
                <tbody>
                  {data.lowStockList.map(m => (
                    <tr key={m._id} className="row-interactive" onClick={() => onViewMedicine(m)}>
                      <td>
                        <strong>{m.medicineName}</strong>
                        <small>{m.medicineId}</small>
                      </td>
                      <td className="text-danger">
                        <strong>{m.quantity}</strong>
                      </td>
                      <td>{m.minimumStockLevel}</td>
                      <td>{m.supplierName || "—"}</td>
                      <td>
                        <StatusBadge value={m.stockStatus} />
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          ) : (
            <EmptyState
              icon={AlertTriangle}
              title="All stock levels healthy"
              text="No medicines are currently at or below their minimum stock level."
            />
          )}
        </article>

        <article className="panel">
          <div className="panel-head">
            <div>
              <h3>Recent Stock Transactions</h3>
              <p>Latest stock additions and reductions</p>
            </div>
            <button
              type="button"
              className="text-link"
              onClick={() => onNavigate("Stock Movement History")}
            >
              View All <ChevronRight size={15} />
            </button>
          </div>
          {data.recentTransactions?.length ? (
            <div className="table-wrap">
              <table className="data-table compact">
                <thead>
                  <tr>
                    <th>Medicine</th>
                    <th>Type</th>
                    <th>Change</th>
                    <th>Updated</th>
                    <th>Date</th>
                  </tr>
                </thead>
                <tbody>
                  {data.recentTransactions.map(t => (
                    <tr key={t._id}>
                      <td>
                        <strong>{t.medicineName || "Medicine"}</strong>
                        <small>{t.reference || (t.batchNumber ? `Batch ${t.batchNumber}` : "Stock update")}</small>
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
                      <td>
                        {t.previousQuantity} → <strong>{t.updatedQuantity}</strong>
                      </td>
                      <td>{formatDate(t.date)}</td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          ) : (
            <EmptyState
              icon={History}
              title="No transactions recorded"
              text="Stock In and Stock Out updates will appear here."
            />
          )}
        </article>
      </section>
    </div>
  );
}
