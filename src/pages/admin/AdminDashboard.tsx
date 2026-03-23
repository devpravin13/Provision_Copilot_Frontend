import { Link, useLocation } from "react-router-dom";
import { useRequests } from "../../hooks/useRequests";
import { getResources, getPendingDeletions } from "../../api/resources";
import { useState, useEffect } from "react";
import type { ResourceRow, DeletionRow } from "../../api/resources";

/* ── tiny shared primitives ── */
function StatCard({
  label, value, accent = false, to,
}: { label: string; value: number; accent?: boolean; to: string }) {
  return (
    <Link
      to={to}
      style={{
        display: "block",
        textDecoration: "none",
        background: accent ? "var(--orange-light)" : "var(--white)",
        border: `1px solid ${accent ? "var(--orange-mid)" : "var(--line)"}`,
        borderRadius: "var(--r2)",
        padding: "16px 20px",
        textAlign: "center",
        transition: "border-color 0.15s, box-shadow 0.15s",
        boxShadow: "var(--shadow)",
      }}
      onMouseEnter={(e) => {
        (e.currentTarget.style.boxShadow = "var(--shadow-md)");
        (e.currentTarget.style.borderColor = accent ? "var(--orange)" : "var(--hint)");
      }}
      onMouseLeave={(e) => {
        (e.currentTarget.style.boxShadow = "var(--shadow)");
        (e.currentTarget.style.borderColor = accent ? "var(--orange-mid)" : "var(--line)");
      }}
    >
      <div
        style={{
          fontSize: 28,
          fontWeight: 600,
          fontFamily: "var(--mono)",
          color: accent ? "var(--orange-dark)" : "var(--black)",
          lineHeight: 1,
          marginBottom: 5,
        }}
      >
        {value}
      </div>
      <div
        style={{
          fontSize: 11,
          color: accent ? "var(--orange-dark)" : "var(--muted)",
          fontWeight: 400,
          opacity: accent ? 0.75 : 1,
        }}
      >
        {label}
      </div>
    </Link>
  );
}

export default function AdminDashboard() {
  const { requests } = useRequests();
  const [resources, setResources] = useState<ResourceRow[]>([]);
  const [deletions, setDeletions] = useState<DeletionRow[]>([]);

  useEffect(() => {
    getResources().then(setResources).catch(() => {});
    getPendingDeletions().then(setDeletions).catch(() => {});
  }, []);

  const pending      = requests.filter((r) => r.status === "Pending").length;
  const provisioning = requests.filter((r) => r.status === "Provisioning").length;
  const completed    = requests.filter((r) => r.status === "Completed").length;
  const active       = resources.filter((r) => !r.isDeleted).length;
  const pendingDel   = deletions.length;

  const stats = [
    { label: "Pending requests",  value: pending,      accent: pending > 0,      to: "/admin/requests"  },
    { label: "Provisioning",      value: provisioning,  accent: provisioning > 0,  to: "/admin/requests"  },
    { label: "Completed",         value: completed,     accent: false,             to: "/admin/requests"  },
    { label: "Active resources",  value: active,        accent: false,             to: "/admin/resources" },
    { label: "Pending deletions", value: pendingDel,    accent: pendingDel > 0,    to: "/admin/resources" },
  ];

  const navLinks = [
    {
      to: "/admin/requests",
      label: "Requests",
      desc: "Review, approve and reject provisioning requests",
      icon: (
        <svg width="20" height="20" fill="none" stroke="currentColor" viewBox="0 0 24 24">
          <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={1.5}
            d="M9 12h3.75M9 15h3.75M9 18h3.75m3 .75H18a2.25 2.25 0 002.25-2.25V6.108c0-1.135-.845-2.098-1.976-2.192a48.424 48.424 0 00-1.123-.08m-5.801 0c-.065.21-.1.433-.1.664 0 .414.336.75.75.75h4.5a.75.75 0 00.75-.75 2.25 2.25 0 00-.1-.664m-5.8 0A2.251 2.251 0 0113.5 2.25H15c1.012 0 1.867.668 2.15 1.586m-5.8 0c-.376.023-.75.05-1.124.08C9.095 4.01 8.25 4.973 8.25 6.108V8.25m0 0H4.875c-.621 0-1.125.504-1.125 1.125v11.25c0 .621.504 1.125 1.125 1.125h9.75c.621 0 1.125-.504 1.125-1.125V9.375c0-.621-.504-1.125-1.125-1.125H8.25z" />
        </svg>
      ),
    },
    {
      to: "/admin/resources",
      label: "Resources",
      desc: "Manage provisioned resources and handle decommissions",
      icon: (
        <svg width="20" height="20" fill="none" stroke="currentColor" viewBox="0 0 24 24">
          <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={1.5}
            d="M20.25 6.375c0 2.278-3.694 4.125-8.25 4.125S3.75 8.653 3.75 6.375m16.5 0c0-2.278-3.694-4.125-8.25-4.125S3.75 4.097 3.75 6.375m16.5 0v11.25c0 2.278-3.694 4.125-8.25 4.125s-8.25-1.847-8.25-4.125V6.375m16.5 5.625c0 2.278-3.694 4.125-8.25 4.125s-8.25-1.847-8.25-4.125" />
        </svg>
      ),
    },
    {
      to: "/admin/audit",
      label: "Audit logs",
      desc: "Full audit trail of all system and admin actions",
      icon: (
        <svg width="20" height="20" fill="none" stroke="currentColor" viewBox="0 0 24 24">
          <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={1.5}
            d="M3.75 12h16.5m-16.5 3.75h16.5M3.75 19.5h16.5M5.625 4.5h12.75a1.875 1.875 0 010 3.75H5.625a1.875 1.875 0 010-3.75z" />
        </svg>
      ),
    },
  ];

  return (
    <div className="page-enter" style={{ display: "flex", flexDirection: "column", gap: 28 }}>

      {/* Page header */}
      <div>
        <h1 style={{ fontSize: 22, fontWeight: 600, color: "var(--black)", letterSpacing: "-0.02em", marginBottom: 3 }}>
          Admin dashboard
        </h1>
        <p style={{ fontSize: 13, color: "var(--muted)" }}>
          Network resource provisioning overview
        </p>
      </div>

      {/* Stats grid */}
      <div style={{ display: "grid", gridTemplateColumns: "repeat(5, minmax(0,1fr))", gap: 10 }}>
        {stats.map((s) => (
          <StatCard key={s.label} {...s} />
        ))}
      </div>

      {/* Quick nav cards */}
      <div style={{ display: "grid", gridTemplateColumns: "repeat(3, minmax(0,1fr))", gap: 14 }}>
        {navLinks.map((n) => (
          <Link
            key={n.to}
            to={n.to}
            style={{
              textDecoration: "none",
              background: "var(--white)",
              border: "1px solid var(--line)",
              borderRadius: "var(--r2)",
              padding: "20px 22px",
              transition: "all 0.15s",
              boxShadow: "var(--shadow)",
              display: "block",
            }}
            onMouseEnter={(e) => {
              (e.currentTarget.style.borderColor = "var(--orange-mid)");
              (e.currentTarget.style.boxShadow = "var(--shadow-md)");
            }}
            onMouseLeave={(e) => {
              (e.currentTarget.style.borderColor = "var(--line)");
              (e.currentTarget.style.boxShadow = "var(--shadow)");
            }}
          >
            <div style={{ color: "var(--orange)", marginBottom: 10, opacity: 0.8 }}>{n.icon}</div>
            <div style={{ fontSize: 14, fontWeight: 600, color: "var(--black)", marginBottom: 5 }}>
              {n.label} →
            </div>
            <div style={{ fontSize: 12, color: "var(--muted)", lineHeight: 1.6 }}>{n.desc}</div>
          </Link>
        ))}
      </div>

      {/* Pending requests banner */}
      {pending > 0 && (
        <div
          style={{
            background: "var(--orange-light)",
            border: "1px solid var(--orange-mid)",
            borderRadius: "var(--r2)",
            overflow: "hidden",
          }}
        >
          <div
            style={{
              padding: "12px 20px",
              borderBottom: "1px solid var(--orange-mid)",
              display: "flex",
              alignItems: "center",
              justifyContent: "space-between",
            }}
          >
            <span style={{ fontSize: 13, fontWeight: 600, color: "var(--orange-dark)" }}>
              {pending} pending request{pending !== 1 ? "s" : ""} awaiting your approval
            </span>
            <Link
              to="/admin/requests"
              style={{
                fontSize: 12,
                fontWeight: 500,
                color: "var(--orange-dark)",
                textDecoration: "none",
                background: "var(--white)",
                border: "1px solid var(--orange-mid)",
                padding: "4px 12px",
                borderRadius: "var(--r)",
              }}
            >
              View all →
            </Link>
          </div>

          <div style={{ padding: "12px 20px", display: "flex", flexDirection: "column", gap: 8 }}>
            {requests
              .filter((r) => r.status === "Pending")
              .slice(0, 3)
              .map((r) => (
                <div
                  key={r.requestId}
                  style={{
                    display: "flex",
                    alignItems: "center",
                    justifyContent: "space-between",
                    background: "var(--white)",
                    border: "1px solid var(--orange-mid)",
                    borderRadius: "var(--r)",
                    padding: "10px 14px",
                  }}
                >
                  <div>
                    <span style={{ fontSize: 13, fontWeight: 500, color: "var(--black)" }}>
                      {r.vnetName}
                    </span>
                    <span style={{ fontSize: 12, color: "var(--muted)", marginLeft: 10 }}>
                      · {r.userName} · {r.projectName}
                    </span>
                  </div>
                  <Link
                    to="/admin/requests"
                    style={{
                      fontSize: 12,
                      fontWeight: 500,
                      color: "var(--orange-dark)",
                      textDecoration: "none",
                    }}
                  >
                    Review →
                  </Link>
                </div>
              ))}
          </div>
        </div>
      )}
    </div>
  );
}
