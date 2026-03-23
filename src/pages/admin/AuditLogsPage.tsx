import { useState, useMemo } from "react";
import { formatDate } from "../../utils/dates";

/* ─── Mock data ─── */
const MOCK_LOGS = [
  { id: 1,  entityType: "Request",  entityId: 103, action: "Created",      performedBy: "alice.tan",  timestamp: "2026-03-22T14:00:00Z", comment: "New UAT VNet request submitted." },
  { id: 2,  entityType: "Request",  entityId: 102, action: "Approved",     performedBy: "admin",      timestamp: "2026-03-20T10:00:00Z", comment: "Looks good, provisioning started." },
  { id: 3,  entityType: "Resource", entityId: 1,   action: "Created",      performedBy: "system",     timestamp: "2026-03-10T12:00:00Z", comment: "Auto-provisioned via pipeline run #8821234." },
  { id: 4,  entityType: "Request",  entityId: 104, action: "Approved",     performedBy: "admin",      timestamp: "2026-03-18T13:00:00Z", comment: "Approved for production." },
  { id: 5,  entityType: "Request",  entityId: 105, action: "Rejected",     performedBy: "admin",      timestamp: "2026-03-15T16:00:00Z", comment: "Address space conflict with existing VNet." },
  { id: 6,  entityType: "Resource", entityId: 5,   action: "Deleted",      performedBy: "alice.tan",  timestamp: "2026-03-12T09:00:00Z", comment: "Decommissioned — project ended." },
  { id: 7,  entityType: "User",     entityId: 2,   action: "Created",      performedBy: "system",     timestamp: "2026-03-01T08:00:00Z", comment: "New user registered." },
  { id: 8,  entityType: "Request",  entityId: 101, action: "Completed",    performedBy: "pipeline",   timestamp: "2026-02-28T15:30:00Z", comment: "VNet provisioned successfully." },
  { id: 9,  entityType: "Resource", entityId: 3,   action: "Updated",      performedBy: "admin",      timestamp: "2026-02-20T11:00:00Z", comment: "Expiry date extended by 60 days." },
  { id: 10, entityType: "Request",  entityId: 99,  action: "Failed",       performedBy: "pipeline",   timestamp: "2026-02-15T14:00:00Z", comment: "Terraform error: quota exceeded." },
];

const ENTITY_TYPES = ["All", "Request", "Resource", "User"];

const ACTION_STYLES: Record<string, { bg: string; color: string }> = {
  Created:   { bg: "var(--green-bg)",  color: "var(--green)"  },
  Approved:  { bg: "var(--blue-bg)",   color: "var(--blue)"   },
  Rejected:  { bg: "var(--red-bg)",    color: "var(--red)"    },
  Deleted:   { bg: "#f0ede8",          color: "var(--hint)"   },
  Updated:   { bg: "var(--amber-bg)",  color: "var(--amber)"  },
  Completed: { bg: "var(--green-bg)",  color: "var(--green)"  },
  Failed:    { bg: "var(--red-bg)",    color: "var(--red)"    },
};

const ENTITY_COLORS: Record<string, string> = {
  Request:  "var(--orange-dark)",
  Resource: "var(--green)",
  User:     "var(--purple)",
  VNet:     "var(--blue)",
};

const PAGE_SIZE = 10;

export default function AuditLogsPage() {
  const [entityFilter, setEntityFilter] = useState("All");
  const [search, setSearch]             = useState("");
  const [fromDate, setFromDate]         = useState("");
  const [toDate, setToDate]             = useState("");
  const [page, setPage]                 = useState(1);

  const filtered = useMemo(() => {
    return MOCK_LOGS.filter((log) => {
      if (entityFilter !== "All" && log.entityType !== entityFilter) return false;
      if (fromDate && log.timestamp < fromDate) return false;
      if (toDate   && log.timestamp > toDate + "T23:59:59Z") return false;
      if (!search) return true;
      const q = search.toLowerCase();
      return (
        log.entityType.toLowerCase().includes(q) ||
        log.action.toLowerCase().includes(q) ||
        log.performedBy.toLowerCase().includes(q) ||
        (log.comment ?? "").toLowerCase().includes(q) ||
        String(log.entityId).includes(q)
      );
    });
  }, [entityFilter, search, fromDate, toDate]);

  const totalPages = Math.ceil(filtered.length / PAGE_SIZE);
  const paginated  = filtered.slice((page - 1) * PAGE_SIZE, page * PAGE_SIZE);

  const hasFilters = entityFilter !== "All" || search || fromDate || toDate;

  const clearFilters = () => {
    setEntityFilter("All");
    setSearch("");
    setFromDate("");
    setToDate("");
    setPage(1);
  };

  const inputSt: React.CSSProperties = {
    height: 36, width: "100%", background: "var(--white)",
    border: "1px solid var(--line)", borderRadius: "var(--r)",
    padding: "0 12px", fontSize: 13, color: "var(--text)",
    outline: "none", fontFamily: "var(--sans)",
    transition: "border-color .15s, box-shadow .15s",
  };

  return (
    <div className="page-enter" style={{ display: "flex", flexDirection: "column", gap: 24 }}>

      {/* Header */}
      <div style={{ display: "flex", alignItems: "flex-start", justifyContent: "space-between", flexWrap: "wrap", gap: 12 }}>
        <div>
          <h1 style={{ fontSize: 22, fontWeight: 600, color: "var(--black)", letterSpacing: "-.02em", marginBottom: 3 }}>Audit logs</h1>
          <p style={{ fontSize: 13, color: "var(--muted)" }}>{MOCK_LOGS.length} total entries</p>
        </div>
      </div>

      {/* Filter card */}
      <div style={{ background: "var(--white)", border: "1px solid var(--line)", borderRadius: "var(--r3)", padding: "18px 20px", boxShadow: "var(--shadow)" }}>
        <div style={{ display: "flex", alignItems: "center", gap: 8, marginBottom: 14 }}>
          <span style={{ width: 3, height: 14, background: "var(--orange)", borderRadius: 2 }} />
          <span style={{ fontSize: 12, fontWeight: 600, color: "var(--orange)" }}>Filters</span>
        </div>

        <div style={{ display: "grid", gridTemplateColumns: "1fr 1.5fr 1fr 1fr", gap: 14, alignItems: "end" }}>

          {/* Entity type */}
          <div style={{ display: "flex", flexDirection: "column", gap: 5 }}>
            <label style={{ fontSize: 12, fontWeight: 500, color: "var(--text)" }}>Entity type</label>
            <div style={{ position: "relative" }}>
              <select value={entityFilter} onChange={(e) => { setEntityFilter(e.target.value); setPage(1); }}
                style={{ ...inputSt, appearance: "none", paddingRight: 28, cursor: "pointer" }}
                onFocus={(e) => { e.target.style.borderColor="var(--orange)"; e.target.style.boxShadow="0 0 0 3px rgba(255,121,0,0.1)"; }}
                onBlur={(e)  => { e.target.style.borderColor="var(--line)"; e.target.style.boxShadow="none"; }}>
                {ENTITY_TYPES.map((t) => <option key={t} value={t}>{t}</option>)}
              </select>
              <span style={{ position: "absolute", right: 8, top: "50%", transform: "translateY(-50%)", pointerEvents: "none", color: "var(--hint)", fontSize: 11 }}>▾</span>
            </div>
          </div>

          {/* Search */}
          <div style={{ display: "flex", flexDirection: "column", gap: 5 }}>
            <label style={{ fontSize: 12, fontWeight: 500, color: "var(--text)" }}>Search</label>
            <div style={{ display: "flex", alignItems: "center", gap: 8, background: "var(--white)", border: "1px solid var(--line)", borderRadius: "var(--r)", padding: "0 12px", height: 36 }}>
              <svg width="13" height="13" fill="none" stroke="currentColor" viewBox="0 0 24 24" style={{ color: "var(--hint)", flexShrink: 0 }}><path strokeLinecap="round" strokeLinejoin="round" strokeWidth={1.5} d="M21 21l-5.197-5.197m0 0A7.5 7.5 0 105.196 5.196a7.5 7.5 0 0010.607 10.607z" /></svg>
              <input value={search} onChange={(e) => { setSearch(e.target.value); setPage(1); }} placeholder="Action, entity, user…"
                style={{ border: "none", background: "transparent", outline: "none", fontSize: 13, color: "var(--text)", fontFamily: "var(--sans)", flex: 1 }} />
            </div>
          </div>

          {/* From date */}
          <div style={{ display: "flex", flexDirection: "column", gap: 5 }}>
            <label style={{ fontSize: 12, fontWeight: 500, color: "var(--text)" }}>From date</label>
            <input type="date" value={fromDate} onChange={(e) => { setFromDate(e.target.value); setPage(1); }}
              style={{ ...inputSt, colorScheme: "light" }}
              onFocus={(e) => { e.target.style.borderColor="var(--orange)"; e.target.style.boxShadow="0 0 0 3px rgba(255,121,0,0.1)"; }}
              onBlur={(e)  => { e.target.style.borderColor="var(--line)"; e.target.style.boxShadow="none"; }} />
          </div>

          {/* To date */}
          <div style={{ display: "flex", flexDirection: "column", gap: 5 }}>
            <label style={{ fontSize: 12, fontWeight: 500, color: "var(--text)" }}>To date</label>
            <input type="date" value={toDate} onChange={(e) => { setToDate(e.target.value); setPage(1); }}
              style={{ ...inputSt, colorScheme: "light" }}
              onFocus={(e) => { e.target.style.borderColor="var(--orange)"; e.target.style.boxShadow="0 0 0 3px rgba(255,121,0,0.1)"; }}
              onBlur={(e)  => { e.target.style.borderColor="var(--line)"; e.target.style.boxShadow="none"; }} />
          </div>
        </div>

        {/* Active filters + clear */}
        {hasFilters && (
          <div style={{ display: "flex", alignItems: "center", gap: 8, marginTop: 12, flexWrap: "wrap" }}>
            {entityFilter !== "All" && (
              <span style={{ fontSize: 11, fontWeight: 500, padding: "2px 8px", borderRadius: 20, background: "var(--orange-light)", color: "var(--orange-dark)", border: "1px solid var(--orange-mid)" }}>{entityFilter}</span>
            )}
            {fromDate && <span style={{ fontSize: 11, fontWeight: 500, padding: "2px 8px", borderRadius: 20, background: "var(--orange-light)", color: "var(--orange-dark)", border: "1px solid var(--orange-mid)" }}>From {fromDate}</span>}
            {toDate   && <span style={{ fontSize: 11, fontWeight: 500, padding: "2px 8px", borderRadius: 20, background: "var(--orange-light)", color: "var(--orange-dark)", border: "1px solid var(--orange-mid)" }}>To {toDate}</span>}
            <button onClick={clearFilters}
              style={{ fontSize: 11, fontWeight: 500, padding: "3px 10px", borderRadius: "var(--r)", border: "1px solid var(--line)", background: "transparent", color: "var(--muted)", cursor: "pointer", fontFamily: "var(--sans)" }}>
              Clear all
            </button>
          </div>
        )}
      </div>

      {/* Table */}
      <div style={{ background: "var(--white)", border: "1px solid var(--line)", borderRadius: "var(--r3)", boxShadow: "var(--shadow)", overflow: "hidden" }}>

        {/* Head */}
        <div style={{ display: "grid", gridTemplateColumns: "52px 140px 110px 160px 170px 1fr", padding: "9px 16px", background: "var(--bg)", borderBottom: "1px solid var(--line2)" }}>
          {["#","Entity","Action","Performed by","Timestamp","Comment"].map((h) => (
            <span key={h} style={{ fontSize: 10, fontWeight: 500, color: "var(--hint)", textTransform: "uppercase", letterSpacing: ".05em" }}>{h}</span>
          ))}
        </div>

        {paginated.length === 0 ? (
          <div style={{ textAlign: "center", padding: "48px 16px" }}>
            <div style={{ fontSize: 28, opacity: .3, marginBottom: 10 }}>≡</div>
            <p style={{ fontSize: 13, color: "var(--muted)" }}>No audit logs found</p>
            {hasFilters && (
              <button onClick={clearFilters} style={{ fontSize: 12, color: "var(--orange)", background: "none", border: "none", cursor: "pointer", fontFamily: "var(--sans)", fontWeight: 500, marginTop: 6 }}>
                Clear filters
              </button>
            )}
          </div>
        ) : paginated.map((log) => {
          const aStyle = ACTION_STYLES[log.action] ?? { bg: "#f0ede8", color: "var(--hint)" };
          return (
            <div key={log.id}
              style={{ display: "grid", gridTemplateColumns: "52px 140px 110px 160px 170px 1fr", padding: "11px 16px", borderBottom: "1px solid var(--line2)", alignItems: "start", transition: "background .1s" }}
              onMouseEnter={(e) => (e.currentTarget.style.background = "var(--bg)")}
              onMouseLeave={(e) => (e.currentTarget.style.background = "transparent")}>

              <span style={{ fontSize: 11, color: "var(--hint)", fontFamily: "var(--mono)", paddingTop: 1 }}>#{log.id}</span>

              <div style={{ paddingTop: 1 }}>
                <span style={{ fontSize: 12, fontWeight: 500, color: ENTITY_COLORS[log.entityType] ?? "var(--text)" }}>
                  {log.entityType}
                </span>
                <span style={{ fontSize: 11, color: "var(--hint)", fontFamily: "var(--mono)", marginLeft: 4 }}>
                  #{log.entityId}
                </span>
              </div>

              <div>
                <span style={{ fontSize: 11, fontWeight: 500, padding: "3px 8px", borderRadius: 12, background: aStyle.bg, color: aStyle.color, display: "inline-block" }}>
                  {log.action}
                </span>
              </div>

              <span style={{ fontSize: 12, color: "var(--muted)", paddingTop: 1 }}>{log.performedBy}</span>

              <span style={{ fontSize: 11, color: "var(--hint)", paddingTop: 1 }}>
                {formatDate(log.timestamp)}
              </span>

              <span style={{ fontSize: 12, color: "var(--muted)", lineHeight: 1.5 }}>
                {log.comment || "—"}
              </span>
            </div>
          );
        })}

        {/* Pagination */}
        {totalPages > 1 && (
          <div style={{ padding: "12px 16px", borderTop: "1px solid var(--line2)", display: "flex", alignItems: "center", justifyContent: "space-between" }}>
            <span style={{ fontSize: 12, color: "var(--muted)" }}>
              {filtered.length} entries · page {page} of {totalPages}
            </span>
            <div style={{ display: "flex", gap: 6 }}>
              <button disabled={page === 1} onClick={() => setPage((p) => p - 1)}
                style={{ fontSize: 12, padding: "6px 12px", borderRadius: "var(--r)", border: "1px solid var(--line)", background: "var(--white)", color: "var(--muted)", cursor: page === 1 ? "not-allowed" : "pointer", opacity: page === 1 ? .4 : 1, fontFamily: "var(--sans)" }}>← Prev</button>

              {Array.from({ length: Math.min(5, totalPages) }, (_, i) => {
                const p = totalPages <= 5 ? i + 1 : page <= 3 ? i + 1 : page >= totalPages - 2 ? totalPages - 4 + i : page - 2 + i;
                return (
                  <button key={p} onClick={() => setPage(p)}
                    style={{ width: 32, height: 32, borderRadius: "var(--r)", border: `1px solid ${p === page ? "var(--orange)" : "var(--line)"}`, background: p === page ? "var(--orange)" : "var(--white)", color: p === page ? "#fff" : "var(--muted)", fontSize: 12, fontWeight: 500, cursor: "pointer", fontFamily: "var(--sans)" }}>
                    {p}
                  </button>
                );
              })}

              <button disabled={page === totalPages} onClick={() => setPage((p) => p + 1)}
                style={{ fontSize: 12, padding: "6px 12px", borderRadius: "var(--r)", border: "1px solid var(--line)", background: "var(--white)", color: "var(--muted)", cursor: page === totalPages ? "not-allowed" : "pointer", opacity: page === totalPages ? .4 : 1, fontFamily: "var(--sans)" }}>Next →</button>
            </div>
          </div>
        )}
      </div>
    </div>
  );
}
