import React, { useState } from "react";
import { Activity, ArrowRight, Eye, EyeOff, LockKeyhole, Pill, ShieldCheck } from "lucide-react";
import { Field } from "../components/UI.jsx";

export function AuthPage({ authMode, setAuthMode, authForm, setAuthForm, onSubmit, busy }) {
  const [showPassword, setShowPassword] = useState(false);

  return (
    <div className="auth-screen">
      <div className="auth-shell">
        <section className="auth-showcase">
          <div className="auth-brand">
            <div className="brand-mark lg">
              <Pill size={24} />
            </div>
            <div>
              <strong>MedStock</strong>
              <span>Pharmacy Inventory Platform</span>
            </div>
          </div>

          <h1>Precision medicine stock &amp; expiry control.</h1>
          <p>
            Track batch-level expirations, monitor minimum stock thresholds, log stock movements,
            and generate audit-ready inventory reports in real time.
          </p>

          <div className="auth-highlights">
            <div className="auth-highlight-item">
              <Activity size={18} />
              <div>
                <strong>Real-time Expiry Tracking</strong>
                <span>Automatic 30, 60, and 90-day expiry buckets from live batch dates.</span>
              </div>
            </div>
            <div className="auth-highlight-item">
              <ShieldCheck size={18} />
              <div>
                <strong>Verified Stock Ledger</strong>
                <span>Non-negative stock enforcement with complete Stock In / Stock Out audit history.</span>
              </div>
            </div>
          </div>
        </section>

        <section className="auth-card">
          <div className="auth-card-head">
            <span className="eyebrow">ADMINISTRATOR PORTAL</span>
            <h2>{authMode === "login" ? "Sign in to MedStock" : "Create administrator account"}</h2>
            <p className="muted">
              {authMode === "login"
                ? "Enter your credentials to access your pharmacy inventory workspace."
                : "Register an administrator account to begin managing your medicine inventory."}
            </p>
          </div>

          <form onSubmit={onSubmit} className="form-stack">
            {authMode === "register" && (
              <Field label="Full name" required>
                <input
                  type="text"
                  value={authForm.name}
                  onChange={e => setAuthForm({ ...authForm, name: e.target.value })}
                  placeholder="Dr. Ananya Sharma"
                  required
                />
              </Field>
            )}

            <Field label="Email address" required>
              <input
                type="email"
                value={authForm.email}
                onChange={e => setAuthForm({ ...authForm, email: e.target.value })}
                placeholder="admin@pharmacy.org"
                required
              />
            </Field>

            <Field
              label="Password"
              required
              hint={authMode === "register" ? "Minimum 6 characters required." : undefined}
            >
              <div className="password-input-wrap">
                <input
                  type={showPassword ? "text" : "password"}
                  value={authForm.password}
                  onChange={e => setAuthForm({ ...authForm, password: e.target.value })}
                  placeholder="••••••••"
                  minLength={6}
                  required
                />
                <button
                  type="button"
                  className="password-toggle"
                  onClick={() => setShowPassword(v => !v)}
                  aria-label={showPassword ? "Hide password" : "Show password"}
                >
                  {showPassword ? <EyeOff size={16} /> : <Eye size={16} />}
                </button>
              </div>
            </Field>

            {authMode === "register" && (
              <Field label="Contact number">
                <input
                  type="tel"
                  value={authForm.contactNumber}
                  onChange={e => setAuthForm({ ...authForm, contactNumber: e.target.value })}
                  placeholder="+91 98765 43210"
                />
              </Field>
            )}

            <button type="submit" className="btn btn-primary btn-full" disabled={busy}>
              {busy ? "Please wait…" : authMode === "login" ? "Sign in" : "Create account"}
              {!busy && <ArrowRight size={16} />}
            </button>
          </form>

          <p className="auth-switch">
            {authMode === "login" ? "New to MedStock?" : "Already registered?"}{" "}
            <button
              type="button"
              onClick={() => setAuthMode(authMode === "login" ? "register" : "login")}
            >
              {authMode === "login" ? "Create an account" : "Sign in"}
            </button>
          </p>

          <div className="auth-footer-note">
            <LockKeyhole size={14} />
            <span>Protected with JWT session &amp; bcrypt password encryption</span>
          </div>
        </section>
      </div>
    </div>
  );
}
