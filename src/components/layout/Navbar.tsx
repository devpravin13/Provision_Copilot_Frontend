import { Link } from "react-router-dom";
import { useAuth } from "../../hooks/useAuth";

interface Props {
  onMenuToggle: () => void;
  sidebarOpen: boolean;
}

export default function Navbar({ onMenuToggle, sidebarOpen }: Props) {
  const { name, role, logout } = useAuth();

  return (
    <header
      style={{
        height: 56,
        background: "#000000",
        borderBottom: "1px solid #1a1a1a",
        display: "flex",
        alignItems: "center",
        padding: "0 20px",
        gap: 12,
        position: "sticky",
        top: 0,
        zIndex: 200,
        flexShrink: 0,
      }}
    >
      {/* Sidebar toggle */}
      <button
        onClick={onMenuToggle}
        title={sidebarOpen ? "Close sidebar" : "Open sidebar"}
        style={{
          width: 34,
          height: 34,
          display: "flex",
          alignItems: "center",
          justifyContent: "center",
          background: "none",
          border: "1px solid #2a2a2a",
          borderRadius: 7,
          cursor: "pointer",
          color: "#888",
          transition: "all 0.15s",
          flexShrink: 0,
        }}
        onMouseEnter={(e) => {
          e.currentTarget.style.borderColor = "#ff7900";
          e.currentTarget.style.color = "#ff7900";
        }}
        onMouseLeave={(e) => {
          e.currentTarget.style.borderColor = "#2a2a2a";
          e.currentTarget.style.color = "#888";
        }}
      >
        {sidebarOpen ? (
          <svg width="16" height="16" fill="none" stroke="currentColor" viewBox="0 0 24 24">
            <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M6 18L18 6M6 6l12 12" />
          </svg>
        ) : (
          <svg width="16" height="16" fill="none" stroke="currentColor" viewBox="0 0 24 24">
            <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M4 6h16M4 12h16M4 18h16" />
          </svg>
        )}
      </button>

      {/* Left Branding */}
      <Link
        to={role === "Admin" ? "/admin/dashboard" : "/dashboard"}
        style={{
          textDecoration: "none",
          display: "flex",
          alignItems: "center",
        }}
      >
        <span
          style={{
            fontSize: 15,
            fontWeight: 600,
            color: "#ffffff",
            letterSpacing: "-0.01em",
          }}
        >
          Provision<span style={{ color: "#ff7900" }}>Pilot</span>
        </span>
      </Link>

      {/* Section label */}
      <span style={{ fontSize: 13, color: "#555", marginLeft: 10 }}>
        {role === "Admin" ? "Admin portal" : "My resources"}
      </span>

      {/* Push right */}
      <div style={{ flex: 1 }} />

      {/* Role pill */}
      <span
        style={{
          fontSize: 11,
          fontWeight: 600,
          padding: "3px 10px",
          borderRadius: 20,
          letterSpacing: "0.04em",
          background:
            role === "Admin"
              ? "rgba(255,121,0,0.15)"
              : "rgba(26,94,168,0.15)",
          color: role === "Admin" ? "#ff7900" : "#60a5fa",
          border: `1px solid ${
            role === "Admin"
              ? "rgba(255,121,0,0.3)"
              : "rgba(96,165,250,0.3)"
          }`,
        }}
      >
        {role?.toUpperCase()}
      </span>

      {/* Name */}
      <span style={{ fontSize: 14, color: "#aaa" }}>{name}</span>

      {/* Sign out */}
      <button
        onClick={logout}
        style={{
          fontSize: 13,
          fontWeight: 500,
          color: "#777",
          cursor: "pointer",
          padding: "6px 14px",
          borderRadius: 7,
          border: "1px solid #2a2a2a",
          background: "transparent",
          transition: "all 0.15s",
          fontFamily: "var(--sans)",
        }}
        onMouseEnter={(e) => {
          e.currentTarget.style.borderColor = "#ff7900";
          e.currentTarget.style.color = "#ff7900";
        }}
        onMouseLeave={(e) => {
          e.currentTarget.style.borderColor = "#2a2a2a";
          e.currentTarget.style.color = "#777";
        }}
      >
        Sign out
      </button>

      {/* Square Logo (far right) */}
      <div
  style={{
    width: 32,
    height: 32,
    display: "flex",
    alignItems: "center",
    justifyContent: "center",
    overflow: "hidden",
  }}
>
  <img
    src="/icons/images.png"
    alt="logo"
    style={{
      width: "100%",
      height: "100%",
      objectFit: "contain",
    }}
  />
</div>
    </header>
  );
}