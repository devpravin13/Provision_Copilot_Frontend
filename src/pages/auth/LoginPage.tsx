/**
 * LoginPage.tsx
 *
 * Uses useNavigate (works because this component renders INSIDE <BrowserRouter>).
 * Calls login() from AuthContext so ProtectedRoute / AdminRoute see the user.
 *
 * Credentials:
 *   admin@obi.com  /  Admin@123   → /admin/dashboard
 *   user@obi.com   /  User@123    → /dashboard
 */

import { useState } from "react";
import { Link, useNavigate } from "react-router-dom";
import { useAuth } from "../../hooks/useAuth";
import { mockLogin } from "../../context/AuthContext";

/* ─── Hardcoded colours — no CSS vars needed ─── */
const C = {
  bg:          "#f5f4f1",
  white:       "#ffffff",
  black:       "#0f0f0f",
  text:        "#1c1c1c",
  muted:       "#6a6a6a",
  hint:        "#b0aeaa",
  line:        "#e9e6e0",
  line2:       "#f0ede8",
  orange:      "#ff7900",
  orangeDark:  "#d46300",
  orangeLight: "#fff4ea",
  orangeMid:   "#ffdcb8",
  red:         "#c0302a",
  redBg:       "#fff2f1",
  redBorder:   "#f5bfbc",
} as const;

const font = "'DM Sans', system-ui, -apple-system, sans-serif";
const mono = "'DM Mono', 'Courier New', monospace";

/* ─── Simple validation ─── */
function validate(email: string, password: string) {
  const e: { email?: string; password?: string } = {};
  if (!email)                       e.email    = "Email is required";
  else if (!/\S+@\S+/.test(email))  e.email    = "Enter a valid email";
  if (!password)                    e.password = "Password is required";
  return e;
}

/* ─── Focused input component ─── */
function Field({
  label, type = "text", value, onChange,
  placeholder, error, autoFocus, suffix,
}: {
  label:        string;
  type?:        string;
  value:        string;
  onChange:     (v: string) => void;
  placeholder?: string;
  error?:       string;
  autoFocus?:   boolean;
  suffix?:      React.ReactNode;
}) {
  const [focused, setFocused] = useState(false);
  const borderColor = error ? C.red : focused ? C.orange : C.line;
  const boxShadow   = focused ? "0 0 0 3px rgba(255,121,0,0.1)" : "none";

  return (
    <div style={{ display: "flex", flexDirection: "column", gap: 5 }}>
      <label style={{ fontSize: 12, fontWeight: 600, color: C.text, fontFamily: font }}>
        {label}&nbsp;<span style={{ color: C.orange }}>*</span>
      </label>
      <div style={{ position: "relative" }}>
        <input
          type={type}
          value={value}
          onChange={(e) => onChange(e.target.value)}
          placeholder={placeholder}
          autoFocus={autoFocus}
          autoComplete={type === "email" ? "email" : "current-password"}
          style={{
            width: "100%",
            height: 42,
            background: C.white,
            border: `1.5px solid ${borderColor}`,
            borderRadius: 8,
            padding: suffix ? "0 52px 0 14px" : "0 14px",
            fontSize: 13,
            color: C.text,
            outline: "none",
            fontFamily: font,
            transition: "border-color 0.15s, box-shadow 0.15s",
            boxShadow,
          }}
          onFocus={() => setFocused(true)}
          onBlur={()  => setFocused(false)}
        />
        {suffix && (
          <div style={{
            position: "absolute", right: 12,
            top: "50%", transform: "translateY(-50%)",
          }}>
            {suffix}
          </div>
        )}
      </div>
      {error && (
        <p style={{
          fontSize: 11, color: C.red, margin: 0,
          fontFamily: font, display: "flex", alignItems: "center", gap: 4,
        }}>
          ⚠ {error}
        </p>
      )}
    </div>
  );
}

/* ─── Page ─── */
export default function LoginPage() {
  const navigate      = useNavigate();
  const { login }     = useAuth();

  const [email, setEmail]         = useState("");
  const [password, setPassword]   = useState("");
  const [showPw, setShowPw]       = useState(false);
  const [loading, setLoading]     = useState(false);
  const [authError, setAuthError] = useState("");
  const [submitted, setSubmitted] = useState(false);

  const fieldErrors = submitted ? validate(email, password) : {};

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    setSubmitted(true);
    setAuthError("");

    const errs = validate(email, password);
    if (errs.email || errs.password) return;

    setLoading(true);

    // Simulates network delay — replace setTimeout body with real API call when ready
    setTimeout(() => {
      const user = mockLogin(email, password);

      if (user) {
        login(user);   // ← stores user in AuthContext + localStorage
        navigate(
          user.role === "Admin" ? "/admin/dashboard" : "/dashboard",
          { replace: true }
        );
      } else {
        setAuthError("Invalid email or password.");
        setLoading(false);
      }
    }, 500);
  };

  return (
    <>
      <style>{`
        @import url('https://fonts.googleapis.com/css2?family=DM+Sans:wght@400;500;600&family=DM+Mono:wght@400;500&display=swap');
        *, *::before, *::after { box-sizing: border-box; margin: 0; padding: 0; }
        @keyframes pc-spin { to { transform: rotate(360deg); } }
      `}</style>

      <div style={{
        minHeight: "100vh",
        background: C.bg,
        display: "flex",
        alignItems: "center",
        justifyContent: "center",
        padding: 20,
        position: "relative",
        overflow: "hidden",
        fontFamily: font,
      }}>

        {/* Dot grid */}
        <div style={{
          position: "absolute", inset: 0, pointerEvents: "none",
          backgroundImage:
            "radial-gradient(circle, rgba(255,121,0,0.13) 1px, transparent 1px)",
          backgroundSize: "28px 28px",
          opacity: 0.55,
        }} />

        {/* Centre glow */}
        <div style={{
          position: "absolute", top: "50%", left: "50%",
          transform: "translate(-50%,-50%)",
          width: 520, height: 520,
          background:
            "radial-gradient(ellipse, rgba(255,121,0,0.07) 0%, transparent 70%)",
          pointerEvents: "none",
        }} />

        {/* Content column */}
        <div style={{ width: "100%", maxWidth: 420, position: "relative" }}>

          {/* ── Logo ── */}
          <div style={{ textAlign: "center", marginBottom: 28 }}>
            <div style={{
              display: "inline-flex", alignItems: "center",
              gap: 12, marginBottom: 16,
            }}>
              <div style={{
                width: 42, height: 42,
                background: C.orange,
                borderRadius: 11,
                display: "flex", alignItems: "center", justifyContent: "center",
                boxShadow: "0 4px 14px rgba(255,121,0,0.30)",
                flexShrink: 0,
              }}>
                <span style={{
                  fontFamily: mono, fontWeight: 500,
                  fontSize: 19, color: "#fff", lineHeight: 1,
                }}>P</span>
              </div>
              <span style={{
                fontSize: 19, fontWeight: 600, color: C.black,
                letterSpacing: "-0.01em",
              }}>
                Provision<span style={{ color: C.orange }}>Copilot</span>
              </span>
            </div>
            <h1 style={{
              fontSize: 24, fontWeight: 700, color: C.black,
              letterSpacing: "-0.02em", marginBottom: 5,
            }}>
              Sign in
            </h1>
            <p style={{ fontSize: 13, color: C.muted }}>
              Azure VNet provisioning portal
            </p>
          </div>

          {/* ── Form card ── */}
          <div style={{
            background: C.white,
            border: `1px solid ${C.line}`,
            borderRadius: 16,
            padding: "28px 28px 24px",
            boxShadow:
              "0 4px 20px rgba(0,0,0,0.07), 0 1px 4px rgba(0,0,0,0.04)",
          }}>

            {/* Auth error banner */}
            {authError && (
              <div style={{
                background: C.redBg,
                border: `1px solid ${C.redBorder}`,
                borderRadius: 8,
                padding: "10px 14px",
                fontSize: 12, color: C.red,
                lineHeight: 1.55, marginBottom: 18,
                fontFamily: font,
              }}>
                {authError}
              </div>
            )}

            <form
              onSubmit={handleSubmit}
              style={{ display: "flex", flexDirection: "column", gap: 18 }}
            >
              {/* Email */}
              <Field
                label="Email address"
                type="email"
                value={email}
                onChange={(v) => { setEmail(v); setAuthError(""); }}
                placeholder="admin@obi.com"
                error={fieldErrors.email}
                autoFocus
              />

              {/* Password */}
              <Field
                label="Password"
                type={showPw ? "text" : "password"}
                value={password}
                onChange={(v) => { setPassword(v); setAuthError(""); }}
                placeholder="••••••••"
                error={fieldErrors.password}
                suffix={
                  <button
                    type="button"
                    onClick={() => setShowPw((s) => !s)}
                    style={{
                      background: "none", border: "none",
                      cursor: "pointer", padding: 0,
                      fontSize: 11, fontWeight: 600,
                      color: C.muted, fontFamily: font,
                      lineHeight: 1,
                    }}
                  >
                    {showPw ? "Hide" : "Show"}
                  </button>
                }
              />

              {/* Submit */}
              <button
                type="submit"
                disabled={loading}
                style={{
                  width: "100%", height: 44,
                  background: C.orange,
                  color: "#fff",
                  border: "none",
                  borderRadius: 8,
                  fontSize: 14, fontWeight: 600,
                  cursor: loading ? "not-allowed" : "pointer",
                  fontFamily: font,
                  display: "flex", alignItems: "center",
                  justifyContent: "center", gap: 8,
                  boxShadow: "0 2px 10px rgba(255,121,0,0.28)",
                  opacity: loading ? 0.78 : 1,
                  transition: "opacity 0.15s",
                  marginTop: 4,
                }}
                onMouseEnter={(e) => {
                  if (!loading) e.currentTarget.style.opacity = "0.88";
                }}
                onMouseLeave={(e) => {
                  e.currentTarget.style.opacity = loading ? "0.78" : "1";
                }}
              >
                {loading ? (
                  <>
                    <span style={{
                      width: 15, height: 15,
                      border: "2.5px solid rgba(255,255,255,0.3)",
                      borderTopColor: "#fff",
                      borderRadius: "50%",
                      animation: "pc-spin 0.7s linear infinite",
                      display: "inline-block",
                      flexShrink: 0,
                    }} />
                    Signing in…
                  </>
                ) : "Sign in →"}
              </button>
            </form>

            {/* Register link */}
            <div style={{
              marginTop: 20, paddingTop: 18,
              borderTop: `1px solid ${C.line2}`,
              textAlign: "center",
            }}>
              <span style={{ fontSize: 12, color: C.muted }}>
                No account?{" "}
              </span>
              <Link
                to="/register"
                style={{
                  fontSize: 12, color: C.orange,
                  fontWeight: 600, textDecoration: "none",
                }}
              >
                Register here
              </Link>
            </div>
          </div>

          {/* ── Cloud pills ── */}
          <div style={{
            marginTop: 16,
            display: "flex", gap: 8,
            justifyContent: "center", flexWrap: "wrap",
          }}>
            {[
              { label: "Azure · Active",    active: true  },
              { label: "AWS · Coming soon", active: false },
              { label: "GCP · Coming soon", active: false },
            ].map((pill) => (
              <span key={pill.label} style={{
                fontSize: 11,
                fontWeight: pill.active ? 500 : 400,
                padding: "4px 11px",
                borderRadius: 20,
                fontFamily: font,
                background: pill.active ? C.orangeLight : C.white,
                color:      pill.active ? C.orangeDark  : C.hint,
                border: `1px solid ${pill.active ? C.orangeMid : C.line}`,
              }}>
                ☁ {pill.label}
              </span>
            ))}
          </div>

          <p style={{
            textAlign: "center", fontSize: 11,
            color: C.hint, marginTop: 12, fontFamily: font,
          }}>
            OBI International · Internal tool · v1.0.0
          </p>
        </div>
      </div>
    </>
  );
}
