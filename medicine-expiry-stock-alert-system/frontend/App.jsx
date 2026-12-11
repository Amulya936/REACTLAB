import React, { useCallback, useEffect, useState } from "react";
import { Pencil, Trash2 } from "lucide-react";
import api from "./api.js";
import { Layout } from "./components/Layout.jsx";
import {
  ConfirmModal,
  Field,
  MedicineAvatar,
  Modal,
  StatusBadge,
  ToastBanner
} from "./components/UI.jsx";
import { AuthPage } from "./pages/AuthPage.jsx";
import { DashboardPage } from "./pages/DashboardPage.jsx";
import { MedicinesPage } from "./pages/MedicinesPage.jsx";
import { MedicineFormPage } from "./pages/MedicineFormPage.jsx";
import { BatchManagementPage } from "./pages/BatchManagementPage.jsx";
import { ExpiryManagementPage } from "./pages/ExpiryManagementPage.jsx";
import { LowStockPage } from "./pages/LowStockPage.jsx";
import { StockOperationsPage } from "./pages/StockOperationsPage.jsx";
import { SupplierDirectoryPage } from "./pages/SupplierDirectoryPage.jsx";
import { CategoriesPage } from "./pages/CategoriesPage.jsx";
import { InventoryAnalyticsPage, ReportsPage } from "./pages/AnalyticsReportsPage.jsx";
import { AdminProfilePage, SettingsPage } from "./pages/ProfileSettingsPage.jsx";
import {
  BLANK_MEDICINE,
  errorText,
  formatDate,
  formatDateInput,
  formatMoney,
  getDaysLabel,
  getTodayInput
} from "./utils/formatters.js";

const DEFAULT_SETTINGS = {
  pharmacyName: "MedStock Pharmacy",
  defaultMinStockLevel: 10,
  expiryWarningDays: 30,
  rowsPerPage: 10,
  lowStockAlertsEnabled: true,
  expiryAlertsEnabled: true
};

function App() {
  const [token, setToken] = useState(() => localStorage.getItem("medstock_token") || "");
  const [admin, setAdmin] = useState(null);
  const [settings, setSettings] = useState(DEFAULT_SETTINGS);

  const [page, setPage] = useState("Dashboard");
  const [collapsed, setCollapsed] = useState(false);
  const [mobileOpen, setMobileOpen] = useState(false);

  const [notice, setNotice] = useState({ message: "", type: "success" });
  const [busy, setBusy] = useState(false);

  const [authMode, setAuthMode] = useState("login");
  const [authForm, setAuthForm] = useState({
    name: "",
    email: "",
    password: "",
    contactNumber: ""
  });

  const [dashboard, setDashboard] = useState(null);
  const [dashLoading, setDashLoading] = useState(false);
  const [dashError, setDashError] = useState("");

  const [alerts, setAlerts] = useState({ expired: [], nearingExpiry: [], lowStock: [] });

  const [medicines, setMedicines] = useState([]);
  const [medLoading, setMedLoading] = useState(false);
  const [medError, setMedError] = useState("");

  const [transactions, setTransactions] = useState([]);
  const [txLoading, setTxLoading] = useState(false);
  const [txError, setTxError] = useState("");

  // Inventory filters
  const [query, setQuery] = useState("");
  const [category, setCategory] = useState("all");
  const [expiry, setExpiry] = useState("all");
  const [stock, setStock] = useState("all");
  const [sort, setSort] = useState("createdAt");
  const [order, setOrder] = useState("desc");

  // Forms & modals
  const [editing, setEditing] = useState(null);
  const [form, setForm] = useState(BLANK_MEDICINE);
  const [detail, setDetail] = useState(null);
  const [confirmDelete, setConfirmDelete] = useState(null);
  const [deleting, setDeleting] = useState(false);

  // Quick stock modal (row-level Stock In / Stock Out)
  const [stockModal, setStockModal] = useState(null);
  const [modalStockForm, setModalStockForm] = useState({
    transactionType: "ADD",
    quantity: "",
    date: getTodayInput(),
    reference: ""
  });
  const [modalTxHistory, setModalTxHistory] = useState([]);
  const [stockPreselectId, setStockPreselectId] = useState("");

  const [profile, setProfile] = useState({
    name: "",
    contactNumber: "",
    role: "Inventory Administrator"
  });
  const [passwordForm, setPasswordForm] = useState({
    currentPassword: "",
    newPassword: ""
  });

  const notify = useCallback((message, type = "success") => {
    setNotice({ message, type });
  }, []);

  useEffect(() => {
    if (!notice.message) return;
    const timer = setTimeout(() => setNotice({ message: "", type: "success" }), 4000);
    return () => clearTimeout(timer);
  }, [notice]);

  const logout = useCallback(() => {
    localStorage.removeItem("medstock_token");
    setToken("");
    setAdmin(null);
    setDashboard(null);
    setMedicines([]);
    setTransactions([]);
    setPage("Dashboard");
  }, []);

  const loadAdminAndSettings = useCallback(async () => {
    try {
      const { data } = await api.get("/auth/me");
      setAdmin(data);
      setProfile({
        name: data.name || "",
        contactNumber: data.contactNumber || "",
        role: data.role || "Inventory Administrator"
      });
      if (data.settings) setSettings({ ...DEFAULT_SETTINGS, ...data.settings });
    } catch {
      logout();
    }
  }, [logout]);

  const loadCore = useCallback(async () => {
    setDashLoading(true);
    setDashError("");
    try {
      const [d, a] = await Promise.all([api.get("/dashboard"), api.get("/alerts")]);
      setDashboard(d.data);
      setAlerts(a.data);
    } catch (e) {
      if (e.response?.status === 401) logout();
      else setDashError(errorText(e));
    } finally {
      setDashLoading(false);
    }
  }, [logout]);

  const loadMedicines = useCallback(
    async (useFilterParams = false) => {
      setMedLoading(true);
      setMedError("");
      try {
        const params = useFilterParams
          ? { search: query, category, expiry, stock, sort, order }
          : { sort: "createdAt", order: "desc" };
        const { data } = await api.get("/medicines", { params });
        setMedicines(data);
      } catch (e) {
        if (e.response?.status === 401) logout();
        else setMedError(errorText(e));
      } finally {
        setMedLoading(false);
      }
    },
    [query, category, expiry, stock, sort, order, logout]
  );

  const loadTransactions = useCallback(async () => {
    setTxLoading(true);
    setTxError("");
    try {
      const { data } = await api.get("/transactions", { params: { limit: 300 } });
      setTransactions(data);
    } catch (e) {
      if (e.response?.status === 401) logout();
      else setTxError(errorText(e));
    } finally {
      setTxLoading(false);
    }
  }, [logout]);

  useEffect(() => {
    if (!token) return;
    loadAdminAndSettings();
    loadCore();
    loadMedicines(false);
    loadTransactions();
  }, [token]);

  useEffect(() => {
    if (!token) return;
    if (page === "All Medicines" || page === "Categories") {
      loadMedicines(true);
    } else if (
      [
        "Batch Management",
        "Expiry Overview",
        "Expiring Soon",
        "Expired Medicines",
        "Low Stock Alerts",
        "Supplier Directory",
        "Inventory Analytics",
        "Reports",
        "Stock In",
        "Stock Out"
      ].includes(page)
    ) {
      loadMedicines(false);
    }
  }, [token, page, query, category, expiry, stock, sort, order]);

  useEffect(() => {
    if (token && ["Stock In", "Stock Out", "Stock Movement History", "Inventory Analytics", "Reports"].includes(page)) {
      loadTransactions();
    }
  }, [token, page]);

  const refreshAll = async () => {
    await Promise.all([
      loadCore(),
      loadMedicines(page === "All Medicines" || page === "Categories"),
      loadTransactions()
    ]);
    notify("Live inventory data refreshed.", "info");
  };

  const handleAuthSubmit = async e => {
    e.preventDefault();
    setBusy(true);
    try {
      const endpoint = authMode === "login" ? "/auth/login" : "/auth/register";
      const { data } = await api.post(endpoint, authForm);
      localStorage.setItem("medstock_token", data.token);
      setToken(data.token);
      setAdmin(data.admin);
      if (data.admin?.settings) setSettings({ ...DEFAULT_SETTINGS, ...data.admin.settings });
      notify(authMode === "login" ? "Welcome back to MedStock!" : "Administrator account created.");
    } catch (e) {
      notify(errorText(e), "error");
    } finally {
      setBusy(false);
    }
  };

  const navigateTo = target => {
    if (target === "Add Medicine") {
      setEditing(null);
      setForm({
        ...BLANK_MEDICINE,
        minimumStockLevel: String(settings.defaultMinStockLevel ?? 10)
      });
    }
    setPage(target);
  };

  const openEditMedicine = m => {
    setEditing(m._id);
    setForm({
      ...BLANK_MEDICINE,
      ...m,
      manufacturingDate: formatDateInput(m.manufacturingDate),
      expiryDate: formatDateInput(m.expiryDate)
    });
    setPage("Add Medicine");
  };

  const saveMedicine = async () => {
    setBusy(true);
    try {
      const payload = {
        ...form,
        purchasePrice: Number(form.purchasePrice),
        sellingPrice: Number(form.sellingPrice),
        quantity: Number(form.quantity),
        minimumStockLevel: Number(form.minimumStockLevel)
      };
      if (editing) {
        await api.put(`/medicines/${editing}`, payload);
        notify("Medicine updated successfully.");
      } else {
        await api.post("/medicines", payload);
        notify("Medicine added to inventory.");
      }
      setEditing(null);
      setForm({
        ...BLANK_MEDICINE,
        minimumStockLevel: String(settings.defaultMinStockLevel ?? 10)
      });
      setPage("All Medicines");
      await Promise.all([loadCore(), loadMedicines(true)]);
    } catch (e) {
      notify(errorText(e), "error");
    } finally {
      setBusy(false);
    }
  };

  const handleConfirmDelete = async () => {
    if (!confirmDelete) return;
    setDeleting(true);
    try {
      await api.delete(`/medicines/${confirmDelete._id}`);
      notify(`${confirmDelete.medicineName} deleted.`);
      setConfirmDelete(null);
      setDetail(null);
      await Promise.all([
        loadCore(),
        loadMedicines(page === "All Medicines" || page === "Categories"),
        loadTransactions()
      ]);
    } catch (e) {
      notify(errorText(e), "error");
    } finally {
      setDeleting(false);
    }
  };

  const viewMedicine = async m => {
    try {
      const { data } = await api.get(`/medicines/${m._id}`);
      setDetail(data);
    } catch (e) {
      notify(errorText(e), "error");
    }
  };

  const openStockModal = async (m, mode = "ADD") => {
    setStockModal({ medicine: m, mode });
    setModalStockForm({
      transactionType: mode,
      quantity: "",
      date: getTodayInput(),
      reference: ""
    });
    try {
      const { data } = await api.get(`/medicines/${m._id}/transactions`);
      setModalTxHistory(data);
    } catch {
      setModalTxHistory([]);
    }
  };

  const submitStockTransaction = async (medicineId, payload) => {
    try {
      await api.post(`/medicines/${medicineId}/stock`, payload);
      notify(
        payload.transactionType === "ADD"
          ? "Stock added and transaction recorded."
          : "Stock deducted and transaction recorded."
      );
      await Promise.all([
        loadCore(),
        loadMedicines(page === "All Medicines" || page === "Categories"),
        loadTransactions()
      ]);
      return true;
    } catch (e) {
      notify(errorText(e), "error");
      return false;
    }
  };

  const handleModalStockSubmit = async e => {
    e.preventDefault();
    if (!stockModal) return;
    const ok = await submitStockTransaction(stockModal.medicine._id, {
      transactionType: modalStockForm.transactionType,
      quantity: Number(modalStockForm.quantity),
      date: modalStockForm.date,
      reference: modalStockForm.reference
    });
    if (ok) setStockModal(null);
  };

  const saveProfile = async () => {
    try {
      const { data } = await api.put("/auth/profile", profile);
      setAdmin(data);
      notify("Profile updated successfully.");
    } catch (e) {
      notify(errorText(e), "error");
    }
  };

  const changePassword = async () => {
    try {
      await api.put("/auth/password", passwordForm);
      setPasswordForm({ currentPassword: "", newPassword: "" });
      notify("Password updated successfully.");
      return true;
    } catch (e) {
      notify(errorText(e), "error");
      return false;
    }
  };

  const saveSettings = async nextSettings => {
    try {
      const { data } = await api.put("/settings", nextSettings);
      setSettings(data);
      notify("Workspace settings saved.");
    } catch (e) {
      notify(errorText(e), "error");
    }
  };

  const resetInventoryFilters = () => {
    setQuery("");
    setCategory("all");
    setExpiry("all");
    setStock("all");
    setSort("createdAt");
    setOrder("desc");
  };

  if (!token) {
    return (
      <>
        <ToastBanner notice={notice} onClose={() => setNotice({ message: "", type: "success" })} />
        <AuthPage
          authMode={authMode}
          setAuthMode={setAuthMode}
          authForm={authForm}
          setAuthForm={setAuthForm}
          onSubmit={handleAuthSubmit}
          busy={busy}
        />
      </>
    );
  }

  const effectiveAlerts = {
    expired: settings.expiryAlertsEnabled ? alerts.expired : [],
    nearingExpiry: settings.expiryAlertsEnabled ? alerts.nearingExpiry : [],
    lowStock: settings.lowStockAlertsEnabled ? alerts.lowStock : []
  };

  const pageTitle = page === "Add Medicine" && editing ? "Edit Medicine" : page;

  return (
    <>
      <ToastBanner notice={notice} onClose={() => setNotice({ message: "", type: "success" })} />

      <Layout
        page={page}
        pageTitle={pageTitle}
        pharmacyName={settings.pharmacyName}
        admin={admin}
        alerts={effectiveAlerts}
        medicines={medicines}
        collapsed={collapsed}
        setCollapsed={setCollapsed}
        mobileOpen={mobileOpen}
        setMobileOpen={setMobileOpen}
        globalSearch={query}
        setGlobalSearch={setQuery}
        onNavigate={navigateTo}
        onQuickAction={navigateTo}
        onSelectMedicine={viewMedicine}
        onRefresh={refreshAll}
        onLogout={logout}
      >
        {page === "Dashboard" && (
          <DashboardPage
            admin={admin}
            data={dashboard}
            loading={dashLoading}
            error={dashError}
            onRetry={loadCore}
            onNavigate={navigateTo}
            onViewMedicine={viewMedicine}
            onQuickAction={navigateTo}
          />
        )}

        {page === "All Medicines" && (
          <MedicinesPage
            medicines={medicines}
            loading={medLoading}
            error={medError}
            onRetry={() => loadMedicines(true)}
            query={query}
            setQuery={setQuery}
            category={category}
            setCategory={setCategory}
            expiry={expiry}
            setExpiry={setExpiry}
            stock={stock}
            setStock={setStock}
            sort={sort}
            setSort={setSort}
            order={order}
            setOrder={setOrder}
            defaultRowsPerPage={settings.rowsPerPage}
            onResetFilters={resetInventoryFilters}
            onAdd={() => navigateTo("Add Medicine")}
            onView={viewMedicine}
            onEdit={openEditMedicine}
            onDelete={m => setConfirmDelete(m)}
            onStockAction={openStockModal}
          />
        )}

        {page === "Add Medicine" && (
          <MedicineFormPage
            form={form}
            setForm={setForm}
            onSubmit={saveMedicine}
            editing={editing}
            busy={busy}
            onCancel={() => {
              setEditing(null);
              setPage("All Medicines");
            }}
          />
        )}

        {page === "Batch Management" && (
          <BatchManagementPage
            medicines={medicines}
            loading={medLoading}
            error={medError}
            onRetry={() => loadMedicines(false)}
            defaultRowsPerPage={settings.rowsPerPage}
            onView={viewMedicine}
            onEdit={openEditMedicine}
            onStockAction={openStockModal}
          />
        )}

        {page === "Categories" && (
          <CategoriesPage
            medicines={medicines}
            loading={medLoading}
            error={medError}
            onRetry={() => loadMedicines(true)}
            query={query}
            setQuery={setQuery}
            category={category}
            setCategory={setCategory}
            expiry={expiry}
            setExpiry={setExpiry}
            stock={stock}
            setStock={setStock}
            sort={sort}
            setSort={setSort}
            order={order}
            setOrder={setOrder}
            defaultRowsPerPage={settings.rowsPerPage}
            onResetFilters={resetInventoryFilters}
            onAdd={() => navigateTo("Add Medicine")}
            onView={viewMedicine}
            onEdit={openEditMedicine}
            onDelete={m => setConfirmDelete(m)}
            onStockAction={openStockModal}
          />
        )}

        {page === "Supplier Directory" && (
          <SupplierDirectoryPage
            medicines={medicines}
            loading={medLoading}
            error={medError}
            onRetry={() => loadMedicines(false)}
            onViewMedicine={viewMedicine}
          />
        )}

        {page === "Stock In" && (
          <StockOperationsPage
            mode="in"
            medicines={medicines}
            transactions={transactions}
            loadingTransactions={txLoading}
            errorTransactions={txError}
            preselectedMedicineId={stockPreselectId}
            defaultRowsPerPage={settings.rowsPerPage}
            onSubmitTransaction={submitStockTransaction}
            onRefreshTransactions={loadTransactions}
          />
        )}

        {page === "Stock Out" && (
          <StockOperationsPage
            mode="out"
            medicines={medicines}
            transactions={transactions}
            loadingTransactions={txLoading}
            errorTransactions={txError}
            preselectedMedicineId={stockPreselectId}
            defaultRowsPerPage={settings.rowsPerPage}
            onSubmitTransaction={submitStockTransaction}
            onRefreshTransactions={loadTransactions}
          />
        )}

        {page === "Stock Movement History" && (
          <StockOperationsPage
            mode="history"
            medicines={medicines}
            transactions={transactions}
            loadingTransactions={txLoading}
            errorTransactions={txError}
            defaultRowsPerPage={settings.rowsPerPage}
            onSubmitTransaction={submitStockTransaction}
            onRefreshTransactions={loadTransactions}
          />
        )}

        {page === "Low Stock Alerts" && (
          <LowStockPage
            medicines={medicines}
            loading={medLoading}
            error={medError}
            onRetry={() => loadMedicines(false)}
            defaultRowsPerPage={settings.rowsPerPage}
            onView={viewMedicine}
            onQuickStockIn={m => {
              setStockPreselectId(m._id);
              setPage("Stock In");
            }}
          />
        )}

        {["Expiry Overview", "Expiring Soon", "Expired Medicines"].includes(page) && (
          <ExpiryManagementPage
            mode={
              page === "Expired Medicines"
                ? "expired"
                : page === "Expiring Soon"
                  ? "soon"
                  : "overview"
            }
            medicines={medicines}
            loading={medLoading}
            error={medError}
            onRetry={() => loadMedicines(false)}
            defaultRowsPerPage={settings.rowsPerPage}
            onView={viewMedicine}
            onEdit={openEditMedicine}
            onDelete={m => setConfirmDelete(m)}
            onStockAction={openStockModal}
          />
        )}

        {page === "Inventory Analytics" && (
          <InventoryAnalyticsPage
            medicines={medicines}
            dashboard={dashboard}
            transactions={transactions}
            loading={medLoading || dashLoading}
            error={medError || dashError}
            onRetry={refreshAll}
          />
        )}

        {page === "Reports" && (
          <ReportsPage
            medicines={medicines}
            transactions={transactions}
            loading={medLoading || txLoading}
            error={medError || txError}
            onRetry={refreshAll}
            defaultRowsPerPage={settings.rowsPerPage}
          />
        )}

        {page === "Admin Profile" && (
          <AdminProfilePage
            admin={admin}
            profile={profile}
            setProfile={setProfile}
            onSaveProfile={saveProfile}
            passwordForm={passwordForm}
            setPasswordForm={setPasswordForm}
            onChangePassword={changePassword}
            onLogout={logout}
          />
        )}

        {page === "Settings" && (
          <SettingsPage settings={settings} onSaveSettings={saveSettings} />
        )}
      </Layout>

      {detail && (
        <Modal title="Medicine Details" subtitle={detail.medicineId} close={() => setDetail(null)} size="lg">
          <div className="detail-top">
            <MedicineAvatar category={detail.category} size={24} />
            <div>
              <h2>{detail.medicineName}</h2>
              <p className="muted">
                {detail.category}
                {detail.medicineType ? ` · ${detail.medicineType}` : ""}
              </p>
            </div>
            <div className="detail-badges">
              <StatusBadge value={detail.status} />
              <StatusBadge value={detail.stockStatus} />
            </div>
          </div>

          <div className="detail-grid">
            <div>
              <small>Batch Number</small>
              <strong>{detail.batchNumber || "—"}</strong>
            </div>
            <div>
              <small>Manufacturer</small>
              <strong>{detail.manufacturer || "—"}</strong>
            </div>
            <div>
              <small>Available Quantity</small>
              <strong>
                {detail.quantity} {detail.unitOfMeasurement || "Units"}
              </strong>
            </div>
            <div>
              <small>Minimum Stock Level</small>
              <strong>{detail.minimumStockLevel}</strong>
            </div>
            <div>
              <small>Purchase Price</small>
              <strong>{formatMoney(detail.purchasePrice)}</strong>
            </div>
            <div>
              <small>Selling Price</small>
              <strong>{formatMoney(detail.sellingPrice)}</strong>
            </div>
            <div>
              <small>Manufacturing Date</small>
              <strong>{formatDate(detail.manufacturingDate)}</strong>
            </div>
            <div>
              <small>Expiry Date</small>
              <strong>
                {formatDate(detail.expiryDate)} ({getDaysLabel(detail)})
              </strong>
            </div>
            <div>
              <small>Supplier Name</small>
              <strong>{detail.supplierName || "—"}</strong>
            </div>
            <div>
              <small>Supplier Contact</small>
              <strong>{detail.supplierContact || "—"}</strong>
            </div>
            {detail.supplierAddress ? (
              <div className="span-full">
                <small>Supplier Address</small>
                <strong>{detail.supplierAddress}</strong>
              </div>
            ) : null}
            <div className="span-full">
              <small>Storage Instructions</small>
              <strong>{detail.storageInstructions || "—"}</strong>
            </div>
            <div className="span-full">
              <small>Description</small>
              <strong>{detail.description || "—"}</strong>
            </div>
          </div>

          <div className="modal-footer">
            <button
              type="button"
              className="btn btn-outline btn-danger-outline"
              onClick={() => setConfirmDelete(detail)}
            >
              <Trash2 size={15} /> Delete
            </button>
            <button
              type="button"
              className="btn btn-primary"
              onClick={() => {
                const target = detail;
                setDetail(null);
                openEditMedicine(target);
              }}
            >
              <Pencil size={15} /> Edit Medicine
            </button>
          </div>
        </Modal>
      )}

      {stockModal && (
        <Modal
          title={modalStockForm.transactionType === "ADD" ? "Quick Stock In" : "Quick Stock Out"}
          subtitle={`${stockModal.medicine.medicineName} · Current stock: ${stockModal.medicine.quantity} ${stockModal.medicine.unitOfMeasurement || "Units"}`}
          close={() => setStockModal(null)}
          size="md"
        >
          <form onSubmit={handleModalStockSubmit} className="form-stack">
            <div className="form-grid-2">
              <Field label="Transaction Type">
                <select
                  value={modalStockForm.transactionType}
                  onChange={e =>
                    setModalStockForm({ ...modalStockForm, transactionType: e.target.value })
                  }
                >
                  <option value="ADD">Stock In (Add)</option>
                  <option value="REDUCE">Stock Out (Reduce)</option>
                </select>
              </Field>

              <Field label="Transaction Date" required>
                <input
                  type="date"
                  value={modalStockForm.date}
                  onChange={e => setModalStockForm({ ...modalStockForm, date: e.target.value })}
                  required
                />
              </Field>
            </div>

            <Field
              label="Quantity"
              required
              hint={
                modalStockForm.transactionType === "REDUCE"
                  ? `Cannot exceed current stock (${stockModal.medicine.quantity})`
                  : "Enter positive whole units to add"
              }
            >
              <input
                type="number"
                min="1"
                max={
                  modalStockForm.transactionType === "REDUCE"
                    ? stockModal.medicine.quantity
                    : undefined
                }
                step="1"
                value={modalStockForm.quantity}
                onChange={e => setModalStockForm({ ...modalStockForm, quantity: e.target.value })}
                required
              />
            </Field>

            <Field label="Reference / Reason">
              <input
                type="text"
                value={modalStockForm.reference}
                onChange={e => setModalStockForm({ ...modalStockForm, reference: e.target.value })}
                placeholder="Invoice no., supplier, or reason"
              />
            </Field>

            <div className="modal-footer">
              <button type="button" className="btn btn-outline" onClick={() => setStockModal(null)}>
                Cancel
              </button>
              <button type="submit" className="btn btn-primary">
                Save Stock Update
              </button>
            </div>
          </form>

          <div className="modal-history">
            <h4>Recent Batch Transactions</h4>
            {modalTxHistory.length ? (
              <div className="tx-feed">
                {modalTxHistory.slice(0, 5).map(t => (
                  <div className="tx-feed-item" key={t._id}>
                    <div>
                      <strong>{t.transactionType === "ADD" ? "Stock In" : "Stock Out"}</strong>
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
              <p className="muted">No previous stock transactions for this medicine.</p>
            )}
          </div>
        </Modal>
      )}

      {confirmDelete && (
        <ConfirmModal
          title="Delete Medicine Record"
          message={`Are you sure you want to permanently delete "${confirmDelete.medicineName}" (${confirmDelete.medicineId}) and its stock transaction history? This action cannot be undone.`}
          confirmLabel="Delete Medicine"
          busy={deleting}
          onConfirm={handleConfirmDelete}
          onCancel={() => setConfirmDelete(null)}
        />
      )}
    </>
  );
}

export default App;
