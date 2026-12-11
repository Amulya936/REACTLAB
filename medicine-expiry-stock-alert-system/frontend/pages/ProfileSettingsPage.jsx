import React, { useEffect, useState } from "react";
import { LockKeyhole, LogOut, Save, Settings, ShieldCheck, UserRound } from "lucide-react";
import { Field } from "../components/UI.jsx";
import { formatDate } from "../utils/formatters.js";

export function AdminProfilePage({
  admin,
  profile,
  setProfile,
  onSaveProfile,
  passwordForm,
  setPasswordForm,
  onChangePassword,
  onLogout
}) {
  const [pwdError, setPwdError] = useState("");
  const [confirmPwd, setConfirmPwd] = useState("");
  const [busyProfile, setBusyProfile] = useState(false);
  const [busyPwd, setBusyPwd] = useState(false);

  const submitProfile = async e => {
    e.preventDefault();
    setBusyProfile(true);
    try {
      await onSaveProfile();
    } finally {
      setBusyProfile(false);
    }
  };

  const submitPassword = async e => {
    e.preventDefault();
    if (!passwordForm.newPassword || passwordForm.newPassword.length < 6) {
      setPwdError("New password must be at least 6 characters.");
      return;
    }
    if (confirmPwd && passwordForm.newPassword !== confirmPwd) {
      setPwdError("New password and confirmation do not match.");
      return;
    }
    setPwdError("");
    setBusyPwd(true);
    try {
      const ok = await onChangePassword();
      if (ok) setConfirmPwd("");
    } finally {
      setBusyPwd(false);
    }
  };

  const initials = (admin?.name || "A")
    .split(" ")
    .filter(Boolean)
    .slice(0, 2)
    .map(p => p[0].toUpperCase())
    .join("");

  return (
    <div className="page-stack">
      <div className="page-header">
        <div>
          <span className="eyebrow">ADMINISTRATION</span>
          <h1>Admin Profile</h1>
          <p className="muted">Manage your administrator account details and security credentials.</p>
        </div>
        <button type="button" className="btn btn-outline btn-danger-outline" onClick={onLogout}>
          <LogOut size={15} /> Logout
        </button>
      </div>

      <section className="panel profile-banner">
        <div className="profile-banner-left">
          <div className="avatar xl">{initials}</div>
          <div>
            <h2>{admin?.name || "Administrator"}</h2>
            <p className="muted">{admin?.email || ""}</p>
            <div className="profile-tags">
              <span className="badge badge-info">{admin?.role || "Inventory Administrator"}</span>
              {admin?.createdAt ? (
                <span className="badge badge-neutral">Member since {formatDate(admin.createdAt)}</span>
              ) : null}
            </div>
          </div>
        </div>
        <div className="profile-security-note">
          <ShieldCheck size={16} />
          <span>Authenticated via JWT &amp; bcrypt</span>
        </div>
      </section>

      <div className="profile-grid">
        <section className="panel form-panel">
          <div className="form-section-head">
            <span className="section-badge tone-teal">
              <UserRound size={18} />
            </span>
            <div>
              <h3>Profile Information</h3>
              <p>Update your display name, role title, and contact number</p>
            </div>
          </div>

          <form onSubmit={submitProfile} className="form-stack">
            <Field label="Full Name" required>
              <input
                type="text"
                value={profile.name}
                onChange={e => setProfile({ ...profile, name: e.target.value })}
                required
              />
            </Field>

            <Field label="Email Address" hint="Email is your unique login identifier.">
              <input type="email" value={admin?.email || ""} disabled />
            </Field>

            <Field label="Role Title">
              <input
                type="text"
                value={profile.role || ""}
                onChange={e => setProfile({ ...profile, role: e.target.value })}
                placeholder="Inventory Administrator"
              />
            </Field>

            <Field label="Contact Number">
              <input
                type="tel"
                value={profile.contactNumber}
                onChange={e => setProfile({ ...profile, contactNumber: e.target.value })}
                placeholder="+91 98765 43210"
              />
            </Field>

            <button type="submit" className="btn btn-primary" disabled={busyProfile}>
              <Save size={15} /> {busyProfile ? "Saving…" : "Save Profile"}
            </button>
          </form>
        </section>

        <section className="panel form-panel">
          <div className="form-section-head">
            <span className="section-badge tone-blue">
              <LockKeyhole size={18} />
            </span>
            <div>
              <h3>Change Password</h3>
              <p>Passwords are securely hashed with bcrypt before storage</p>
            </div>
          </div>

          <form onSubmit={submitPassword} className="form-stack">
            <Field label="Current Password" required>
              <input
                type="password"
                value={passwordForm.currentPassword}
                onChange={e => setPasswordForm({ ...passwordForm, currentPassword: e.target.value })}
                required
              />
            </Field>

            <Field label="New Password" required error={pwdError}>
              <input
                type="password"
                value={passwordForm.newPassword}
                onChange={e => {
                  setPasswordForm({ ...passwordForm, newPassword: e.target.value });
                  if (pwdError) setPwdError("");
                }}
                minLength={6}
                required
              />
            </Field>

            <Field label="Confirm New Password" required>
              <input
                type="password"
                value={confirmPwd}
                onChange={e => {
                  setConfirmPwd(e.target.value);
                  if (pwdError) setPwdError("");
                }}
                minLength={6}
                required
              />
            </Field>

            <button type="submit" className="btn btn-primary" disabled={busyPwd}>
              <LockKeyhole size={15} /> {busyPwd ? "Updating…" : "Update Password"}
            </button>
          </form>
        </section>
      </div>
    </div>
  );
}

export function SettingsPage({ settings, onSaveSettings }) {
  const [form, setForm] = useState(settings);
  const [busy, setBusy] = useState(false);

  useEffect(() => {
    setForm(settings);
  }, [settings]);

  const handleSubmit = async e => {
    e.preventDefault();
    setBusy(true);
    try {
      await onSaveSettings(form);
    } finally {
      setBusy(false);
    }
  };

  return (
    <div className="page-stack">
      <div className="page-header">
        <div>
          <span className="eyebrow">ADMINISTRATION</span>
          <h1>Workspace Settings</h1>
          <p className="muted">Configure MedStock workspace defaults persisted to your MongoDB account.</p>
        </div>
      </div>

      <form className="panel form-panel" onSubmit={handleSubmit}>
        <div className="form-section-head">
          <span className="section-badge tone-teal">
            <Settings size={18} />
          </span>
          <div>
            <h3>Inventory &amp; Display Preferences</h3>
            <p>These preferences apply across forms, tables, and workspace headers</p>
          </div>
        </div>

        <div className="form-grid-2">
          <Field label="Pharmacy / Facility Name" required>
            <input
              type="text"
              value={form.pharmacyName || ""}
              onChange={e => setForm({ ...form, pharmacyName: e.target.value })}
              required
            />
          </Field>

          <Field label="Default Minimum Stock Level" hint="Pre-filled when adding a new medicine.">
            <input
              type="number"
              min="0"
              step="1"
              value={form.defaultMinStockLevel ?? 10}
              onChange={e => setForm({ ...form, defaultMinStockLevel: Number(e.target.value) })}
            />
          </Field>

          <Field label="Default Table Rows Per Page">
            <select
              value={form.rowsPerPage ?? 10}
              onChange={e => setForm({ ...form, rowsPerPage: Number(e.target.value) })}
            >
              <option value={10}>10 rows</option>
              <option value={20}>20 rows</option>
              <option value={50}>50 rows</option>
            </select>
          </Field>

          <Field label="Expiry Watchlist Window (Days)">
            <input
              type="number"
              min="1"
              max="365"
              value={form.expiryWarningDays ?? 30}
              onChange={e => setForm({ ...form, expiryWarningDays: Number(e.target.value) })}
            />
          </Field>
        </div>

        <div className="toggle-list">
          <label className="toggle-row">
            <div>
              <strong>Low Stock Sidebar Alert Badges</strong>
              <small>Display live low-stock item counts in navigation and notifications</small>
            </div>
            <input
              type="checkbox"
              checked={Boolean(form.lowStockAlertsEnabled)}
              onChange={e => setForm({ ...form, lowStockAlertsEnabled: e.target.checked })}
            />
          </label>

          <label className="toggle-row">
            <div>
              <strong>Expiry Alert Badges</strong>
              <small>Highlight expired and soon-to-expire batches across the workspace</small>
            </div>
            <input
              type="checkbox"
              checked={Boolean(form.expiryAlertsEnabled)}
              onChange={e => setForm({ ...form, expiryAlertsEnabled: e.target.checked })}
            />
          </label>
        </div>

        <div className="form-actions-bar">
          <button type="submit" className="btn btn-primary" disabled={busy}>
            <Save size={15} /> {busy ? "Saving Settings…" : "Save Preferences"}
          </button>
        </div>
      </form>
    </div>
  );
}
