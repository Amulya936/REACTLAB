import React, { useEffect, useMemo, useState } from "react";
import {
  ArrowDownToLine,
  ArrowUpDown,
  ArrowUpFromLine,
  Download,
  Eye,
  Pencil,
  PlusCircle,
  Printer,
  RotateCcw,
  Search,
  Trash2
} from "lucide-react";
import {
  EmptyState,
  ErrorState,
  LoadingSkeleton,
  MedicineAvatar,
  Pagination,
  StatusBadge
} from "../components/UI.jsx";
import { CATEGORIES, downloadCsv, formatDate, getDaysLabel } from "../utils/formatters.js";

export function MedicinesPage({
  title = "All Medicines",
  subtitle = "Search, filter, sort, and manage your complete pharmacy medicine inventory.",
  medicines,
  loading,
  error,
  onRetry,
  query,
  setQuery,
  category,
  setCategory,
  expiry,
  setExpiry,
  stock,
  setStock,
  sort,
  setSort,
  order,
  setOrder,
  defaultRowsPerPage = 10,
  selectedCategoryOverride,
  categoryHeaderContent,
  onResetFilters,
  onAdd,
  onView,
  onEdit,
  onDelete,
  onStockAction
}) {
  const [page, setPage] = useState(1);
  const [pageSize, setPageSize] = useState(defaultRowsPerPage);

  useEffect(() => {
    setPageSize(defaultRowsPerPage || 10);
  }, [defaultRowsPerPage]);

  const filteredRows = useMemo(() => {
    if (!selectedCategoryOverride || selectedCategoryOverride === "all") return medicines;
    return medicines.filter(m => m.category === selectedCategoryOverride);
  }, [medicines, selectedCategoryOverride]);

  useEffect(() => {
    setPage(1);
  }, [query, category, expiry, stock, sort, order, selectedCategoryOverride, filteredRows.length]);

  const totalPages = Math.max(1, Math.ceil(filteredRows.length / pageSize));
  const currentPage = Math.min(page, totalPages);
  const pagedRows = useMemo(() => {
    const start = (currentPage - 1) * pageSize;
    return filteredRows.slice(start, start + pageSize);
  }, [filteredRows, currentPage, pageSize]);

  const toggleSort = field => {
    if (sort === field) setOrder(order === "asc" ? "desc" : "asc");
    else {
      setSort(field);
      setOrder("asc");
    }
  };

  const handleExport = () => {
    downloadCsv(
      filteredRows,
      [
        { label: "Medicine Name", key: "medicineName" },
        { label: "Medicine ID", key: "medicineId" },
        { label: "Batch Number", key: "batchNumber" },
        { label: "Category", key: "category" },
        { label: "Supplier", key: "supplierName" },
        { label: "Available Quantity", key: "quantity" },
        { label: "Unit", key: "unitOfMeasurement" },
        { label: "Minimum Stock Level", key: "minimumStockLevel" },
        { label: "Manufacturing Date", value: r => formatDate(r.manufacturingDate) },
        { label: "Expiry Date", value: r => formatDate(r.expiryDate) },
        { label: "Expiry Status", key: "status" },
        { label: "Stock Status", key: "stockStatus" }
      ],
      "medstock-medicines.csv"
    );
  };

  const hasFilters =
    query.trim() !== "" || category !== "all" || expiry !== "all" || stock !== "all";

  return (
    <div className="page-stack">
      <div className="page-header">
        <div>
          <span className="eyebrow">INVENTORY MANAGEMENT</span>
          <h1>{title}</h1>
          <p className="muted">{subtitle}</p>
        </div>
        <div className="page-actions">
          <button type="button" className="btn btn-outline" onClick={handleExport} disabled={!filteredRows.length}>
            <Download size={15} /> Export CSV
          </button>
          <button type="button" className="btn btn-outline" onClick={() => window.print()}>
            <Printer size={15} /> Print
          </button>
          <button type="button" className="btn btn-primary" onClick={onAdd}>
            <PlusCircle size={16} /> Add Medicine
          </button>
        </div>
      </div>

      {categoryHeaderContent}

      <section className="panel table-panel">
        <div className="panel-head table-panel-head">
          <div>
            <h3>
              Medicine Inventory <span className="count-pill">{filteredRows.length}</span>
            </h3>
            <p>Real-time inventory synced with MongoDB</p>
          </div>
          {hasFilters && (
            <button type="button" className="btn btn-ghost btn-sm" onClick={onResetFilters}>
              <RotateCcw size={14} /> Clear Filters
            </button>
          )}
        </div>

        <div className="filter-toolbar">
          <div className="search-input-box">
            <Search size={16} />
            <input
              type="search"
              value={query}
              onChange={e => setQuery(e.target.value)}
              placeholder="Search name, ID, batch, manufacturer, supplier…"
              aria-label="Search medicines"
            />
          </div>

          <select value={category} onChange={e => setCategory(e.target.value)} aria-label="Filter by category">
            <option value="all">All Categories</option>
            {CATEGORIES.map(c => (
              <option key={c} value={c}>
                {c}
              </option>
            ))}
          </select>

          <select value={expiry} onChange={e => setExpiry(e.target.value)} aria-label="Filter by expiry status">
            <option value="all">All Expiry Statuses</option>
            <option value="SAFE">Safe</option>
            <option value="EXPIRING SOON">Expiring Soon (&le;30d)</option>
            <option value="EXPIRED">Expired</option>
          </select>

          <select value={stock} onChange={e => setStock(e.target.value)} aria-label="Filter by stock status">
            <option value="all">All Stock Statuses</option>
            <option value="IN STOCK">In Stock</option>
            <option value="LOW STOCK">Low Stock</option>
          </select>

          <div className="sort-group">
            <select value={sort} onChange={e => setSort(e.target.value)} aria-label="Sort by">
              <option value="createdAt">Recently Added</option>
              <option value="medicineName">Medicine Name</option>
              <option value="expiryDate">Expiry Date</option>
              <option value="quantity">Available Quantity</option>
              <option value="minimumStockLevel">Min Stock Level</option>
              <option value="manufacturingDate">Manufacturing Date</option>
              <option value="supplierName">Supplier</option>
            </select>
            <button
              type="button"
              className="btn btn-outline btn-sm sort-dir-btn"
              onClick={() => setOrder(order === "asc" ? "desc" : "asc")}
              title="Toggle sort direction"
            >
              <ArrowUpDown size={14} />
              {order === "asc" ? "Asc" : "Desc"}
            </button>
          </div>
        </div>

        {loading ? (
          <LoadingSkeleton />
        ) : error ? (
          <ErrorState message={error} onRetry={onRetry} />
        ) : pagedRows.length ? (
          <>
            <div className="table-wrap">
              <table className="data-table">
                <thead>
                  <tr>
                    <th className="sortable-th" onClick={() => toggleSort("medicineName")}>
                      Medicine
                    </th>
                    <th className="sortable-th" onClick={() => toggleSort("batchNumber")}>
                      Batch No.
                    </th>
                    <th className="sortable-th" onClick={() => toggleSort("category")}>
                      Category
                    </th>
                    <th className="sortable-th" onClick={() => toggleSort("supplierName")}>
                      Supplier
                    </th>
                    <th className="sortable-th" onClick={() => toggleSort("quantity")}>
                      Available Qty
                    </th>
                    <th className="sortable-th" onClick={() => toggleSort("minimumStockLevel")}>
                      Min Level
                    </th>
                    <th className="sortable-th" onClick={() => toggleSort("manufacturingDate")}>
                      Mfg. Date
                    </th>
                    <th className="sortable-th" onClick={() => toggleSort("expiryDate")}>
                      Expiry Date
                    </th>
                    <th>Status</th>
                    <th className="actions-col">Actions</th>
                  </tr>
                </thead>
                <tbody>
                  {pagedRows.map(m => (
                    <tr key={m._id}>
                      <td>
                        <div className="cell-med">
                          <MedicineAvatar category={m.category} size={17} />
                          <div>
                            <strong>{m.medicineName}</strong>
                            <small>
                              {m.medicineId}
                              {m.manufacturer ? ` · ${m.manufacturer}` : ""}
                            </small>
                          </div>
                        </div>
                      </td>
                      <td>
                        <span className="mono-chip">{m.batchNumber || "—"}</span>
                      </td>
                      <td>{m.category}</td>
                      <td>
                        <div>
                          <span>{m.supplierName || "—"}</span>
                          {m.supplierContact ? <small>{m.supplierContact}</small> : null}
                        </div>
                      </td>
                      <td>
                        <strong className={m.stockStatus === "LOW STOCK" ? "text-danger" : ""}>
                          {m.quantity}
                        </strong>
                        <small>{m.unitOfMeasurement || "Units"}</small>
                      </td>
                      <td>{m.minimumStockLevel}</td>
                      <td>{formatDate(m.manufacturingDate)}</td>
                      <td>
                        <div>
                          <span>{formatDate(m.expiryDate)}</span>
                          <small className={m.status === "EXPIRED" ? "text-danger" : m.status === "EXPIRING SOON" ? "text-amber" : ""}>
                            {getDaysLabel(m)}
                          </small>
                        </div>
                      </td>
                      <td>
                        <div className="badge-stack">
                          <StatusBadge value={m.status} />
                          {m.stockStatus === "LOW STOCK" && <StatusBadge value="LOW STOCK" />}
                        </div>
                      </td>
                      <td className="actions-col">
                        <div className="row-actions">
                          <button type="button" title="View details" onClick={() => onView(m)}>
                            <Eye size={15} />
                          </button>
                          <button
                            type="button"
                            title="Stock In"
                            className="action-in"
                            onClick={() => onStockAction(m, "ADD")}
                          >
                            <ArrowDownToLine size={15} />
                          </button>
                          <button
                            type="button"
                            title="Stock Out"
                            className="action-out"
                            onClick={() => onStockAction(m, "REDUCE")}
                          >
                            <ArrowUpFromLine size={15} />
                          </button>
                          <button type="button" title="Edit medicine" onClick={() => onEdit(m)}>
                            <Pencil size={15} />
                          </button>
                          <button
                            type="button"
                            title="Delete medicine"
                            className="action-danger"
                            onClick={() => onDelete(m)}
                          >
                            <Trash2 size={15} />
                          </button>
                        </div>
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>

            <Pagination
              totalItems={filteredRows.length}
              page={currentPage}
              pageSize={pageSize}
              onPageChange={setPage}
              onPageSizeChange={size => {
                setPageSize(size);
                setPage(1);
              }}
            />
          </>
        ) : (
          <EmptyState
            title="No matching medicines"
            text={
              hasFilters
                ? "Try clearing or adjusting your search and filter criteria."
                : "Your inventory is currently empty. Add your first medicine record."
            }
            action={
              hasFilters ? (
                <button type="button" className="btn btn-outline btn-sm" onClick={onResetFilters}>
                  Clear Filters
                </button>
              ) : (
                <button type="button" className="btn btn-primary btn-sm" onClick={onAdd}>
                  Add Medicine
                </button>
              )
            }
          />
        )}
      </section>
    </div>
  );
}
