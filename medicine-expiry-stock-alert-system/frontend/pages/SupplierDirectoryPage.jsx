import React, { useMemo, useState } from "react";
import { Building2, MapPin, Phone, Pill, Search } from "lucide-react";
import { EmptyState, ErrorState, LoadingSkeleton, Modal, StatusBadge } from "../components/UI.jsx";

export function SupplierDirectoryPage({ medicines, loading, error, onRetry, onViewMedicine }) {
  const [term, setTerm] = useState("");
  const [selectedSupplier, setSelectedSupplier] = useState(null);

  const suppliers = useMemo(() => {
    const map = new Map();
    medicines.forEach(m => {
      const name = (m.supplierName || "").trim();
      if (!name) return;
      const key = name.toLowerCase();
      const existing = map.get(key) || {
        name,
        contact: m.supplierContact || "",
        address: m.supplierAddress || "",
        items: [],
        totalUnits: 0
      };
      existing.items.push(m);
      existing.totalUnits += Number(m.quantity || 0);
      if (!existing.contact && m.supplierContact) existing.contact = m.supplierContact;
      if (!existing.address && m.supplierAddress) existing.address = m.supplierAddress;
      map.set(key, existing);
    });
    return [...map.values()].sort((a, b) => a.name.localeCompare(b.name));
  }, [medicines]);

  const filtered = useMemo(() => {
    const q = term.trim().toLowerCase();
    if (!q) return suppliers;
    return suppliers.filter(s =>
      [s.name, s.contact, s.address, ...s.items.map(i => i.medicineName)]
        .join(" ")
        .toLowerCase()
        .includes(q)
    );
  }, [suppliers, term]);

  return (
    <div className="page-stack">
      <div className="page-header">
        <div>
          <span className="eyebrow">INVENTORY MANAGEMENT</span>
          <h1>Supplier Directory</h1>
          <p className="muted">
            Vendor contacts and supplied medicine batches aggregated directly from your medicine records.
          </p>
        </div>
        <div className="exposure-pill">
          Active Suppliers: <strong>{suppliers.length}</strong>
        </div>
      </div>

      <section className="panel table-panel">
        <div className="filter-toolbar">
          <div className="search-input-box">
            <Search size={16} />
            <input
              type="search"
              value={term}
              onChange={e => setTerm(e.target.value)}
              placeholder="Search supplier name, contact, address, or medicine supplied…"
            />
          </div>
        </div>

        {loading ? (
          <LoadingSkeleton />
        ) : error ? (
          <ErrorState message={error} onRetry={onRetry} />
        ) : filtered.length ? (
          <div className="supplier-cards-grid">
            {filtered.map(s => {
              const uniqueNames = [...new Set(s.items.map(i => i.medicineName))];
              return (
                <article className="supplier-card" key={s.name}>
                  <div className="supplier-head">
                    <div className="supplier-icon">
                      <Building2 size={20} />
                    </div>
                    <div>
                      <h3>{s.name}</h3>
                      <div className="supplier-contact-line">
                        <Phone size={12} />
                        <span>{s.contact || "No contact recorded"}</span>
                      </div>
                      {s.address ? (
                        <div className="supplier-contact-line">
                          <MapPin size={12} />
                          <span>{s.address}</span>
                        </div>
                      ) : null}
                    </div>
                  </div>

                  <div className="supplier-metrics">
                    <div>
                      <strong>{uniqueNames.length}</strong>
                      <span>Medicines</span>
                    </div>
                    <div>
                      <strong>{s.items.length}</strong>
                      <span>Batches</span>
                    </div>
                    <div>
                      <strong>{s.totalUnits.toLocaleString("en-IN")}</strong>
                      <span>Total Units</span>
                    </div>
                  </div>

                  <div className="supplier-tags">
                    {uniqueNames.slice(0, 4).map(name => (
                      <span className="med-tag" key={name}>
                        <Pill size={11} /> {name}
                      </span>
                    ))}
                    {uniqueNames.length > 4 && (
                      <span className="med-tag muted-tag">+{uniqueNames.length - 4} more</span>
                    )}
                  </div>

                  <button
                    type="button"
                    className="btn btn-outline btn-sm"
                    onClick={() => setSelectedSupplier(s)}
                  >
                    View Supplied Batches ({s.items.length})
                  </button>
                </article>
              );
            })}
          </div>
        ) : (
          <EmptyState
            icon={Building2}
            title="No suppliers recorded"
            text="Add supplier names and contacts on your medicine records to populate this directory."
          />
        )}
      </section>

      {selectedSupplier && (
        <Modal
          title={selectedSupplier.name}
          subtitle={`${selectedSupplier.contact || "No contact"} ${selectedSupplier.address ? `· ${selectedSupplier.address}` : ""}`}
          close={() => setSelectedSupplier(null)}
          size="lg"
        >
          <div className="table-wrap">
            <table className="data-table compact">
              <thead>
                <tr>
                  <th>Medicine</th>
                  <th>Batch</th>
                  <th>Quantity</th>
                  <th>Status</th>
                </tr>
              </thead>
              <tbody>
                {selectedSupplier.items.map(item => (
                  <tr
                    key={item._id}
                    className="row-interactive"
                    onClick={() => {
                      setSelectedSupplier(null);
                      onViewMedicine(item);
                    }}
                  >
                    <td>
                      <strong>{item.medicineName}</strong>
                      <small>{item.medicineId}</small>
                    </td>
                    <td>{item.batchNumber || "—"}</td>
                    <td>
                      {item.quantity} {item.unitOfMeasurement || "Units"}
                    </td>
                    <td>
                      <StatusBadge value={item.status} />
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </Modal>
      )}
    </div>
  );
}
