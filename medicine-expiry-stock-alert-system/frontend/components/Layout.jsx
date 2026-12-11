import React, { useEffect, useMemo, useRef, useState } from "react";
import {
  AlertOctagon,
  AlertTriangle,
  ArrowDownToLine,
  ArrowUpFromLine,
  BarChart3,
  Bell,
  Building2,
  CalendarClock,
  ChevronDown,
  ChevronRight,
  Clock3,
  FileBarChart2,
  History,
  Layers,
  LayoutDashboard,
  LogOut,
  Menu,
  PanelLeftClose,
  PanelLeftOpen,
  Pill,
  Plus,
  PlusCircle,
  RefreshCw,
  Search,
  Settings,
  Tags,
  UserRound,
  X
} from "lucide-react";

export const SIDEBAR_SECTIONS = [
  {
    title: "OVERVIEW",
    items: [{ id: "Dashboard", label: "Dashboard", icon: LayoutDashboard }]
  },
  {
    title: "INVENTORY MANAGEMENT",
    items: [
      { id: "All Medicines", label: "All Medicines", icon: Pill },
      { id: "Add Medicine", label: "Add Medicine", icon: PlusCircle },
      { id: "Batch Management", label: "Batch Management", icon: Layers },
      { id: "Categories", label: "Categories", icon: Tags },
      { id: "Supplier Directory", label: "Supplier Directory", icon: Building2 }
    ]
  },
  {
    title: "STOCK MANAGEMENT",
    items: [
      { id: "Stock In", label: "Stock In", icon: ArrowDownToLine },
      { id: "Stock Out", label: "Stock Out", icon: ArrowUpFromLine },
      { id: "Stock Movement History", label: "Stock Movement History", icon: History },
      { id: "Low Stock Alerts", label: "Low Stock Alerts", icon: AlertTriangle, badgeKey: "lowStock" }
    ]
  },
  {
    title: "EXPIRY MANAGEMENT",
    items: [
      { id: "Expiry Overview", label: "Expiry Overview", icon: CalendarClock },
      { id: "Expiring Soon", label: "Expiring Soon", icon: Clock3, badgeKey: "nearingExpiry" },
      { id: "Expired Medicines", label: "Expired Medicines", icon: AlertOctagon, badgeKey: "expired" }
    ]
  },
  {
    title: "ANALYTICS",
    items: [
      { id: "Inventory Analytics", label: "Inventory Analytics", icon: BarChart3 },
      { id: "Reports", label: "Reports", icon: FileBarChart2 }
    ]
  },
  {
    title: "ADMINISTRATION",
    items: [
      { id: "Admin Profile", label: "Admin Profile", icon: UserRound },
      { id: "Settings", label: "Settings", icon: Settings },
      { id: "Logout", label: "Logout", icon: LogOut, isAction: true }
    ]
  }
];

export function Layout({
  page,
  pageTitle,
  pharmacyName,
  admin,
  alerts,
  medicines,
  collapsed,
  setCollapsed,
  mobileOpen,
  setMobileOpen,
  globalSearch,
  setGlobalSearch,
  onNavigate,
  onQuickAction,
  onSelectMedicine,
  onRefresh,
  onLogout,
  children
}) {
  const [notifOpen, setNotifOpen] = useState(false);
  const [quickOpen, setQuickOpen] = useState(false);
  const [profileOpen, setProfileOpen] = useState(false);
  const [searchFocused, setSearchFocused] = useState(false);

  const notifRef = useRef(null);
  const quickRef = useRef(null);
  const profileRef = useRef(null);
  const searchRef = useRef(null);

  useEffect(() => {
    const handleOutside = e => {
      if (notifRef.current && !notifRef.current.contains(e.target)) setNotifOpen(false);
      if (quickRef.current && !quickRef.current.contains(e.target)) setQuickOpen(false);
      if (profileRef.current && !profileRef.current.contains(e.target)) setProfileOpen(false);
      if (searchRef.current && !searchRef.current.contains(e.target)) setSearchFocused(false);
    };
    document.addEventListener("mousedown", handleOutside);
    return () => document.removeEventListener("mousedown", handleOutside);
  }, []);

  const totalAlerts =
    (alerts?.expired?.length || 0) +
    (alerts?.nearingExpiry?.length || 0) +
    (alerts?.lowStock?.length || 0);

  const badgeCounts = {
    lowStock: alerts?.lowStock?.length || 0,
    nearingExpiry: alerts?.nearingExpiry?.length || 0,
    expired: alerts?.expired?.length || 0
  };

  const searchHits = useMemo(() => {
    const term = globalSearch.trim().toLowerCase();
    if (!term) return [];
    return (medicines || [])
      .filter(m =>
        [m.medicineName, m.medicineId, m.batchNumber, m.supplierName, m.category]
          .join(" ")
          .toLowerCase()
          .includes(term)
      )
      .slice(0, 6);
  }, [globalSearch, medicines]);

  const handleSearchSubmit = e => {
    e.preventDefault();
    setSearchFocused(false);
    onNavigate("All Medicines");
  };

  const initials = (admin?.name || "A")
    .split(" ")
    .filter(Boolean)
    .slice(0, 2)
    .map(p => p[0].toUpperCase())
    .join("");

  return (
    <div className={`app-shell ${collapsed ? "is-collapsed" : ""}`}>
      <aside className={`sidebar ${mobileOpen ? "open" : ""}`} aria-label="Primary navigation">
        <div className="sidebar-brand">
          <div className="brand-mark">
            <Pill size={20} />
          </div>
          {!collapsed && (
            <div className="brand-text">
              <strong>MedStock</strong>
              <span>{pharmacyName || "Pharmacy Inventory"}</span>
            </div>
          )}
          <button
            type="button"
            className="sidebar-collapse-btn desktop-only"
            onClick={() => setCollapsed(!collapsed)}
            title={collapsed ? "Expand sidebar" : "Collapse sidebar"}
            aria-label={collapsed ? "Expand sidebar" : "Collapse sidebar"}
          >
            {collapsed ? <PanelLeftOpen size={16} /> : <PanelLeftClose size={16} />}
          </button>
          <button
            type="button"
            className="sidebar-close-btn mobile-only"
            onClick={() => setMobileOpen(false)}
            aria-label="Close navigation menu"
          >
            <X size={18} />
          </button>
        </div>

        <div className="sidebar-scroll">
          {SIDEBAR_SECTIONS.map(section => (
            <div className="nav-section" key={section.title}>
              {!collapsed ? <div className="nav-section-title">{section.title}</div> : <div className="nav-divider" />}
              <nav className="nav-list">
                {section.items.map(item => {
                  const Icon = item.icon;
                  const count = item.badgeKey ? badgeCounts[item.badgeKey] : 0;
                  const active = page === item.id;
                  return (
                    <button
                      key={item.id}
                      type="button"
                      title={collapsed ? item.label : undefined}
                      className={`nav-item ${active ? "active" : ""} ${item.isAction ? "nav-logout" : ""}`}
                      onClick={() => {
                        setMobileOpen(false);
                        if (item.id === "Logout") onLogout();
                        else onNavigate(item.id);
                      }}
                    >
                      <Icon size={18} className="nav-icon" />
                      {!collapsed && <span className="nav-label">{item.label}</span>}
                      {!collapsed && count > 0 ? (
                        <span className={`nav-badge tone-${item.badgeKey}`}>{count}</span>
                      ) : null}
                      {collapsed && count > 0 ? <span className="nav-dot" /> : null}
                    </button>
                  );
                })}
              </nav>
            </div>
          ))}
        </div>
      </aside>

      {mobileOpen && (
        <div className="mobile-scrim" onClick={() => setMobileOpen(false)} aria-hidden="true" />
      )}

      <div className="main-wrapper">
        <header className="topbar">
          <div className="topbar-left">
            <button
              type="button"
              className="icon-btn mobile-only"
              onClick={() => setMobileOpen(true)}
              aria-label="Open menu"
            >
              <Menu size={19} />
            </button>
            <div className="topbar-brand-mobile mobile-only">
              <Pill size={17} />
              <span>MedStock</span>
            </div>
            <div className="page-heading-wrap desktop-tablet-only">
              <span className="breadcrumb">
                MedStock <ChevronRight size={12} /> <strong>{pageTitle || page}</strong>
              </span>
            </div>
          </div>

          <div className="global-search-wrap" ref={searchRef}>
            <form onSubmit={handleSearchSubmit} className="global-search">
              <Search size={16} className="search-ico" />
              <input
                type="search"
                value={globalSearch}
                onFocus={() => setSearchFocused(true)}
                onChange={e => {
                  setGlobalSearch(e.target.value);
                  setSearchFocused(true);
                }}
                placeholder="Search medicines, SKU, batch, supplier…"
                aria-label="Global inventory search"
              />
              {globalSearch && (
                <button
                  type="button"
                  className="search-clear"
                  onClick={() => setGlobalSearch("")}
                  aria-label="Clear search"
                >
                  <X size={14} />
                </button>
              )}
            </form>

            {searchFocused && globalSearch.trim() && (
              <div className="search-popover">
                <div className="popover-head">
                  <span>Quick Matches</span>
                  <button
                    type="button"
                    className="link-btn"
                    onClick={() => {
                      setSearchFocused(false);
                      onNavigate("All Medicines");
                    }}
                  >
                    View all results
                  </button>
                </div>
                {searchHits.length ? (
                  searchHits.map(m => (
                    <button
                      type="button"
                      key={m._id}
                      className="search-hit"
                      onClick={() => {
                        setSearchFocused(false);
                        onSelectMedicine(m);
                      }}
                    >
                      <div>
                        <strong>{m.medicineName}</strong>
                        <small>
                          {m.medicineId} · Batch {m.batchNumber || "—"} · {m.category}
                        </small>
                      </div>
                      <span className="hit-qty">
                        {m.quantity} {m.unitOfMeasurement || "Units"}
                      </span>
                    </button>
                  ))
                ) : (
                  <p className="popover-empty">No medicines match “{globalSearch}”.</p>
                )}
              </div>
            )}
          </div>

          <div className="topbar-right">
            <div className="dropdown-wrap" ref={quickRef}>
              <button
                type="button"
                className="btn btn-primary btn-sm quick-action-btn"
                onClick={() => setQuickOpen(v => !v)}
              >
                <Plus size={15} />
                <span className="hide-xs">Quick Action</span>
                <ChevronDown size={14} className="hide-xs" />
              </button>
              {quickOpen && (
                <div className="dropdown-menu">
                  <button
                    type="button"
                    onClick={() => {
                      setQuickOpen(false);
                      onQuickAction("Add Medicine");
                    }}
                  >
                    <PlusCircle size={15} /> Add New Medicine
                  </button>
                  <button
                    type="button"
                    onClick={() => {
                      setQuickOpen(false);
                      onQuickAction("Stock In");
                    }}
                  >
                    <ArrowDownToLine size={15} /> Record Stock In
                  </button>
                  <button
                    type="button"
                    onClick={() => {
                      setQuickOpen(false);
                      onQuickAction("Stock Out");
                    }}
                  >
                    <ArrowUpFromLine size={15} /> Record Stock Out
                  </button>
                </div>
              )}
            </div>

            <button
              type="button"
              className="icon-btn hide-xs"
              onClick={onRefresh}
              title="Refresh live data"
              aria-label="Refresh live data"
            >
              <RefreshCw size={17} />
            </button>

            <div className="dropdown-wrap" ref={notifRef}>
              <button
                type="button"
                className="icon-btn notif-btn"
                onClick={() => setNotifOpen(v => !v)}
                aria-label="Notifications"
              >
                <Bell size={17} />
                {totalAlerts > 0 && <span className="notif-count">{totalAlerts > 99 ? "99+" : totalAlerts}</span>}
              </button>
              {notifOpen && (
                <div className="dropdown-menu notif-menu">
                  <div className="dropdown-title">
                    <span>Inventory Alerts</span>
                    <span className="pill-count">{totalAlerts} active</span>
                  </div>
                  <button
                    type="button"
                    onClick={() => {
                      setNotifOpen(false);
                      onNavigate("Expired Medicines");
                    }}
                  >
                    <span className="dot red" />
                    <span>Expired medicines</span>
                    <strong>{alerts?.expired?.length || 0}</strong>
                  </button>
                  <button
                    type="button"
                    onClick={() => {
                      setNotifOpen(false);
                      onNavigate("Expiring Soon");
                    }}
                  >
                    <span className="dot amber" />
                    <span>Expiring within 30 days</span>
                    <strong>{alerts?.nearingExpiry?.length || 0}</strong>
                  </button>
                  <button
                    type="button"
                    onClick={() => {
                      setNotifOpen(false);
                      onNavigate("Low Stock Alerts");
                    }}
                  >
                    <span className="dot teal" />
                    <span>Low stock alerts</span>
                    <strong>{alerts?.lowStock?.length || 0}</strong>
                  </button>
                </div>
              )}
            </div>

            <div className="dropdown-wrap" ref={profileRef}>
              <button
                type="button"
                className="profile-trigger"
                onClick={() => setProfileOpen(v => !v)}
                aria-expanded={profileOpen}
              >
                <span className="avatar">{initials}</span>
                <span className="profile-meta hide-sm">
                  <strong>{admin?.name || "Administrator"}</strong>
                  <small>{admin?.role || "Inventory Administrator"}</small>
                </span>
                <ChevronDown size={14} className="hide-sm muted-ico" />
              </button>
              {profileOpen && (
                <div className="dropdown-menu">
                  <div className="dropdown-user-head">
                    <strong>{admin?.name || "Administrator"}</strong>
                    <small>{admin?.email || ""}</small>
                  </div>
                  <button
                    type="button"
                    onClick={() => {
                      setProfileOpen(false);
                      onNavigate("Admin Profile");
                    }}
                  >
                    <UserRound size={15} /> Profile
                  </button>
                  <button
                    type="button"
                    onClick={() => {
                      setProfileOpen(false);
                      onNavigate("Settings");
                    }}
                  >
                    <Settings size={15} /> Settings
                  </button>
                  <div className="menu-sep" />
                  <button
                    type="button"
                    className="danger-item"
                    onClick={() => {
                      setProfileOpen(false);
                      onLogout();
                    }}
                  >
                    <LogOut size={15} /> Logout
                  </button>
                </div>
              )}
            </div>
          </div>
        </header>

        <main className="main-content">{children}</main>

        <footer className="app-footer">
          <span>MedStock Pharmacy Inventory Platform</span>
          <span>•</span>
          <span>Live MongoDB Stock &amp; Expiry Monitoring</span>
        </footer>
      </div>
    </div>
  );
}
