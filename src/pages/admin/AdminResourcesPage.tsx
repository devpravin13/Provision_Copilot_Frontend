import { useState } from "react";
import toast from "react-hot-toast";
import StatusBadge from "../../components/common/StatusBadge";
import ConfirmModal from "../../components/common/ConfirmModal";
import { formatDate, formatDateShort, getExpiryDisplay } from "../../utils/dates";

/* ─── Mock data ─── */
const MOCK_RESOURCES = [
  { id: 1, name: "obi-apac-prod-vnet-001", project: "ERP Platform",     user: "alice.tan",  env: "Production",  ip: "10.40.0.0/22", tfState: "applied",  status: "Completed",    allocatedAt: "2026-03-10T12:00:00Z", expiryAt: "2026-09-10T12:00:00Z", isDeleted: false },
  { id: 2, name: "obi-emea-dev-vnet-002",  project: "Analytics Hub",    user: "reza.kumar", env: "Development", ip: "10.50.0.0/22", tfState: "applied",  status: "Provisioning", allocatedAt: null,                   expiryAt: null,                   isDeleted: false },
  { id: 3, name: "obi-apac-uat-vnet-003",  project: "HR Portal",        user: "alice.tan",  env: "UAT",         ip: "10.41.0.0/22", tfState: "applied",  status: "Completed",    allocatedAt: "2026-02-15T09:00:00Z", expiryAt: "2026-04-01T00:00:00Z", isDeleted: false },
  { id: 4, name: "obi-amer-prod-vnet-004", project: "Payment Gateway",  user: "reza.kumar", env: "Production",  ip: null,           tfState: null,       status: "Failed",       allocatedAt: null,                   expiryAt: null,                   isDeleted: false },
  { id: 5, name: "obi-apac-dev-vnet-005",  project: "ERP Platform",     user: "alice.tan",  env: "Development", ip: "10.42.0.0/22", tfState: "destroyed",status: "Deleted",      allocatedAt: "2026-01-20T08:00:00Z", expiryAt: null,                   isDeleted: true  },
];

const MOCK_DELETIONS = [
  { id: 1, resourceId: 3, name: "obi-apac-uat-vnet-003", requestedBy: "alice.tan", requestedAt: "2026-03-21T10:00:00Z", reason: "Project decommissioned" },
];

type Filter = "active" | "all" | "deleted";

export default function AdminResourcesPage() {
  const [resources, setResources] = useState(MOCK_RESOURCES);
  const [deletions, setDeletions] = useState(MOCK_DELETIONS);
  const [filter, setFilter]       = useState<Filter>("active");
  const [search, setSearch]       = useState("");
  const [page, setPage]           = useState(1);
  const PAGE_SIZE = 8;

  const [deleteModal, setDeleteModal]   = useState<{ open: boolean; id: number; name: string }>({ open: false, id: 0, name: "" });
  const [approveModal, setApproveModal] = useState<{ open: boolean; delId: number; name: string }>({ open: false, delId: 0, name: "" });
  const [rejectModal, setRejectModal]   = useState<{ open: boolean; delId: number; name: string }>({ open: false, delId: 0, name: "" });

  const filtered = resources.filter((r) => {
    if (filter === "active"  && r.isDeleted)  return false;
    if (filter === "deleted" && !r.isDeleted) return false;
    if (!search) return true;
    const q = search.toLowerCase();
    return r.name.toLowerCase().includes(q) || r.user.toLowerCase().includes(q) || (r.ip ?? "").toLowerCase().includes(q);
  });
  const totalPages = Math.ceil(filtered.length / PAGE_SIZE);
  const paginated  = filtered.slice((page - 1) * PAGE_SIZE, page * PAGE_SIZE);

  const stats = {
    active:   resources.filter((r) => !r.isDeleted).length,
    deleted:  resources.filter((r) => r.isDeleted).length,
    expiring: resources.filter((r) => {
      if (!r.expiryAt || r.isDeleted) return false;
      const d = Math.ceil((new Date(r.expiryAt).getTime() - Date.now()) / 86400000);
      return d >= 0 && d <= 30;
    }).length,
  };

  const handleDelete = (reason?: string) => {
    setResources((rs) => rs.map((r) => r.id === deleteModal.id ? { ...r, isDeleted: true, status: "Deleted" } : r));
    toast.success(`"${deleteModal.name}" deleted.`);
    setDeleteModal({ open: false, id: 0, name: "" });
  };

  const handleApproveDel = (comment?: string) => {
    setDeletions((ds) => ds.filter((d) => d.id !== approveModal.delId));
    setResources((rs) => rs.map((r) => r.id === deletions.find((d) => d.id === approveModal.delId)?.resourceId ? { ...r, isDeleted: true, status: "Deleted" } : r));
    toast.success(`Deletion approved for "${approveModal.name}".`);
    setApproveModal({ open: false, delId: 0, name: "" });
  };

  const handleRejectDel = (comment?: string) => {
    setDeletions((ds) => ds.filter((d) => d.id !== rejectModal.delId));
    toast.success(`Deletion rejected for "${rejectModal.name}".`);
    setRejectModal({ open: false, delId: 0, name: "" });
  };

  /* shared table cell style */
  const cell: React.CSSProperties = { fontSize: 12, color: "var(--muted)" };

  return (
    <div className="page-enter" style={{ display: "flex", flexDirection: "column", gap: 24 }}>

      {/* Header */}
      <div style={{ display: "flex", alignItems: "flex-start", justifyContent: "space-between", flexWrap: "wrap", gap: 12 }}>
        <div>
          <h1 style={{ fontSize: 22, fontWeight: 600, color: "var(--black)", letterSpacing: "-.02em", marginBottom: 3 }}>Resources</h1>
          <p style={{ fontSize: 13, color: "var(--muted)" }}>Provisioned VNet resources</p>
        </div>
        <button onClick={() => toast.success("Refreshed.")}
          style={{ fontSize: 12, fontWeight: 500, padding: "7px 14px", borderRadius: "var(--r)", border: "1px solid var(--line)", background: "var(--white)", color: "var(--muted)", cursor: "pointer", fontFamily: "var(--sans)", display: "flex", alignItems: "center", gap: 6 }}>
          ↺ Refresh
        </button>
      </div>

      {/* Stats */}
      <div style={{ display: "grid", gridTemplateColumns: "repeat(3, minmax(0,1fr))", gap: 10 }}>
        {[
          { label: "Active resources",       value: stats.active,   accent: false              },
          { label: "Expiring within 30 days", value: stats.expiring, accent: stats.expiring > 0 },
          { label: "Deleted",                value: stats.deleted,  accent: false              },
        ].map((s) => (
          <div key={s.label} style={{ background: s.accent ? "var(--orange-light)" : "var(--white)", border: `1px solid ${s.accent ? "var(--orange-mid)" : "var(--line)"}`, borderRadius: "var(--r2)", padding: "14px 18px", textAlign: "center", boxShadow: "var(--shadow)" }}>
            <div style={{ fontSize: 26, fontWeight: 600, fontFamily: "var(--mono)", color: s.accent ? "var(--orange-dark)" : "var(--black)", lineHeight: 1, marginBottom: 4 }}>{s.value}</div>
            <div style={{ fontSize: 11, color: s.accent ? "var(--orange-dark)" : "var(--muted)", opacity: s.accent ? .75 : 1 }}>{s.label}</div>
          </div>
        ))}
      </div>

      {/* Pending deletions */}
      {deletions.length > 0 && (
        <div style={{ background: "var(--white)", border: "1px solid var(--orange-mid)", borderRadius: "var(--r3)", overflow: "hidden", boxShadow: "var(--shadow)" }}>
          <div style={{ padding: "12px 18px", borderBottom: "1px solid var(--line2)", background: "var(--orange-light)" }}>
            <span style={{ fontSize: 13, fontWeight: 600, color: "var(--orange-dark)" }}>
              Pending deletion requests ({deletions.length})
            </span>
          </div>

          {/* del head */}
          <div style={{ display: "grid", gridTemplateColumns: "2fr 1fr 1fr 2fr 160px", padding: "9px 16px", background: "var(--bg)", borderBottom: "1px solid var(--line2)" }}>
            {["Resource","Requested by","Requested at","Reason","Actions"].map((h) => (
              <span key={h} style={{ fontSize: 10, fontWeight: 500, color: "var(--hint)", textTransform: "uppercase", letterSpacing: ".05em" }}>{h}</span>
            ))}
          </div>

          {deletions.map((del) => (
            <div key={del.id} style={{ display: "grid", gridTemplateColumns: "2fr 1fr 1fr 2fr 160px", padding: "11px 16px", borderBottom: "1px solid var(--line2)", alignItems: "center" }}
              onMouseEnter={(e) => (e.currentTarget.style.background = "var(--bg)")}
              onMouseLeave={(e) => (e.currentTarget.style.background = "transparent")}>
              <span style={{ fontSize: 13, fontWeight: 500, color: "var(--black)" }}>{del.name}</span>
              <span style={cell}>{del.requestedBy}</span>
              <span style={cell}>{formatDateShort(del.requestedAt)}</span>
              <span style={{ ...cell, overflow: "hidden", textOverflow: "ellipsis", whiteSpace: "nowrap" }} title={del.reason}>{del.reason || "—"}</span>
              <div style={{ display: "flex", gap: 6 }}>
                <button onClick={() => setApproveModal({ open: true, delId: del.id, name: del.name })}
                  style={{ fontSize: 11, fontWeight: 500, padding: "4px 10px", borderRadius: "var(--r)", border: "1px solid var(--green-border)", background: "var(--green-bg)", color: "var(--green)", cursor: "pointer", fontFamily: "var(--sans)" }}>
                  Approve
                </button>
                <button onClick={() => setRejectModal({ open: true, delId: del.id, name: del.name })}
                  style={{ fontSize: 11, fontWeight: 500, padding: "4px 10px", borderRadius: "var(--r)", border: "1px solid var(--red-border)", background: "var(--red-bg)", color: "var(--red)", cursor: "pointer", fontFamily: "var(--sans)" }}>
                  Reject
                </button>
              </div>
            </div>
          ))}
        </div>
      )}

      {/* Resources table */}
      <div style={{ background: "var(--white)", border: "1px solid var(--line)", borderRadius: "var(--r3)", boxShadow: "var(--shadow)", overflow: "hidden" }}>

        {/* Toolbar */}
        <div style={{ padding: "13px 16px", borderBottom: "1px solid var(--line2)", display: "flex", gap: 10, flexWrap: "wrap", alignItems: "center" }}>
          <div style={{ display: "flex", gap: 6 }}>
            {(["active","all","deleted"] as Filter[]).map((f) => (
              <button key={f} onClick={() => { setFilter(f); setPage(1); }}
                style={{ fontSize: 11, fontWeight: 500, padding: "5px 12px", borderRadius: 20, border: `1px solid ${filter === f ? "var(--orange)" : "var(--line)"}`, background: filter === f ? "var(--orange)" : "transparent", color: filter === f ? "#fff" : "var(--muted)", cursor: "pointer", transition: "all .12s", fontFamily: "var(--sans)", textTransform: "capitalize" }}>
                {f}
              </button>
            ))}
          </div>
          <div style={{ marginLeft: "auto", display: "flex", alignItems: "center", gap: 8, background: "var(--bg)", border: "1px solid var(--line)", borderRadius: "var(--r)", padding: "7px 12px" }}>
            <svg width="14" height="14" fill="none" stroke="currentColor" viewBox="0 0 24 24" style={{ color: "var(--hint)", flexShrink: 0 }}><path strokeLinecap="round" strokeLinejoin="round" strokeWidth={1.5} d="M21 21l-5.197-5.197m0 0A7.5 7.5 0 105.196 5.196a7.5 7.5 0 0010.607 10.607z" /></svg>
            <input value={search} onChange={(e) => { setSearch(e.target.value); setPage(1); }} placeholder="Search name, IP, user…"
              style={{ border: "none", background: "transparent", outline: "none", fontSize: 12, color: "var(--text)", fontFamily: "var(--sans)", width: 190 }} />
          </div>
        </div>

        {/* Head */}
        <div style={{ display: "grid", gridTemplateColumns: "1.5fr 1fr 72px 120px 110px 110px 80px", padding: "9px 16px", background: "var(--bg)", borderBottom: "1px solid var(--line2)" }}>
          {["Resource name","IP / CIDR","Env","Status","Allocated","Expiry","Action"].map((h) => (
            <span key={h} style={{ fontSize: 10, fontWeight: 500, color: "var(--hint)", textTransform: "uppercase", letterSpacing: ".05em" }}>{h}</span>
          ))}
        </div>

        {paginated.length === 0 ? (
          <div style={{ textAlign: "center", padding: "48px 16px" }}>
            <div style={{ fontSize: 28, opacity: .3, marginBottom: 10 }}>⊙</div>
            <p style={{ fontSize: 13, color: "var(--muted)" }}>No resources found</p>
          </div>
        ) : paginated.map((r) => {
          const expiry = getExpiryDisplay(r.expiryAt);
          const expiryColor = expiry.className?.includes("red") ? "var(--red)" : expiry.className?.includes("amber") ? "var(--amber)" : "var(--muted)";
          return (
            <div key={r.id}
              style={{ display: "grid", gridTemplateColumns: "1.5fr 1fr 72px 120px 110px 110px 80px", padding: "12px 16px", borderBottom: "1px solid var(--line2)", alignItems: "center", opacity: r.isDeleted ? .5 : 1, background: r.isDeleted ? "var(--bg)" : "transparent", transition: "background .1s" }}
              onMouseEnter={(e) => { if (!r.isDeleted) e.currentTarget.style.background = "var(--bg)"; }}
              onMouseLeave={(e) => { e.currentTarget.style.background = r.isDeleted ? "var(--bg)" : "transparent"; }}>
              <div>
                <div style={{ fontSize: 13, fontWeight: 500, color: "var(--black)" }}>{r.name}</div>
                <div style={{ fontSize: 11, color: "var(--hint)", marginTop: 1 }}>{r.project} · {r.user}</div>
              </div>
              <span style={{ fontSize: 12, fontFamily: "var(--mono)", color: "var(--muted)" }}>{r.ip || "—"}</span>
              <span style={{ fontSize: 11, padding: "2px 8px", borderRadius: 4, background: "var(--bg)", border: "1px solid var(--line)", color: "var(--muted)", fontFamily: "var(--mono)", display: "inline-block", width: "fit-content" }}>
                {r.env.slice(0,4).toUpperCase()}
              </span>
              <StatusBadge status={r.status} size="sm" />
              <span style={cell}>{r.allocatedAt ? formatDateShort(r.allocatedAt) : "—"}</span>
              <span style={{ fontSize: 12, color: expiryColor, fontWeight: expiryColor !== "var(--muted)" ? 500 : 400 }}>
                {r.expiryAt ? expiry.label : "No expiry"}
              </span>
              <div>
                {!r.isDeleted ? (
                  <button onClick={() => setDeleteModal({ open: true, id: r.id, name: r.name })}
                    style={{ fontSize: 11, fontWeight: 500, padding: "4px 10px", borderRadius: "var(--r)", border: "1px solid var(--red-border)", background: "var(--white)", color: "var(--red)", cursor: "pointer", fontFamily: "var(--sans)", transition: "background .12s" }}
                    onMouseEnter={(e) => (e.currentTarget.style.background = "var(--red-bg)")}
                    onMouseLeave={(e) => (e.currentTarget.style.background = "var(--white)")}>
                    Delete
                  </button>
                ) : <span style={{ fontSize: 11, color: "var(--hint)" }}>Deleted</span>}
              </div>
            </div>
          );
        })}

        {/* Pagination */}
        {totalPages > 1 && (
          <div style={{ padding: "12px 16px", borderTop: "1px solid var(--line2)", display: "flex", alignItems: "center", justifyContent: "space-between" }}>
            <span style={{ fontSize: 12, color: "var(--muted)" }}>{filtered.length} resources · page {page} of {totalPages}</span>
            <div style={{ display: "flex", gap: 6 }}>
              <button disabled={page === 1} onClick={() => setPage((p) => p - 1)}
                style={{ fontSize: 12, padding: "6px 12px", borderRadius: "var(--r)", border: "1px solid var(--line)", background: "var(--white)", color: "var(--muted)", cursor: page === 1 ? "not-allowed" : "pointer", opacity: page === 1 ? .4 : 1, fontFamily: "var(--sans)" }}>← Prev</button>
              <button disabled={page === totalPages} onClick={() => setPage((p) => p + 1)}
                style={{ fontSize: 12, padding: "6px 12px", borderRadius: "var(--r)", border: "1px solid var(--line)", background: "var(--white)", color: "var(--muted)", cursor: page === totalPages ? "not-allowed" : "pointer", opacity: page === totalPages ? .4 : 1, fontFamily: "var(--sans)" }}>Next →</button>
            </div>
          </div>
        )}
      </div>

      {/* Modals */}
      <ConfirmModal isOpen={deleteModal.open} title="Delete resource" danger withInput
        message={`Permanently delete "${deleteModal.name}"? The owner will be notified.`}
        confirmLabel="Delete resource" inputLabel="Reason (optional)" inputPlaceholder="e.g. Decommissioned as part of Q1 cleanup"
        onConfirm={handleDelete} onCancel={() => setDeleteModal({ open: false, id: 0, name: "" })} />

      <ConfirmModal isOpen={approveModal.open} title="Approve deletion request" withInput
        message={`Approve deletion of "${approveModal.name}"? The resource will be decommissioned.`}
        confirmLabel="Approve deletion" inputLabel="Comment (optional)" inputPlaceholder="e.g. Confirmed — resource decommissioned"
        onConfirm={handleApproveDel} onCancel={() => setApproveModal({ open: false, delId: 0, name: "" })} />

      <ConfirmModal isOpen={rejectModal.open} title="Reject deletion request" danger withInput
        message={`Reject the deletion request for "${rejectModal.name}"? The resource stays active.`}
        confirmLabel="Reject" inputLabel="Reason (optional)" inputPlaceholder="e.g. Resource still in use"
        onConfirm={handleRejectDel} onCancel={() => setRejectModal({ open: false, delId: 0, name: "" })} />
    </div>
  );
}
