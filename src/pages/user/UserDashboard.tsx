import { useState, useEffect, useCallback } from "react";
import { Link } from "react-router-dom";
import toast from "react-hot-toast";
import { getMySummary, deleteProject, type ProjectSummary, type RequestSummary } from "../../api/projects";
import { getRequestStatus } from "../../api/requests";
import { requestDeletion } from "../../api/deletion";
import { usePolling } from "../../hooks/usePolling";
import StatusBadge from "../../components/common/StatusBadge";
import ConfirmModal from "../../components/common/ConfirmModal";
import { formatDateShort, formatDate, getExpiryDisplay } from "../../utils/dates";

// Completed is NOT terminal — keeps polling to catch Deleted transition
const TERMINAL = ["Failed", "Rejected", "Deleted"];

// ─── Request Card ─────────────────────────────────────────────────────────────
function RequestCard({
  req,
  onRequestDeletion,
}: {
  req: RequestSummary;
  onRequestDeletion: (resourceId: number, vnetName: string) => void;
}) {
  const [liveStatus, setLiveStatus]   = useState(req.status);
  const [liveHistory, setLiveHistory] = useState(req.statusHistory ?? []);
  const [livePipeline, setLivePipeline] = useState(req.pipelineRun);
  const [historyOpen, setHistoryOpen] = useState(false);

  // Sync from parent summary poll
  useEffect(() => {
    setLiveStatus(req.status);
  }, [req.status]);

  useEffect(() => {
    setLiveHistory(req.statusHistory ?? []);
  }, [req.statusHistory]);

  useEffect(() => {
    setLivePipeline(req.pipelineRun);
  }, [req.pipelineRun]);

  const isTerminal = TERMINAL.includes(liveStatus);

  const pollStatus = useCallback(async () => {
    try {
      const data = await getRequestStatus(req.requestId);
      setLiveStatus(data.status);
      setLiveHistory(data.statusHistory ?? []);
      if (data.githubRunId) {
        setLivePipeline((p) =>
          p
            ? { ...p, githubRunId: data.githubRunId, status: data.pipelineStatus ?? p.status }
            : null
        );
      }
    } catch {
      // silently ignore polling errors
    }
  }, [req.requestId]);

  usePolling(pollStatus, 6_000, !isTerminal);

  const expiry = getExpiryDisplay(req.provisionedInfo?.expiryAt);
  const githubUrl = livePipeline?.githubRunId
    ? `https://github.com/OBI-International-Integrator/Provisioning_Pilot/actions/runs/${livePipeline.githubRunId}`
    : null;

  return (
    <div className="bg-[#0f0f0f] border border-[#1e1e1e] rounded-lg p-4 hover:border-[#2a2a2a] transition-colors">
      {/* Header row */}
      <div className="flex items-start justify-between gap-3 flex-wrap">
        <div className="min-w-0">
          <div className="flex items-center gap-2 flex-wrap">
            <span className="text-white font-mono font-semibold text-sm truncate">
              {req.vnetName}
            </span>
            <StatusBadge status={liveStatus} />
          </div>
          <div className="flex items-center gap-3 mt-1 flex-wrap">
            <span className="text-zinc-500 text-xs font-mono">
              ENV: <span className="text-zinc-300">{req.environment?.toUpperCase() ?? "—"}</span>
            </span>
            <span className="text-zinc-500 text-xs font-mono">
              REQ #{req.requestId}
            </span>
            <span className="text-zinc-500 text-xs font-mono">
              {formatDateShort(req.createdAt)}
            </span>
          </div>
        </div>

        {/* Deletion button — only if Completed and not deleted */}
        {liveStatus === "Completed" &&
          req.provisionedInfo &&
          !req.provisionedInfo.isDeleted &&
          !req.provisionedInfo.deletionStatus && (
            <button
              onClick={() => onRequestDeletion(req.provisionedInfo!.resourceId, req.vnetName)}
              className="text-[10px] font-mono text-red-400 hover:text-red-300 border border-red-500/20 hover:border-red-500/40 px-2.5 py-1 rounded transition-all flex-shrink-0"
            >
              REQUEST DELETION
            </button>
          )}

        {/* Pending deletion badge */}
        {req.provisionedInfo?.deletionStatus === "Pending" && (
          <span className="text-[10px] font-mono text-orange-400 border border-orange-500/20 px-2.5 py-1 rounded flex-shrink-0">
            DELETION PENDING
          </span>
        )}
      </div>

      {/* Provisioned info */}
      {req.provisionedInfo && (
        <div className="mt-3 grid grid-cols-2 sm:grid-cols-4 gap-2">
          <div className="bg-[#0a0a0a] rounded px-2.5 py-1.5">
            <div className="text-[10px] font-mono text-zinc-600 mb-0.5">IP / CIDR</div>
            <div className="text-xs font-mono text-zinc-300">
              {req.provisionedInfo.ipAddress || "—"}
            </div>
          </div>
          <div className="bg-[#0a0a0a] rounded px-2.5 py-1.5">
            <div className="text-[10px] font-mono text-zinc-600 mb-0.5">ALLOCATED</div>
            <div className="text-xs font-mono text-zinc-300">
              {formatDateShort(req.provisionedInfo.allocatedAt)}
            </div>
          </div>
          <div className="bg-[#0a0a0a] rounded px-2.5 py-1.5">
            <div className="text-[10px] font-mono text-zinc-600 mb-0.5">EXPIRY</div>
            <div className={`text-xs font-mono ${expiry.className}`}>
              {expiry.label}
            </div>
          </div>
          <div className="bg-[#0a0a0a] rounded px-2.5 py-1.5">
            <div className="text-[10px] font-mono text-zinc-600 mb-0.5">PIPELINE</div>
            <div className="text-xs font-mono">
              {githubUrl ? (
                <a href={githubUrl} target="_blank" rel="noopener noreferrer" className="text-[#ff7900] hover:underline">
                  {livePipeline?.status ?? "View"}
                </a>
              ) : (
                <span className="text-zinc-500">—</span>
              )}
            </div>
          </div>
        </div>
      )}

      {/* Status timeline toggle */}
      {liveHistory.length > 0 && (
        <div className="mt-3">
          <button
            onClick={() => setHistoryOpen(!historyOpen)}
            className="text-[10px] font-mono text-zinc-600 hover:text-zinc-400 transition-colors flex items-center gap-1"
          >
            <span>{historyOpen ? "▼" : "▶"}</span>
            STATUS TIMELINE ({liveHistory.length} events)
          </button>

          {historyOpen && (
            <div className="mt-2 space-y-1.5 pl-2 border-l border-[#2a2a2a]">
              {liveHistory.map((h, i) => (
                <div key={i} className="flex items-center gap-3">
                  <StatusBadge status={h.status} size="sm" />
                  <span className="text-zinc-500 text-[10px] font-mono">
                    {formatDate(h.changedAt)}
                  </span>
                  {h.changedBy && (
                    <span className="text-zinc-600 text-[10px] font-mono">
                      · {h.changedBy}
                    </span>
                  )}
                </div>
              ))}
            </div>
          )}
        </div>
      )}
    </div>
  );
}

// ─── Project Card ─────────────────────────────────────────────────────────────
function ProjectCard({
  project,
  onDelete,
  onRequestDeletion,
}: {
  project: ProjectSummary;
  onDelete: (projectId: number, name: string) => void;
  onRequestDeletion: (resourceId: number, vnetName: string) => void;
}) {
  const [open, setOpen] = useState(true);
  const requests   = project.requests ?? [];
  const canDelete  = requests.length === 0;

  return (
    <div className="border border-[#1e1e1e] rounded-xl overflow-hidden">
      {/* Project header */}
      <div
        className="flex items-center justify-between px-4 py-3 bg-[#111] cursor-pointer hover:bg-[#141414] transition-colors"
        onClick={() => setOpen(!open)}
      >
        <div className="flex items-center gap-3">
          <span className="text-[#ff7900] font-mono text-xs">{open ? "▼" : "▶"}</span>
          <span className="text-white font-mono font-semibold text-sm">
            {project.projectName}
          </span>
          <span className="text-zinc-600 text-[10px] font-mono bg-[#0a0a0a] border border-[#1e1e1e] px-2 py-0.5 rounded-full">
            {requests.length} VNet{requests.length !== 1 ? "s" : ""}
          </span>
        </div>

        <div className="flex items-center gap-2">
          <span className="text-zinc-600 text-[10px] font-mono hidden sm:block">
            {formatDateShort(project.createdAt)}
          </span>
          {canDelete && (
            <button
              onClick={(e) => {
                e.stopPropagation();
                onDelete(project.projectId, project.projectName);
              }}
              className="text-[10px] font-mono text-zinc-600 hover:text-red-400 border border-[#2a2a2a] hover:border-red-500/30 px-2 py-0.5 rounded transition-all"
            >
              DELETE
            </button>
          )}
        </div>
      </div>

      {/* Requests */}
      {open && (
        <div className="p-3 space-y-2 bg-[#0a0a0a]">
          {requests.length === 0 ? (
            <div className="text-center py-6">
              <p className="text-zinc-600 text-xs font-mono">
                No VNets in this project yet.
              </p>
              <Link
                to="/dashboard/new-request"
                className="text-[#ff7900] text-xs font-mono hover:underline mt-1 inline-block"
              >
                + Submit a request
              </Link>
            </div>
          ) : (
            requests.map((req) => (
              <RequestCard
                key={req.requestId}
                req={req}
                onRequestDeletion={onRequestDeletion}
              />
            ))
          )}
        </div>
      )}
    </div>
  );
}

// ─── Main Dashboard ───────────────────────────────────────────────────────────
export default function UserDashboard() {
  const [projects, setProjects] = useState<ProjectSummary[]>([]);
  const [loading, setLoading]   = useState(true);

  const [deleteModal, setDeleteModal] = useState<{
    open: boolean; projectId: number; name: string;
  }>({ open: false, projectId: 0, name: "" });

  const [deletionModal, setDeletionModal] = useState<{
    open: boolean; resourceId: number; vnetName: string;
  }>({ open: false, resourceId: 0, vnetName: "" });

  const fetchProjects = useCallback(async () => {
    try {
      const data = await getMySummary();
      setProjects(Array.isArray(data) ? data : []);
    } catch {
      // silently ignore on poll
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    fetchProjects();
  }, [fetchProjects]);

  usePolling(fetchProjects, 8_000);

  const handleDeleteProject = async () => {
    try {
      await deleteProject(deleteModal.projectId);
      toast.success(`Project "${deleteModal.name}" deleted.`);
      setDeleteModal({ open: false, projectId: 0, name: "" });
      fetchProjects();
    } catch {
      toast.error("Failed to delete project.");
    }
  };

  const handleRequestDeletion = async (value?: string) => {
    try {
      await requestDeletion(deletionModal.resourceId, value);
      toast.success("Deletion request submitted. Awaiting admin approval.");
      setDeletionModal({ open: false, resourceId: 0, vnetName: "" });
      fetchProjects();
    } catch {
      toast.error("Failed to submit deletion request.");
    }
  };

  const totalVnets   = projects.reduce((s, p) => s + (p.requests ?? []).length, 0);
  const activeVnets  = projects.reduce(
    (s, p) => s + (p.requests ?? []).filter((r) => r.status === "Completed").length, 0
  );
  const pendingVnets = projects.reduce(
    (s, p) => s + (p.requests ?? []).filter((r) => r.status === "Pending").length, 0
  );

  return (
    <div className="max-w-4xl mx-auto space-y-6">
      {/* Page header */}
      <div className="flex items-center justify-between flex-wrap gap-3">
        <div>
          <h1 className="text-white font-mono font-bold text-xl tracking-tight">
            MY RESOURCES
          </h1>
          <p className="text-zinc-500 text-xs font-mono mt-0.5">
            Your provisioned VNets and active requests
          </p>
        </div>
        <Link
          to="/dashboard/new-request"
          className="bg-[#ff7900] hover:bg-[#e86e00] text-black font-bold font-mono text-xs px-4 py-2.5 rounded-lg transition-all tracking-widest shadow-lg shadow-[#ff7900]/20"
        >
          + NEW REQUEST
        </Link>
      </div>

      {/* Stats row */}
      <div className="grid grid-cols-3 gap-3">
        {[
          { label: "TOTAL REQUESTS", value: totalVnets  },
          { label: "ACTIVE VNETS",   value: activeVnets,  accent: true },
          { label: "PENDING",        value: pendingVnets },
        ].map((stat) => (
          <div
            key={stat.label}
            className="bg-[#111] border border-[#1e1e1e] rounded-lg px-4 py-3 text-center"
          >
            <div className={`text-2xl font-bold font-mono ${stat.accent ? "text-[#ff7900]" : "text-white"}`}>
              {stat.value}
            </div>
            <div className="text-[10px] font-mono text-zinc-600 mt-0.5 tracking-widest">
              {stat.label}
            </div>
          </div>
        ))}
      </div>

      {/* Projects list */}
      {loading ? (
        <div className="space-y-3">
          {[1, 2].map((i) => (
            <div key={i} className="h-24 bg-[#111] border border-[#1e1e1e] rounded-xl animate-pulse" />
          ))}
        </div>
      ) : projects.length === 0 ? (
        <div className="text-center py-20 border border-dashed border-[#2a2a2a] rounded-xl">
          <div className="text-4xl mb-4">☁</div>
          <p className="text-zinc-400 font-mono text-sm font-semibold">No projects yet</p>
          <p className="text-zinc-600 font-mono text-xs mt-1 mb-5">
            Submit your first VNet provisioning request to get started.
          </p>
          <Link
            to="/dashboard/new-request"
            className="bg-[#ff7900] hover:bg-[#e86e00] text-black font-bold font-mono text-xs px-5 py-2.5 rounded-lg transition-all tracking-widest"
          >
            + NEW REQUEST
          </Link>
        </div>
      ) : (
        <div className="space-y-4">
          {projects.map((project) => (
            <ProjectCard
              key={project.projectId}
              project={project}
              onDelete={(id, name) =>
                setDeleteModal({ open: true, projectId: id, name })
              }
              onRequestDeletion={(resourceId, vnetName) =>
                setDeletionModal({ open: true, resourceId, vnetName })
              }
            />
          ))}
        </div>
      )}

      {/* Delete project modal */}
      <ConfirmModal
        isOpen={deleteModal.open}
        title="Delete Project"
        message={`Are you sure you want to delete "${deleteModal.name}"? This cannot be undone.`}
        confirmLabel="Delete"
        danger
        onConfirm={handleDeleteProject}
        onCancel={() => setDeleteModal({ open: false, projectId: 0, name: "" })}
      />

      {/* Request deletion modal */}
      <ConfirmModal
        isOpen={deletionModal.open}
        title="Request Deletion"
        message={`Submit a deletion request for "${deletionModal.vnetName}"? An admin will review and approve.`}
        confirmLabel="Submit Request"
        withInput
        inputLabel="Reason (optional)"
        inputPlaceholder="e.g. Project decommissioned, no longer needed"
        onConfirm={handleRequestDeletion}
        onCancel={() =>
          setDeletionModal({ open: false, resourceId: 0, vnetName: "" })
        }
      />
    </div>
  );
}