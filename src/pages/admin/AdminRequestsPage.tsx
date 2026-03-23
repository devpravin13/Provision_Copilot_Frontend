import { useState } from "react";
import toast from "react-hot-toast";
import { useRequests } from "../../hooks/useRequests";
import StatusBadge from "../../components/common/StatusBadge";
import RequestDetailModal from "../../components/common/RequestDetailModal";
import { formatDateShort } from "../../utils/dates";

const STATUS_FILTERS = [
  "All", "Pending", "Approved", "Provisioning",
  "Completed", "Failed", "Rejected", "Deleted",
];

export default function AdminRequestsPage() {
  const { requests, loading, error, refetch } = useRequests();

  const [statusFilter, setStatusFilter] = useState("All");
  const [search, setSearch]             = useState("");
  const [page, setPage]                 = useState(1);
  const [selectedId, setSelectedId]     = useState<number | null>(null);
  const PAGE_SIZE = 10;

  /* Filter + search */
  const filtered = requests.filter((r) => {
    const matchStatus = statusFilter === "All" || r.status === statusFilter;
    const q = search.toLowerCase();
    const matchSearch =
      !q ||
      r.vnetName.toLowerCase().includes(q) ||
      r.userName.toLowerCase().includes(q) ||
      r.projectName.toLowerCase().includes(q);
    return matchStatus && matchSearch;
  });

  const totalPages = Math.ceil(filtered.length / PAGE_SIZE);
  const paginated  = filtered.slice((page - 1) * PAGE_SIZE, page * PAGE_SIZE);

  const handleFilterChange = (f: string) => { setStatusFilter(f); setPage(1); };
  const handleSearch       = (v: string) => { setSearch(v); setPage(1); };

  const handleRefresh = async () => {
    await refetch();
    toast.success("Requests refreshed.");
  };

  /* Summary counts */
  const counts = {
    pending:      requests.filter((r) => r.status === "Pending").length,
    provisioning: requests.filter((r) => r.status === "Provisioning").length,
    completed:    requests.filter((r) => r.status === "Completed").length,
    failed:       requests.filter((r) => r.status === "Failed").length,
  };

  return (
    <div className="page-enter" style={{ display: "flex", flexDirection: "column", gap: 24 }}>

      {/* Page header */}
      <div style={{ display: "flex", alignItems: "flex-start", justifyContent: "space-between", flexWrap: "wrap", gap: 12 }}>
        <div>
          <h1 style={{ fontSize: 22, fontWeight: 600, color: "var(--black)", letterSpacing: "-0.02em", marginBottom: 3 }}>Requests</h1>
          <p style={{ fontSize: 13, color: "var(--muted)" }}>
            All provisioning requests · auto-refreshes every 15 s · click a row for details
          </p>
        </div>
        <button
          onClick={handleRefresh}
          style={{
            fontSize: 12,
            fontWeight: 500,
            padding: "7px 14px",
            borderRadius: "var(--r)",
            border: "1px solid var(--line)",
            background: "var(--white)",
            color: "var(--muted)",
            cursor: "pointer",
            display: "flex",
            alignItems: "center",
            gap: 6,
            transition: "all 0.15s",
            fontFamily: "var(--sans)",
          }}
          onMouseEnter={(e) => { (e.currentTarget.style.borderColor = "var(--hint)"); (e.currentTarget.style.color = "var(--text)"); }}
          onMouseLeave={(e) => { (e.currentTarget.style.borderColor = "var(--line)"); (e.currentTarget.style.color = "var(--muted)"); }}
        >
          <svg width="14" height="14" fill="none" stroke="currentColor" viewBox="0 0 24 24">
            <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={1.5}
              d="M16.023 9.348h4.992v-.001M2.985 19.644v-4.992m0 0h4.992m-4.993 0l3.181 3.183a8.25 8.25 0 0013.803-3.7M4.031 9.865a8.25 8.25 0 0113.803-3.7l3.181 3.182m0-4.991v4.99" />
          </svg>
          Refresh
        </button>
      </div>

      {/* Stats */}
      <div style={{ display: "grid", gridTemplateColumns: "repeat(4, minmax(0,1fr))", gap: 10 }}>
        {[
          { label: "Pending",      value: counts.pending,      accent: counts.pending > 0      },
          { label: "Provisioning", value: counts.provisioning,  accent: counts.provisioning > 0 },
          { label: "Completed",    value: counts.completed,     accent: false                   },
          { label: "Failed",       value: counts.failed,        accent: counts.failed > 0       },
        ].map((s) => (
          <div
            key={s.label}
            style={{
              background: s.accent ? "var(--orange-light)" : "var(--white)",
              border: `1px solid ${s.accent ? "var(--orange-mid)" : "var(--line)"}`,
              borderRadius: "var(--r2)",
              padding: "14px 18px",
              textAlign: "center",
              boxShadow: "var(--shadow)",
            }}
          >
            <div style={{ fontSize: 26, fontWeight: 600, fontFamily: "var(--mono)", color: s.accent ? "var(--orange-dark)" : "var(--black)", lineHeight: 1, marginBottom: 4 }}>
              {s.value}
            </div>
            <div style={{ fontSize: 11, color: s.accent ? "var(--orange-dark)" : "var(--muted)", opacity: s.accent ? 0.75 : 1 }}>
              {s.label}
            </div>
          </div>
        ))}
      </div>

      {/* Table card */}
      <div
        style={{
          background: "var(--white)",
          border: "1px solid var(--line)",
          borderRadius: "var(--r3)",
          boxShadow: "var(--shadow)",
          overflow: "hidden",
        }}
      >
        {/* Toolbar */}
        <div
          style={{
            padding: "14px 16px",
            borderBottom: "1px solid var(--line2)",
            display: "flex",
            alignItems: "center",
            gap: 10,
            flexWrap: "wrap",
          }}
        >
          <div style={{ display: "flex", gap: 6, flexWrap: "wrap" }}>
            {STATUS_FILTERS.map((f) => (
              <button
                key={f}
                onClick={() => handleFilterChange(f)}
                style={{
                  fontSize: 11,
                  fontWeight: 500,
                  padding: "5px 12px",
                  borderRadius: 20,
                  border: `1px solid ${statusFilter === f ? "var(--orange)" : "var(--line)"}`,
                  background: statusFilter === f ? "var(--orange)" : "transparent",
                  color: statusFilter === f ? "#fff" : "var(--muted)",
                  cursor: "pointer",
                  transition: "all 0.12s",
                  fontFamily: "var(--sans)",
                }}
              >
                {f}
              </button>
            ))}
          </div>

          {/* Search */}
          <div
            style={{
              marginLeft: "auto",
              display: "flex",
              alignItems: "center",
              gap: 8,
              background: "var(--bg)",
              border: "1px solid var(--line)",
              borderRadius: "var(--r)",
              padding: "7px 12px",
            }}
          >
            <svg width="14" height="14" fill="none" stroke="currentColor" viewBox="0 0 24 24" style={{ color: "var(--hint)", flexShrink: 0 }}>
              <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={1.5} d="M21 21l-5.197-5.197m0 0A7.5 7.5 0 105.196 5.196a7.5 7.5 0 0010.607 10.607z" />
            </svg>
            <input
              value={search}
              onChange={(e) => handleSearch(e.target.value)}
              placeholder="Search VNet, user, project…"
              style={{ border: "none", background: "transparent", outline: "none", fontSize: 12, color: "var(--text)", fontFamily: "var(--sans)", width: 210 }}
            />
          </div>
        </div>

        {/* Table head */}
        <div
          style={{
            display: "grid",
            gridTemplateColumns: "52px 1fr 130px 130px 72px 150px 100px",
            padding: "10px 16px",
            background: "var(--bg)",
            borderBottom: "1px solid var(--line2)",
          }}
        >
          {["#", "VNet name", "User", "Project", "Env", "Status", "Submitted"].map((h) => (
            <span
              key={h}
              style={{ fontSize: 10, fontWeight: 500, color: "var(--hint)", textTransform: "uppercase", letterSpacing: "0.05em" }}
            >
              {h}
            </span>
          ))}
        </div>

        {/* Rows */}
        {loading ? (
          <div style={{ display: "flex", flexDirection: "column", gap: 0 }}>
            {[1,2,3,4,5].map((i) => (
              <div
                key={i}
                style={{ height: 52, background: i % 2 === 0 ? "var(--bg)" : "var(--white)", borderBottom: "1px solid var(--line2)", animation: "pulse 1.5s ease-in-out infinite" }}
              />
            ))}
          </div>
        ) : error ? (
          <div style={{ textAlign: "center", padding: "32px 16px" }}>
            <p style={{ fontSize: 13, color: "var(--red)", marginBottom: 8 }}>{error}</p>
            <button onClick={refetch} style={{ fontSize: 12, color: "var(--orange)", background: "none", border: "none", cursor: "pointer", fontFamily: "var(--sans)" }}>
              Try again
            </button>
          </div>
        ) : paginated.length === 0 ? (
          <div style={{ textAlign: "center", padding: "48px 16px" }}>
            <div style={{ fontSize: 28, marginBottom: 10, opacity: 0.3 }}>⊟</div>
            <p style={{ fontSize: 13, color: "var(--muted)", marginBottom: 8 }}>No requests found</p>
            {(search || statusFilter !== "All") && (
              <button
                onClick={() => { setSearch(""); setStatusFilter("All"); }}
                style={{ fontSize: 12, color: "var(--orange)", background: "none", border: "none", cursor: "pointer", fontFamily: "var(--sans)", fontWeight: 500 }}
              >
                Clear filters
              </button>
            )}
          </div>
        ) : (
          paginated.map((req) => (
            <div
              key={req.requestId}
              onClick={() => setSelectedId(req.requestId)}
              style={{
                display: "grid",
                gridTemplateColumns: "52px 1fr 130px 130px 72px 150px 100px",
                padding: "12px 16px",
                borderBottom: "1px solid var(--line2)",
                cursor: "pointer",
                transition: "background 0.1s",
                alignItems: "center",
              }}
              onMouseEnter={(e) => (e.currentTarget.style.background = "var(--bg)")}
              onMouseLeave={(e) => (e.currentTarget.style.background = "transparent")}
            >
              <span style={{ fontSize: 11, color: "var(--hint)", fontFamily: "var(--mono)" }}>#{req.requestId}</span>
              <span style={{ fontSize: 13, fontWeight: 500, color: "var(--black)" }}>{req.vnetName}</span>
              <span style={{ fontSize: 12, color: "var(--muted)" }}>{req.userName}</span>
              <span style={{ fontSize: 12, color: "var(--muted)" }}>{req.projectName}</span>
              <span
                style={{
                  fontSize: 11,
                  padding: "2px 8px",
                  borderRadius: 4,
                  background: "var(--bg)",
                  border: "1px solid var(--line)",
                  color: "var(--muted)",
                  fontFamily: "var(--mono)",
                  display: "inline-block",
                  width: "fit-content",
                }}
              >
                {req.environment?.slice(0,4).toUpperCase()}
              </span>
              <StatusBadge status={req.status} size="sm" />
              <span style={{ fontSize: 11, color: "var(--hint)" }}>{formatDateShort(req.createdAt)}</span>
            </div>
          ))
        )}

        {/* Pagination */}
        {totalPages > 1 && (
          <div
            style={{
              padding: "12px 16px",
              borderTop: "1px solid var(--line2)",
              display: "flex",
              alignItems: "center",
              justifyContent: "space-between",
            }}
          >
            <span style={{ fontSize: 12, color: "var(--muted)" }}>
              {filtered.length} results · page {page} of {totalPages}
            </span>
            <div style={{ display: "flex", gap: 6 }}>
              <button
                disabled={page === 1}
                onClick={() => setPage((p) => Math.max(1, p - 1))}
                style={{
                  fontSize: 12,
                  fontWeight: 500,
                  padding: "6px 12px",
                  borderRadius: "var(--r)",
                  border: "1px solid var(--line)",
                  background: "var(--white)",
                  color: "var(--muted)",
                  cursor: page === 1 ? "not-allowed" : "pointer",
                  opacity: page === 1 ? 0.4 : 1,
                  fontFamily: "var(--sans)",
                }}
              >
                ← Prev
              </button>
              <button
                disabled={page === totalPages}
                onClick={() => setPage((p) => Math.min(totalPages, p + 1))}
                style={{
                  fontSize: 12,
                  fontWeight: 500,
                  padding: "6px 12px",
                  borderRadius: "var(--r)",
                  border: "1px solid var(--line)",
                  background: "var(--white)",
                  color: "var(--muted)",
                  cursor: page === totalPages ? "not-allowed" : "pointer",
                  opacity: page === totalPages ? 0.4 : 1,
                  fontFamily: "var(--sans)",
                }}
              >
                Next →
              </button>
            </div>
          </div>
        )}
      </div>

      {/* Detail modal */}
      <RequestDetailModal
        requestId={selectedId}
        onClose={() => setSelectedId(null)}
        onRefresh={refetch}
      />
    </div>
  );
}
