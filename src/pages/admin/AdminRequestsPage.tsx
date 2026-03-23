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

  const [statusFilter, setStatusFilter]   = useState("All");
  const [search, setSearch]               = useState("");
  const [page, setPage]                   = useState(1);
  const [selectedId, setSelectedId]       = useState<number | null>(null);
  const PAGE_SIZE = 10;

  // ── Filter + search ───────────────────────────────────────────────────────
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
  const handleSearch = (v: string)       => { setSearch(v); setPage(1); };

  const handleRefresh = async () => {
    await refetch();
    toast.success("Requests refreshed.");
  };

  // ── Stats ─────────────────────────────────────────────────────────────────
  const counts = {
    pending:      requests.filter((r) => r.status === "Pending").length,
    provisioning: requests.filter((r) => r.status === "Provisioning").length,
    completed:    requests.filter((r) => r.status === "Completed").length,
    failed:       requests.filter((r) => r.status === "Failed").length,
  };

  return (
    <div className="max-w-6xl mx-auto space-y-5">
      {/* Header */}
      <div className="flex items-center justify-between flex-wrap gap-3">
        <div>
          <h1 className="text-white font-mono font-bold text-xl tracking-tight">REQUESTS</h1>
          <p className="text-zinc-500 text-xs font-mono mt-0.5">
            All provisioning requests · auto-refreshes every 15s · click a row for details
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
          { label: "PENDING",      value: counts.pending,      accent: counts.pending > 0      },
          { label: "PROVISIONING", value: counts.provisioning,  accent: counts.provisioning > 0 },
          { label: "COMPLETED",    value: counts.completed,     accent: false                   },
          { label: "FAILED",       value: counts.failed,        accent: counts.failed > 0       },
        ].map((s) => (
          <div key={s.label} className="bg-[#111] border border-[#1e1e1e] rounded-lg px-4 py-3 text-center">
            <div className={`text-2xl font-bold font-mono ${s.accent ? "text-[#ff7900]" : "text-white"}`}>
              {s.value}
            </div>
            <div className="text-[10px] font-mono text-zinc-600 mt-0.5 tracking-widest">{s.label}</div>
          </div>
        ))}
      </div>

      {/* Filter + search */}
      <div className="flex flex-col sm:flex-row gap-3">
        <div className="flex gap-1.5 flex-wrap">
          {STATUS_FILTERS.map((f) => (
            <button
              key={f}
              onClick={() => handleFilterChange(f)}
              className={`text-[10px] font-mono px-3 py-1.5 rounded-lg border transition-all ${
                statusFilter === f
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
          onChange={(e) => handleSearch(e.target.value)}
          placeholder="Search VNet, user, project..."
          className="sm:ml-auto w-full sm:w-64 bg-[#0d0d0d] border border-[#2a2a2a] rounded-lg px-3 py-1.5 text-sm text-white font-mono placeholder:text-zinc-700 focus:outline-none focus:border-[#ff7900] transition-colors"
        />
      </div>

      {/* Table */}
      <div className="bg-[#111] border border-[#1e1e1e] rounded-xl overflow-hidden">
        {/* Header */}
        <div className="hidden lg:grid grid-cols-12 gap-3 px-4 py-2.5 bg-[#0a0a0a] border-b border-[#1e1e1e]">
          {[
            { label: "#",         span: "col-span-1" },
            { label: "VNET NAME", span: "col-span-3" },
            { label: "USER",      span: "col-span-2" },
            { label: "PROJECT",   span: "col-span-2" },
            { label: "ENV",       span: "col-span-1" },
            { label: "STATUS",    span: "col-span-2" },
            { label: "SUBMITTED", span: "col-span-1" },
          ].map((col) => (
            <div key={col.label} className={`${col.span} text-[10px] font-mono text-zinc-600 tracking-widest`}>
              {col.label}
            </div>
          ))}
        </div>

        {/* Rows */}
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
            <p className="text-zinc-500 font-mono text-sm">No requests found</p>
            {(search || statusFilter !== "All") && (
              <button
                onClick={() => { setSearch(""); setStatusFilter("All"); }}
                className="text-[#ff7900] font-mono text-xs mt-2 hover:underline"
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
              className="border-b border-[#1a1a1a] last:border-0 hover:bg-[#141414] cursor-pointer transition-colors"
            >
              {/* Desktop row */}
              <div className="hidden lg:grid grid-cols-12 gap-3 px-4 py-3 items-center">
                <div className="col-span-1 text-zinc-600 font-mono text-xs">#{req.requestId}</div>
                <div className="col-span-3 font-mono text-xs text-white truncate" title={req.vnetName}>
                  {req.vnetName}
                </div>
                <div className="col-span-2 font-mono text-xs text-zinc-400 truncate">{req.userName}</div>
                <div className="col-span-2 font-mono text-xs text-zinc-400 truncate">{req.projectName}</div>
                <div className="col-span-1 font-mono text-xs text-zinc-400">{req.environment}</div>
                <div className="col-span-2">
                  <StatusBadge status={req.status} size="sm" />
                </div>
                <div className="col-span-1 font-mono text-xs text-zinc-600">
                  {formatDateShort(req.createdAt)}
                </div>
              </div>

              {/* Mobile row */}
              <div className="lg:hidden px-4 py-3 space-y-1.5">
                <div className="flex items-center justify-between gap-2 flex-wrap">
                  <span className="text-white font-mono text-xs font-semibold truncate">{req.vnetName}</span>
                  <StatusBadge status={req.status} size="sm" />
                </div>
                <div className="flex items-center gap-3 flex-wrap">
                  <span className="text-zinc-500 font-mono text-xs">#{req.requestId}</span>
                  <span className="text-zinc-500 font-mono text-xs">{req.userName}</span>
                  <span className="text-zinc-500 font-mono text-xs">{req.projectName}</span>
                  <span className="text-zinc-600 font-mono text-xs">{formatDateShort(req.createdAt)}</span>
                </div>
              </div>
            </div>
          ))
        )}
      </div>

      {/* Pagination */}
      {totalPages > 1 && (
        <div className="flex items-center justify-between">
          <span className="text-zinc-600 font-mono text-xs">
            {filtered.length} results · page {page} of {totalPages}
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

      {/* Detail modal */}
      <RequestDetailModal
        requestId={selectedId}
        onClose={() => setSelectedId(null)}
        onRefresh={refetch}
      />
    </div>
  );
}