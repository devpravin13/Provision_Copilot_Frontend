import { useState } from "react";
import toast from "react-hot-toast";
import { useResources } from "../../hooks/useResources";
import {
  adminDeleteResource,
  approveDeletion,
  rejectDeletion,
} from "../../api/resources";
import StatusBadge from "../../components/common/StatusBadge";
import ConfirmModal from "../../components/common/ConfirmModal";
import { formatDate, formatDateShort, getExpiryDisplay } from "../../utils/dates";

type ResourceFilter = "all" | "active" | "deleted";

export default function AdminResourcesPage() {
  const { resources, deletions, loading, error, refetch } = useResources();

  const [resourceFilter, setResourceFilter] = useState<ResourceFilter>("active");
  const [search, setSearch]                 = useState("");
  const [page, setPage]                     = useState(1);
  const PAGE_SIZE = 10;

  // Delete modal
  const [deleteModal, setDeleteModal] = useState<{
    open: boolean; resourceId: number; resourceName: string;
  }>({ open: false, resourceId: 0, resourceName: "" });

  // Approve deletion modal
  const [approveModal, setApproveModal] = useState<{
    open: boolean; deletionId: number; resourceName: string;
  }>({ open: false, deletionId: 0, resourceName: "" });

  // Reject deletion modal
  const [rejectModal, setRejectModal] = useState<{
    open: boolean; deletionId: number; resourceName: string;
  }>({ open: false, deletionId: 0, resourceName: "" });

  // ── Filtered resources ────────────────────────────────────────────────────
  const filtered = resources.filter((r) => {
    const matchFilter =
      resourceFilter === "all"     ? true :
      resourceFilter === "active"  ? !r.isDeleted :
      resourceFilter === "deleted" ? r.isDeleted : true;
    const q = search.toLowerCase();
    const matchSearch =
      !q ||
      r.resourceName.toLowerCase().includes(q) ||
      r.userName.toLowerCase().includes(q) ||
      r.projectName.toLowerCase().includes(q) ||
      r.ipAddress.toLowerCase().includes(q);
    return matchFilter && matchSearch;
  });

  const totalPages = Math.ceil(filtered.length / PAGE_SIZE);
  const paginated  = filtered.slice((page - 1) * PAGE_SIZE, page * PAGE_SIZE);

  const handleFilterChange = (f: ResourceFilter) => {
    setResourceFilter(f);
    setPage(1);
  };

  const handleRefresh = async () => {
    await refetch();
    toast.success("Resources refreshed.");
  };

  // ── Stats ─────────────────────────────────────────────────────────────────
  const activeCount  = resources.filter((r) => !r.isDeleted).length;
  const deletedCount = resources.filter((r) => r.isDeleted).length;
  const expiringCount = resources.filter((r) => {
    if (!r.expiryAt || r.isDeleted) return false;
    const days = Math.ceil(
      (new Date(r.expiryAt).getTime() - Date.now()) / 86_400_000
    );
    return days >= 0 && days <= 7;
  }).length;

  // ── Handlers ──────────────────────────────────────────────────────────────
  const handleDelete = async (reason?: string) => {
    try {
      await adminDeleteResource(deleteModal.resourceId, reason);
      toast.success(`"${deleteModal.resourceName}" deleted.`);
      setDeleteModal({ open: false, resourceId: 0, resourceName: "" });
      refetch();
    } catch {
      toast.error("Failed to delete resource.");
    }
  };

  const handleApproveDeletion = async (comment?: string) => {
    try {
      await approveDeletion(approveModal.deletionId, comment);
      toast.success(`Deletion approved for "${approveModal.resourceName}".`);
      setApproveModal({ open: false, deletionId: 0, resourceName: "" });
      refetch();
    } catch {
      toast.error("Failed to approve deletion.");
    }
  };

  const handleRejectDeletion = async (comment?: string) => {
    try {
      await rejectDeletion(rejectModal.deletionId, comment);
      toast.success(`Deletion rejected for "${rejectModal.resourceName}".`);
      setRejectModal({ open: false, deletionId: 0, resourceName: "" });
      refetch();
    } catch {
      toast.error("Failed to reject deletion.");
    }
  };

  // ─────────────────────────────────────────────────────────────────────────
  return (
    <div className="max-w-6xl mx-auto space-y-5">
      {/* Header */}
      <div className="flex items-center justify-between flex-wrap gap-3">
        <div>
          <h1 className="text-white font-mono font-bold text-xl tracking-tight">
            RESOURCES
          </h1>
          <p className="text-zinc-500 text-xs font-mono mt-0.5">
            Provisioned resources · auto-refreshes every 15s
          </p>
        </div>
        <button
          onClick={handleRefresh}
          className="text-zinc-500 hover:text-white font-mono text-xs border border-[#2a2a2a] hover:border-zinc-500 px-3 py-1.5 rounded-lg transition-all"
        >
          ↺ REFRESH
        </button>
      </div>

      {/* Stats */}
      <div className="grid grid-cols-2 sm:grid-cols-4 gap-3">
        {[
          { label: "ACTIVE RESOURCES",  value: activeCount,          accent: false                  },
          { label: "DELETED",           value: deletedCount,          accent: false                  },
          { label: "EXPIRING ≤7 DAYS",  value: expiringCount,         accent: expiringCount > 0      },
          { label: "PENDING DELETIONS", value: deletions.length,      accent: deletions.length > 0   },
        ].map((s) => (
          <div key={s.label} className="bg-[#111] border border-[#1e1e1e] rounded-lg px-4 py-3 text-center">
            <div className={`text-2xl font-bold font-mono ${s.accent ? "text-[#ff7900]" : "text-white"}`}>
              {s.value}
            </div>
            <div className="text-[10px] font-mono text-zinc-600 mt-0.5 tracking-widest">{s.label}</div>
          </div>
        ))}
      </div>

      {/* ── PENDING DELETIONS ── */}
      {deletions.length > 0 && (
        <div className="bg-[#111] border border-[#ff7900]/20 rounded-xl overflow-hidden">
          <div className="flex items-center justify-between px-4 py-3 border-b border-[#1e1e1e]">
            <span className="text-[11px] font-mono text-[#ff7900] tracking-widest font-semibold">
              PENDING DELETION REQUESTS ({deletions.length})
            </span>
          </div>

          {/* Deletion table header */}
          <div className="hidden sm:grid grid-cols-12 gap-3 px-4 py-2 bg-[#0a0a0a] border-b border-[#1e1e1e]">
            {[
              { label: "RESOURCE",     span: "col-span-4" },
              { label: "REQUESTED BY", span: "col-span-2" },
              { label: "REQUESTED AT", span: "col-span-2" },
              { label: "REASON",       span: "col-span-2" },
              { label: "ACTIONS",      span: "col-span-2" },
            ].map((col) => (
              <div key={col.label} className={`${col.span} text-[10px] font-mono text-zinc-600 tracking-widest`}>
                {col.label}
              </div>
            ))}
          </div>

          {deletions.map((del) => (
            <div
              key={del.deletionId}
              className="border-b border-[#1a1a1a] last:border-0 hover:bg-[#0d0d0d] transition-colors"
            >
              {/* Desktop */}
              <div className="hidden sm:grid grid-cols-12 gap-3 px-4 py-3 items-center">
                <div className="col-span-4 font-mono text-xs text-white truncate" title={del.resourceName}>
                  {del.resourceName}
                </div>
                <div className="col-span-2 font-mono text-xs text-zinc-400">{del.requestedBy}</div>
                <div className="col-span-2 font-mono text-xs text-zinc-500">{formatDateShort(del.requestedAt)}</div>
                <div className="col-span-2 font-mono text-xs text-zinc-500 truncate" title={del.reason ?? ""}>
                  {del.reason || "—"}
                </div>
                <div className="col-span-2 flex gap-1.5">
                  <button
                    onClick={() => setApproveModal({ open: true, deletionId: del.deletionId, resourceName: del.resourceName })}
                    className="text-[9px] font-mono font-bold text-green-400 hover:text-green-300 border border-green-500/20 hover:border-green-500/40 px-2 py-1 rounded transition-all"
                  >
                    ✓ APPROVE
                  </button>
                  <button
                    onClick={() => setRejectModal({ open: true, deletionId: del.deletionId, resourceName: del.resourceName })}
                    className="text-[9px] font-mono font-bold text-red-400 hover:text-red-300 border border-red-500/20 hover:border-red-500/40 px-2 py-1 rounded transition-all"
                  >
                    ✕ REJECT
                  </button>
                </div>
              </div>

              {/* Mobile */}
              <div className="sm:hidden px-4 py-3 space-y-2">
                <div className="flex items-center justify-between gap-2">
                  <span className="text-white font-mono text-xs font-semibold truncate">{del.resourceName}</span>
                  <StatusBadge status={del.status} size="sm" />
                </div>
                <div className="text-zinc-500 font-mono text-xs">
                  {del.requestedBy} · {formatDateShort(del.requestedAt)}
                </div>
                {del.reason && (
                  <div className="text-zinc-600 font-mono text-xs">{del.reason}</div>
                )}
                <div className="flex gap-2 pt-1">
                  <button
                    onClick={() => setApproveModal({ open: true, deletionId: del.deletionId, resourceName: del.resourceName })}
                    className="text-[10px] font-mono font-bold text-green-400 border border-green-500/20 px-3 py-1 rounded transition-all"
                  >
                    ✓ APPROVE
                  </button>
                  <button
                    onClick={() => setRejectModal({ open: true, deletionId: del.deletionId, resourceName: del.resourceName })}
                    className="text-[10px] font-mono font-bold text-red-400 border border-red-500/20 px-3 py-1 rounded transition-all"
                  >
                    ✕ REJECT
                  </button>
                </div>
              </div>
            </div>
          ))}
        </div>
      )}

      {/* ── RESOURCES TABLE ── */}
      <div>
        {/* Filter + search */}
        <div className="flex flex-col sm:flex-row gap-3 mb-3">
          <div className="flex gap-1.5">
            {(["active", "all", "deleted"] as ResourceFilter[]).map((f) => (
              <button
                key={f}
                onClick={() => handleFilterChange(f)}
                className={`text-[10px] font-mono px-3 py-1.5 rounded-lg border transition-all ${
                  resourceFilter === f
                    ? "bg-[#ff7900] border-[#ff7900] text-black font-bold"
                    : "border-[#2a2a2a] text-zinc-500 hover:text-white hover:border-zinc-500"
                }`}
              >
                {f.toUpperCase()}
              </button>
            ))}
          </div>
          <input
            value={search}
            onChange={(e) => { setSearch(e.target.value); setPage(1); }}
            placeholder="Search resource, user, IP..."
            className="sm:ml-auto w-full sm:w-64 bg-[#0d0d0d] border border-[#2a2a2a] rounded-lg px-3 py-1.5 text-sm text-white font-mono placeholder:text-zinc-700 focus:outline-none focus:border-[#ff7900] transition-colors"
          />
        </div>

        {/* Table */}
        <div className="bg-[#111] border border-[#1e1e1e] rounded-xl overflow-hidden">
          {/* Header */}
          <div className="hidden xl:grid grid-cols-12 gap-3 px-4 py-2.5 bg-[#0a0a0a] border-b border-[#1e1e1e]">
            {[
              { label: "RESOURCE NAME", span: "col-span-3" },
              { label: "USER",          span: "col-span-1" },
              { label: "ENV",           span: "col-span-1" },
              { label: "IP / CIDR",     span: "col-span-2" },
              { label: "TF STATE",      span: "col-span-1" },
              { label: "STATUS",        span: "col-span-1" },
              { label: "ALLOCATED",     span: "col-span-1" },
              { label: "EXPIRY",        span: "col-span-1" },
              { label: "ACTION",        span: "col-span-1" },
            ].map((col) => (
              <div key={col.label} className={`${col.span} text-[10px] font-mono text-zinc-600 tracking-widest`}>
                {col.label}
              </div>
            ))}
          </div>

          {loading ? (
            <div className="space-y-px">
              {[1, 2, 3, 4, 5].map((i) => (
                <div key={i} className="h-14 bg-[#0d0d0d] animate-pulse border-b border-[#1a1a1a]" />
              ))}
            </div>
          ) : error ? (
            <div className="text-center py-12">
              <p className="text-red-400 font-mono text-sm">{error}</p>
              <button onClick={refetch} className="text-[#ff7900] font-mono text-xs mt-2 hover:underline">
                Try again
              </button>
            </div>
          ) : paginated.length === 0 ? (
            <div className="text-center py-16">
              <p className="text-zinc-500 font-mono text-sm">No resources found</p>
              {search && (
                <button
                  onClick={() => setSearch("")}
                  className="text-[#ff7900] font-mono text-xs mt-2 hover:underline"
                >
                  Clear search
                </button>
              )}
            </div>
          ) : (
            paginated.map((r) => {
              const expiry = getExpiryDisplay(r.expiryAt);
              const isExpiringSoon = !r.isDeleted && r.expiryAt && (() => {
                const days = Math.ceil(
                  (new Date(r.expiryAt!).getTime() - Date.now()) / 86_400_000
                );
                return days >= 0 && days <= 7;
              })();

              return (
                <div
                  key={r.resourceId}
                  className={`border-b border-[#1a1a1a] last:border-0 transition-colors ${
                    r.isDeleted
                      ? "opacity-50 bg-[#0a0a0a]"
                      : isExpiringSoon
                      ? "bg-red-500/3 hover:bg-red-500/5"
                      : "hover:bg-[#0d0d0d]"
                  }`}
                >
                  {/* Desktop row */}
                  <div className="hidden xl:grid grid-cols-12 gap-3 px-4 py-3 items-center">
                    <div className="col-span-3 min-w-0">
                      <div className="font-mono text-xs text-white truncate" title={r.resourceName}>
                        {r.resourceName}
                      </div>
                      <div className="font-mono text-[10px] text-zinc-600 mt-0.5">
                        {r.projectName}
                      </div>
                    </div>
                    <div className="col-span-1 font-mono text-xs text-zinc-400 truncate">
                      {r.userName}
                    </div>
                    <div className="col-span-1 font-mono text-xs text-zinc-400">
                      {r.environment}
                    </div>
                    <div className="col-span-2 font-mono text-xs text-zinc-300">
                      {r.ipAddress}
                    </div>
                    <div className="col-span-1 font-mono text-xs text-zinc-500">
                      {r.tfState ?? "—"}
                    </div>
                    <div className="col-span-1">
                      <StatusBadge status={r.requestStatus} size="sm" />
                    </div>
                    <div className="col-span-1 font-mono text-xs text-zinc-600">
                      {formatDateShort(r.allocatedAt)}
                    </div>
                    <div className={`col-span-1 font-mono text-xs ${expiry.className}`}>
                      {expiry.label}
                    </div>
                    <div className="col-span-1">
                      {!r.isDeleted ? (
                        <button
                          onClick={() => setDeleteModal({
                            open: true,
                            resourceId: r.resourceId,
                            resourceName: r.resourceName,
                          })}
                          className="text-[9px] font-mono font-bold text-red-400 hover:text-red-300 border border-red-500/20 hover:border-red-500/40 px-2 py-1 rounded transition-all whitespace-nowrap"
                        >
                          DELETE
                        </button>
                      ) : (
                        <span className="text-[10px] font-mono text-zinc-700">deleted</span>
                      )}
                    </div>
                  </div>

                  {/* Mobile / tablet row */}
                  <div className="xl:hidden px-4 py-3 space-y-2">
                    <div className="flex items-center justify-between gap-2 flex-wrap">
                      <div className="min-w-0">
                        <div className="text-white font-mono text-xs font-semibold truncate">
                          {r.resourceName}
                        </div>
                        <div className="text-zinc-600 font-mono text-[10px] mt-0.5">
                          {r.projectName} · {r.userName}
                        </div>
                      </div>
                      <StatusBadge status={r.requestStatus} size="sm" />
                    </div>
                    <div className="flex items-center gap-3 flex-wrap">
                      <span className="text-zinc-400 font-mono text-xs">{r.ipAddress}</span>
                      <span className="text-zinc-500 font-mono text-xs">{r.environment}</span>
                      <span className="text-zinc-600 font-mono text-xs">{formatDateShort(r.allocatedAt)}</span>
                      <span className={`font-mono text-xs ${expiry.className}`}>{expiry.label}</span>
                    </div>
                    {!r.isDeleted && (
                      <button
                        onClick={() => setDeleteModal({
                          open: true,
                          resourceId: r.resourceId,
                          resourceName: r.resourceName,
                        })}
                        className="text-[10px] font-mono font-bold text-red-400 border border-red-500/20 px-3 py-1 rounded transition-all"
                      >
                        DELETE NOW
                      </button>
                    )}
                  </div>
                </div>
              );
            })
          )}
        </div>

        {/* Pagination */}
        {totalPages > 1 && (
          <div className="flex items-center justify-between mt-4">
            <span className="text-zinc-600 font-mono text-xs">
              {filtered.length} resources · page {page} of {totalPages}
            </span>
            <div className="flex gap-2">
              <button
                onClick={() => setPage((p) => Math.max(1, p - 1))}
                disabled={page === 1}
                className="text-xs font-mono text-zinc-400 hover:text-white border border-[#2a2a2a] hover:border-zinc-500 px-3 py-1.5 rounded-lg disabled:opacity-30 disabled:cursor-not-allowed transition-all"
              >
                ← PREV
              </button>
              <button
                onClick={() => setPage((p) => Math.min(totalPages, p + 1))}
                disabled={page === totalPages}
                className="text-xs font-mono text-zinc-400 hover:text-white border border-[#2a2a2a] hover:border-zinc-500 px-3 py-1.5 rounded-lg disabled:opacity-30 disabled:cursor-not-allowed transition-all"
              >
                NEXT →
              </button>
            </div>
          </div>
        )}
      </div>

      {/* ── Modals ── */}
      <ConfirmModal
        isOpen={deleteModal.open}
        title="Delete Resource"
        message={`Permanently delete "${deleteModal.resourceName}"? This will soft-delete the resource and notify the owner by email.`}
        confirmLabel="Delete"
        danger
        withInput
        inputLabel="Reason (optional)"
        inputPlaceholder="e.g. Decommissioned as part of Q1 cleanup"
        onConfirm={handleDelete}
        onCancel={() => setDeleteModal({ open: false, resourceId: 0, resourceName: "" })}
      />

      <ConfirmModal
        isOpen={approveModal.open}
        title="Approve Deletion Request"
        message={`Approve the deletion request for "${approveModal.resourceName}"? The resource will be decommissioned and the user notified.`}
        confirmLabel="Approve Deletion"
        withInput
        inputLabel="Comment (optional)"
        inputPlaceholder="e.g. Confirmed — resource decommissioned"
        onConfirm={handleApproveDeletion}
        onCancel={() => setApproveModal({ open: false, deletionId: 0, resourceName: "" })}
      />

      <ConfirmModal
        isOpen={rejectModal.open}
        title="Reject Deletion Request"
        message={`Reject the deletion request for "${rejectModal.resourceName}"? The resource will remain active and the user will be notified.`}
        confirmLabel="Reject"
        danger
        withInput
        inputLabel="Reason (optional)"
        inputPlaceholder="e.g. Resource still in use by another team"
        onConfirm={handleRejectDeletion}
        onCancel={() => setRejectModal({ open: false, deletionId: 0, resourceName: "" })}
      />
    </div>
  );
}