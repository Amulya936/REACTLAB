import React, { useEffect } from "react";
import {
  AlertTriangle,
  CheckCircle2,
  ChevronLeft,
  ChevronRight,
  Droplets,
  FlaskConical,
  Info,
  Package,
  Pill,
  RefreshCw,
  ShieldAlert,
  Sparkles,
  Stethoscope,
  Syringe,
  X
} from "lucide-react";

const STATUS_META = {
  SAFE: { label: "Safe", cls: "badge-success" },
  "IN STOCK": { label: "In Stock", cls: "badge-success" },
  "EXPIRING SOON": { label: "Expiring Soon", cls: "badge-warning" },
  "LOW STOCK": { label: "Low Stock", cls: "badge-amber" },
  EXPIRED: { label: "Expired", cls: "badge-danger" },
  ADD: { label: "Stock In", cls: "badge-success" },
  REDUCE: { label: "Stock Out", cls: "badge-danger" },
  "WITHIN 60 DAYS": { label: "Within 60d", cls: "badge-info" },
  "WITHIN 90 DAYS": { label: "Within 90d", cls: "badge-neutral" }
};

export function StatusBadge({ value }) {
  const key = String(value || "").toUpperCase();
  const meta = STATUS_META[key] || { label: value || "Unknown", cls: "badge-neutral" };
  return <span className={`badge ${meta.cls}`}>{meta.label}</span>;
}

export function MedicineAvatar({ category, size = 18 }) {
  const map = {
    Tablets: { Icon: Pill, tone: "teal" },
    Capsules: { Icon: Pill, tone: "blue" },
    Syrups: { Icon: FlaskConical, tone: "cyan" },
    Injections: { Icon: Syringe, tone: "purple" },
    "Ointments and Creams": { Icon: Sparkles, tone: "amber" },
    Drops: { Icon: Droplets, tone: "blue" },
    Powders: { Icon: Package, tone: "slate" },
    "Medical Devices and Supplies": { Icon: Stethoscope, tone: "teal" }
  };
  const { Icon, tone } = map[category] || { Icon: Pill, tone: "teal" };
  return (
    <span className={`med-avatar tone-${tone}`} aria-hidden="true">
      <Icon size={size} />
    </span>
  );
}

export function StatCard({ label, value, sub, icon: Icon, tone = "teal", trend, onClick }) {
  const Tag = onClick ? "button" : "div";
  return (
    <Tag
      type={onClick ? "button" : undefined}
      className={`kpi-card ${onClick ? "kpi-clickable" : ""}`}
      onClick={onClick}
    >
      <div className="kpi-top">
        <span className="kpi-label">{label}</span>
        <span className={`kpi-icon tone-${tone}`}>
          <Icon size={18} />
        </span>
      </div>
      <div className="kpi-value">{value ?? "—"}</div>
      <div className="kpi-foot">
        <span className="kpi-sub">{sub}</span>
        {trend ? <span className={`kpi-pill tone-${tone}`}>{trend}</span> : null}
      </div>
    </Tag>
  );
}

export function Field({ label, required = false, error, hint, children, className = "" }) {
  return (
    <label className={`form-field ${error ? "has-error" : ""} ${className}`}>
      <span className="field-label">
        {label}
        {required && <em className="req-star" title="Required">*</em>}
      </span>
      {children}
      {error ? (
        <span className="field-error">{error}</span>
      ) : hint ? (
        <span className="field-hint">{hint}</span>
      ) : null}
    </label>
  );
}

export function EmptyState({ icon: Icon = Package, title = "No records found", text, action }) {
  return (
    <div className="empty-state">
      <div className="empty-icon">
        <Icon size={26} />
      </div>
      <h4>{title}</h4>
      <p>{text}</p>
      {action ? <div className="empty-action">{action}</div> : null}
    </div>
  );
}

export function ErrorState({ message, onRetry }) {
  return (
    <div className="error-state">
      <div className="error-icon">
        <ShieldAlert size={24} />
      </div>
      <div>
        <h4>Unable to load data</h4>
        <p>{message || "An unexpected server or network error occurred."}</p>
      </div>
      {onRetry ? (
        <button type="button" className="btn btn-outline btn-sm" onClick={onRetry}>
          <RefreshCw size={14} /> Retry
        </button>
      ) : null}
    </div>
  );
}

export function LoadingSkeleton({ variant = "table" }) {
  if (variant === "dashboard") {
    return (
      <div className="skeleton-stack">
        <div className="kpi-grid">
          {Array.from({ length: 6 }).map((_, i) => (
            <div className="skeleton-card" key={i}>
              <div className="sk-line sk-w40" />
              <div className="sk-line sk-h28 sk-w30" />
              <div className="sk-line sk-w60" />
            </div>
          ))}
        </div>
        <div className="charts-grid">
          {Array.from({ length: 4 }).map((_, i) => (
            <div className="skeleton-panel" key={i}>
              <div className="sk-line sk-w40" />
              <div className="sk-box" />
            </div>
          ))}
        </div>
      </div>
    );
  }
  return (
    <div className="skeleton-panel">
      {Array.from({ length: 6 }).map((_, i) => (
        <div className="sk-row" key={i}>
          <div className="sk-line sk-w30" />
          <div className="sk-line sk-w20" />
          <div className="sk-line sk-w15" />
          <div className="sk-line sk-w20" />
        </div>
      ))}
    </div>
  );
}

export function Modal({ title, subtitle, close, children, size = "md" }) {
  useEffect(() => {
    const onKey = e => {
      if (e.key === "Escape") close();
    };
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  }, [close]);

  return (
    <div
      className="modal-backdrop"
      role="dialog"
      aria-modal="true"
      onMouseDown={e => {
        if (e.target === e.currentTarget) close();
      }}
    >
      <div className={`modal-card modal-${size}`}>
        <div className="modal-header">
          <div>
            <h3>{title}</h3>
            {subtitle ? <p className="modal-sub">{subtitle}</p> : null}
          </div>
          <button type="button" className="icon-btn" onClick={close} aria-label="Close modal">
            <X size={18} />
          </button>
        </div>
        <div className="modal-body">{children}</div>
      </div>
    </div>
  );
}

export function ConfirmModal({
  title,
  message,
  confirmLabel = "Confirm",
  tone = "danger",
  busy = false,
  onConfirm,
  onCancel
}) {
  return (
    <Modal title={title} close={onCancel} size="sm">
      <div className="confirm-body">
        <div className={`confirm-icon tone-${tone}`}>
          <AlertTriangle size={22} />
        </div>
        <p>{message}</p>
      </div>
      <div className="modal-footer">
        <button type="button" className="btn btn-outline" onClick={onCancel} disabled={busy}>
          Cancel
        </button>
        <button
          type="button"
          className={`btn ${tone === "danger" ? "btn-danger" : "btn-primary"}`}
          onClick={onConfirm}
          disabled={busy}
        >
          {busy ? "Processing…" : confirmLabel}
        </button>
      </div>
    </Modal>
  );
}

export function Pagination({
  totalItems,
  page,
  pageSize,
  onPageChange,
  onPageSizeChange,
  pageSizeOptions = [10, 20, 50]
}) {
  const totalPages = Math.max(1, Math.ceil(totalItems / pageSize));
  const safePage = Math.min(page, totalPages);
  const start = totalItems === 0 ? 0 : (safePage - 1) * pageSize + 1;
  const end = Math.min(totalItems, safePage * pageSize);

  if (totalItems === 0) return null;

  const pages = [];
  const startPage = Math.max(1, safePage - 2);
  const endPage = Math.min(totalPages, startPage + 4);
  for (let p = startPage; p <= endPage; p++) pages.push(p);

  return (
    <div className="pagination-bar">
      <div className="pagination-info">
        Showing <strong>{start}–{end}</strong> of <strong>{totalItems}</strong> records
        {onPageSizeChange ? (
          <label className="page-size-select">
            <span>Rows:</span>
            <select
              value={pageSize}
              onChange={e => onPageSizeChange(Number(e.target.value))}
            >
              {pageSizeOptions.map(opt => (
                <option key={opt} value={opt}>
                  {opt}
                </option>
              ))}
            </select>
          </label>
        ) : null}
      </div>
      <div className="pagination-controls">
        <button
          type="button"
          className="page-btn"
          disabled={safePage <= 1}
          onClick={() => onPageChange(safePage - 1)}
          aria-label="Previous page"
        >
          <ChevronLeft size={15} />
        </button>
        {pages.map(p => (
          <button
            key={p}
            type="button"
            className={`page-btn ${p === safePage ? "active" : ""}`}
            onClick={() => onPageChange(p)}
          >
            {p}
          </button>
        ))}
        <button
          type="button"
          className="page-btn"
          disabled={safePage >= totalPages}
          onClick={() => onPageChange(safePage + 1)}
          aria-label="Next page"
        >
          <ChevronRight size={15} />
        </button>
      </div>
    </div>
  );
}

export function ToastBanner({ notice, onClose }) {
  if (!notice?.message) return null;
  const Icon =
    notice.type === "error"
      ? AlertTriangle
      : notice.type === "info"
        ? Info
        : CheckCircle2;
  return (
    <div className={`toast-banner toast-${notice.type || "success"}`} role="status">
      <Icon size={17} />
      <span>{notice.message}</span>
      <button type="button" onClick={onClose} aria-label="Dismiss notification">
        <X size={15} />
      </button>
    </div>
  );
}
