import { useState, useEffect, useCallback } from "react";
import { getAuditLogs, type AuditLog } from "../../api/audit";
import { formatDate } from "../../utils/dates";
import toast from "react-hot-toast";

const ENTITY_TYPES = [
  "All",
  "User",
  "VNet",
  "Request",
  "PipelineRun",
  "DeletionRequest",
  "ProvisionedResource",
  "Project",
];

const ACTION_COLORS: Record<string, string> = {
  Created:      "bg-green-500/10 text-green-400 border border-green-500/20",
  Approved:     "bg-blue-500/10 text-blue-400 border border-blue-500/20",
  Rejected:     "bg-red-500/10 text-red-400 border border-red-500/20",
  Deleted:      "bg-zinc-500/10 text-zinc-500 border border-zinc-500/20",
  AdminDeleted: "bg-red-500/10 text-red-400 border border-red-500/20",
  Failed:       "bg-red-500/10 text-red-400 border border-red-500/20",
  Completed:    "bg-green-500/10 text-green-400 border border-green-500/20",
  Updated:      "bg-yellow-500/10 text-yellow-400 border border-yellow-500/20",
};

const ENTITY_COLORS: Record<string, string> = {
  User:                "text-purple-400",
  VNet:                "text-blue-400",
  Request:             "text-orange-400",
  PipelineRun:         "text-cyan-400",
  DeletionRequest:     "text-red-400",
  ProvisionedResource: "text-green-400",
  Project:             "text-yellow-400",
};

function ActionBadge({ action }: { action: string }) {
  const cls = ACTION_COLORS[action] ??
    "bg-zinc-500/10 text-zinc-400 border border-zinc-500/20";
  return (
    <span className={`inline-flex items-center font-mono text-[10px] px-2 py-0.5 rounded-full ${cls}`}>
      {action}
    </span>
  );
}

function EntityTag({ type, id }: { type: string; id: number }) {
  const color = ENTITY_COLORS[type] ?? "text-zinc-400";
  return (
    <span className={`font-mono text-xs ${color}`}>
      {type} <span className="text-zinc-600">#{id}</span>
    </span>
  );
}

export default function AuditLogsPage() {
  const [logs, setLogs]         = useState<AuditLog[]>([]);
  const [loading, setLoading]   = useState(true);
  const [error, setError]       = useState("");
  const [currentPage, setCurrentPage] = useState(1);
  const [totalPages, setTotalPages]   = useState(1);
  const [total, setTotal]             = useState(0);
  const PAGE_SIZE = 20;

  // Filters
  const [entityType, setEntityType] = useState("All");
  const [search, setSearch]         = useState("");
  const [fromDate, setFromDate]     = useState("");
  const [toDate, setToDate]         = useState("");

  const fetchLogs = useCallback(async (p = 1) => {
    setLoading(true);
    try {
      // eslint-disable-next-line @typescript-eslint/no-explicit-any
      const params: Record<string, any> = {
        page:     p,
        pageSize: PAGE_SIZE,
      };
      if (entityType !== "All") params.entityType = entityType;
      if (fromDate) params.from = fromDate;
      if (toDate)   params.to   = toDate;

      const res = await getAuditLogs(params);
      setLogs(res.logs);
      setCurrentPage(res.page);
      setTotalPages(res.totalPages);
      setTotal(res.total);
      setError("");
    } catch {
      setError("Failed to load audit logs.");
    } finally {
      setLoading(false);
    }
  }, [entityType, fromDate, toDate]);

  useEffect(() => {
    fetchLogs(1);
  }, [fetchLogs]);

  const handleRefresh = async () => {
    await fetchLogs(currentPage);
    toast.success("Audit logs refreshed.");
  };

  const handleApplyFilters = () => {
    fetchLogs(1);
  };

  const handleClearFilters = () => {
    setEntityType("All");
    setSearch("");
    setFromDate("");
    setToDate("");
  };

  // Client-side search (on already-loaded page)
  const filtered = logs.filter((log) => {
    if (!search) return true;
    const q = search.toLowerCase();
    return (
      log.entityType?.toLowerCase().includes(q) ||
      log.action?.toLowerCase().includes(q) ||
      (log.performedBy ?? "").toLowerCase().includes(q) ||
      (log.comments ?? "").toLowerCase().includes(q) ||
      String(log.entityId).includes(q)
    );
  });

  const hasActiveFilters = entityType !== "All" || search || fromDate || toDate;

  return (
    <div className="max-w-6xl mx-auto space-y-5">
      {/* Header */}
      <div className="flex items-center justify-between flex-wrap gap-3">
        <div>
          <h1 className="text-white font-mono font-bold text-xl tracking-tight">
            AUDIT LOGS
          </h1>
          <p className="text-zinc-500 text-xs font-mono mt-0.5">
            {total} total entries · page {currentPage} of {totalPages}
          </p>
        </div>
        <button
          onClick={handleRefresh}
          className="text-zinc-500 hover:text-white font-mono text-xs border border-[#2a2a2a] hover:border-zinc-500 px-3 py-1.5 rounded-lg transition-all"
        >
          ↺ REFRESH
        </button>
      </div>

      {/* Filters */}
      <div className="bg-[#111] border border-[#1e1e1e] rounded-xl p-4 space-y-3">
        <p className="text-[10px] font-mono text-zinc-600 tracking-widest">FILTERS</p>

        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-3">
          {/* Entity type */}
          <div className="relative">
            <select
              value={entityType}
              onChange={(e) => setEntityType(e.target.value)}
              className="w-full bg-[#0d0d0d] border border-[#2a2a2a] rounded-lg px-3 py-2 text-sm text-white font-mono focus:outline-none focus:border-[#ff7900] transition-colors appearance-none"
            >
              {ENTITY_TYPES.map((t) => (
                <option key={t} value={t}>{t}</option>
              ))}
            </select>
            <div className="pointer-events-none absolute right-3 top-1/2 -translate-y-1/2 text-zinc-600 text-xs">▾</div>
          </div>

          {/* Search */}
          <input
            value={search}
            onChange={(e) => setSearch(e.target.value)}
            placeholder="Search action, entity, user..."
            className="w-full bg-[#0d0d0d] border border-[#2a2a2a] rounded-lg px-3 py-2 text-sm text-white font-mono placeholder:text-zinc-700 focus:outline-none focus:border-[#ff7900] transition-colors"
          />

          {/* From date */}
          <input
            type="date"
            value={fromDate}
            onChange={(e) => setFromDate(e.target.value)}
            className="w-full bg-[#0d0d0d] border border-[#2a2a2a] rounded-lg px-3 py-2 text-sm text-white font-mono focus:outline-none focus:border-[#ff7900] transition-colors [color-scheme:dark]"
          />

          {/* To date */}
          <input
            type="date"
            value={toDate}
            onChange={(e) => setToDate(e.target.value)}
            className="w-full bg-[#0d0d0d] border border-[#2a2a2a] rounded-lg px-3 py-2 text-sm text-white font-mono focus:outline-none focus:border-[#ff7900] transition-colors [color-scheme:dark]"
          />
        </div>

        {/* Apply + Clear */}
        <div className="flex items-center gap-3 flex-wrap">
          <button
            onClick={handleApplyFilters}
            className="text-xs font-mono font-bold text-black bg-[#ff7900] hover:bg-[#e86e00] px-4 py-1.5 rounded-lg transition-all"
          >
            APPLY FILTERS
          </button>

          {hasActiveFilters && (
            <button
              onClick={handleClearFilters}
              className="text-xs font-mono text-zinc-500 hover:text-white border border-[#2a2a2a] hover:border-zinc-500 px-4 py-1.5 rounded-lg transition-all"
            >
              CLEAR ALL
            </button>
          )}

          {/* Active filter chips */}
          <div className="flex gap-1.5 flex-wrap">
            {entityType !== "All" && (
              <span className="text-[10px] font-mono text-[#ff7900] bg-[#ff7900]/10 border border-[#ff7900]/20 px-2 py-0.5 rounded-full">
                {entityType}
              </span>
            )}
            {fromDate && (
              <span className="text-[10px] font-mono text-[#ff7900] bg-[#ff7900]/10 border border-[#ff7900]/20 px-2 py-0.5 rounded-full">
                from {fromDate}
              </span>
            )}
            {toDate && (
              <span className="text-[10px] font-mono text-[#ff7900] bg-[#ff7900]/10 border border-[#ff7900]/20 px-2 py-0.5 rounded-full">
                to {toDate}
              </span>
            )}
          </div>
        </div>
      </div>

      {/* Table */}
      <div className="bg-[#111] border border-[#1e1e1e] rounded-xl overflow-hidden">
        {/* Header */}
        <div className="hidden lg:grid grid-cols-12 gap-3 px-4 py-2.5 bg-[#0a0a0a] border-b border-[#1e1e1e]">
          {[
            { label: "#",           span: "col-span-1" },
            { label: "ENTITY",      span: "col-span-2" },
            { label: "ACTION",      span: "col-span-1" },
            { label: "PERFORMED BY", span: "col-span-2" },
            { label: "TIMESTAMP",   span: "col-span-2" },
            { label: "COMMENTS",    span: "col-span-4" },
          ].map((col) => (
            <div key={col.label} className={`${col.span} text-[10px] font-mono text-zinc-600 tracking-widest`}>
              {col.label}
            </div>
          ))}
        </div>

        {loading ? (
          <div className="space-y-px">
            {[1,2,3,4,5,6,7,8].map((i) => (
              <div key={i} className="h-12 bg-[#0d0d0d] animate-pulse border-b border-[#1a1a1a]" />
            ))}
          </div>
        ) : error ? (
          <div className="text-center py-12">
            <p className="text-red-400 font-mono text-sm">{error}</p>
            <button
              onClick={() => fetchLogs(1)}
              className="text-[#ff7900] font-mono text-xs mt-2 hover:underline"
            >
              Try again
            </button>
          </div>
        ) : filtered.length === 0 ? (
          <div className="text-center py-16">
            <p className="text-zinc-500 font-mono text-sm">No audit logs found</p>
          </div>
        ) : (
          filtered.map((log, i) => (
            <div
              key={log.logId ?? i}
              className="border-b border-[#1a1a1a] last:border-0 hover:bg-[#0d0d0d] transition-colors"
            >
              {/* Desktop */}
              <div className="hidden lg:grid grid-cols-12 gap-3 px-4 py-3 items-start">
                <div className="col-span-1 text-zinc-600 font-mono text-xs pt-0.5">
                  #{log.logId}
                </div>
                <div className="col-span-2 pt-0.5">
                  <EntityTag type={log.entityType} id={log.entityId} />
                </div>
                <div className="col-span-1">
                  <ActionBadge action={log.action} />
                </div>
                <div className="col-span-2 font-mono text-xs text-zinc-400 pt-0.5 truncate">
                  {log.performedBy ?? "System"}
                </div>
                <div className="col-span-2 font-mono text-xs text-zinc-500 pt-0.5">
                  {formatDate(log.timestamp)}
                </div>
                <div className="col-span-4 font-mono text-xs text-zinc-600 leading-relaxed">
                  {log.comments || "—"}
                </div>
              </div>

              {/* Mobile */}
              <div className="lg:hidden px-4 py-3 space-y-2">
                <div className="flex items-center gap-2 flex-wrap">
                  <EntityTag type={log.entityType} id={log.entityId} />
                  <ActionBadge action={log.action} />
                </div>
                <div className="flex items-center gap-3 flex-wrap">
                  <span className="text-zinc-500 font-mono text-xs">
                    {log.performedBy ?? "System"}
                  </span>
                  <span className="text-zinc-600 font-mono text-xs">
                    {formatDate(log.timestamp)}
                  </span>
                </div>
                {log.comments && (
                  <p className="text-zinc-600 font-mono text-xs leading-relaxed">
                    {log.comments}
                  </p>
                )}
              </div>
            </div>
          ))
        )}
      </div>

      {/* Pagination */}
      {totalPages > 1 && (
        <div className="flex items-center justify-between">
          <span className="text-zinc-600 font-mono text-xs">
            {total} total · page {currentPage} of {totalPages}
            {search && ` · ${filtered.length} matching search`}
          </span>
          <div className="flex gap-2">
            <button
              onClick={() => fetchLogs(currentPage - 1)}
              disabled={currentPage === 1 || loading}
              className="text-xs font-mono text-zinc-400 hover:text-white border border-[#2a2a2a] hover:border-zinc-500 px-3 py-1.5 rounded-lg disabled:opacity-30 disabled:cursor-not-allowed transition-all"
            >
              ← PREV
            </button>

            {/* Page numbers */}
            <div className="flex gap-1">
              {Array.from({ length: Math.min(5, totalPages) }, (_, i) => {
                let p: number;
                if (totalPages <= 5) {
                  p = i + 1;
                } else if (currentPage <= 3) {
                  p = i + 1;
                } else if (currentPage >= totalPages - 2) {
                  p = totalPages - 4 + i;
                } else {
                  p = currentPage - 2 + i;
                }
                return (
                  <button
                    key={p}
                    onClick={() => fetchLogs(p)}
                    disabled={loading}
                    className={`text-xs font-mono px-3 py-1.5 rounded-lg border transition-all disabled:opacity-30 ${
                      p === currentPage
                        ? "bg-[#ff7900] border-[#ff7900] text-black font-bold"
                        : "border-[#2a2a2a] text-zinc-400 hover:text-white hover:border-zinc-500"
                    }`}
                  >
                    {p}
                  </button>
                );
              })}
            </div>

            <button
              onClick={() => fetchLogs(currentPage + 1)}
              disabled={currentPage === totalPages || loading}
              className="text-xs font-mono text-zinc-400 hover:text-white border border-[#2a2a2a] hover:border-zinc-500 px-3 py-1.5 rounded-lg disabled:opacity-30 disabled:cursor-not-allowed transition-all"
            >
              NEXT →
            </button>
          </div>
        </div>
      )}
    </div>
  );
}