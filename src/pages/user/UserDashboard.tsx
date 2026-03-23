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

const TERMINAL = ["Failed", "Rejected", "Deleted"];

/* ─────────────────────────────────────────────
   INFO TILE
───────────────────────────────────────────── */
function InfoTile({ label, value, mono = false }: { label: string; value: React.ReactNode; mono?: boolean }) {
  return (
    <div
      style={{
        background: "var(--bg)",
        border: "1px solid var(--line2)",
        borderRadius: "var(--r)",
        padding: "8px 12px",
      }}
    >
      <div
        style={{
          fontSize: 10,
          fontWeight: 500,
          color: "var(--hint)",
          marginBottom: 3,
          textTransform: "uppercase",
          letterSpacing: "0.05em",
        }}
      >
        {label}
      </div>
      <div
        style={{
          fontSize: 12,
          color: "var(--text)",
          fontFamily: mono ? "var(--mono)" : "var(--sans)",
          fontWeight: 500,
        }}
      >
        {value || "—"}
      </div>
    </div>
  );
}

/* ─────────────────────────────────────────────
   REQUEST CARD
───────────────────────────────────────────── */
function RequestCard({
  req,
  onRequestDeletion,
}: {
  req: RequestSummary;
  onRequestDeletion: (resourceId: number, vnetName: string) => void;
}) {
  const [liveStatus, setLiveStatus]     = useState(req.status);
  const [liveHistory, setLiveHistory]   = useState(req.statusHistory ?? []);
  const [livePipeline, setLivePipeline] = useState(req.pipelineRun);
  const [historyOpen, setHistoryOpen]   = useState(false);

  useEffect(() => { setLiveStatus(req.status); },              [req.status]);
  useEffect(() => { setLiveHistory(req.statusHistory ?? []); }, [req.statusHistory]);
  useEffect(() => { setLivePipeline(req.pipelineRun); },       [req.pipelineRun]);

  const isTerminal = TERMINAL.includes(liveStatus);

  const pollStatus = useCallback(async () => {
    try {
      const data = await getRequestStatus(req.requestId);
      setLiveStatus(data.status);
      setLiveHistory(data.statusHistory ?? []);
      if (data.githubRunId) {
        setLivePipeline((p) =>
          p ? { ...p, githubRunId: data.githubRunId, status: data.pipelineStatus ?? p.status } : null
        );
      }
    } catch { /* silent */ }
  }, [req.requestId]);

  usePolling(pollStatus, 6_000, !isTerminal);

  const expiry    = getExpiryDisplay(req.provisionedInfo?.expiryAt);
  const githubUrl = livePipeline?.githubRunId
    ? `https://github.com/OBI-International-Integrator/Provisioning_Pilot/actions/runs/${livePipeline.githubRunId}`
    : null;

  const expiryColor =
    expiry.className?.includes("red")   ? "var(--red)"   :
    expiry.className?.includes("amber") ? "var(--amber)" :
    "var(--text)";

  return (
    <div
      style={{
        background: "var(--white)",
        border: "1px solid var(--line2)",
        borderRadius: "var(--r2)",
        padding: "14px 16px",
        transition: "border-color 0.15s",
      }}
      onMouseEnter={(e) => (e.currentTarget.style.borderColor = "var(--hint)")}
      onMouseLeave={(e) => (e.currentTarget.style.borderColor = "var(--line2)")}
    >
      {/* Header row */}
      <div
        style={{
          display: "flex",
          alignItems: "flex-start",
          justifyContent: "space-between",
          gap: 12,
          flexWrap: "wrap",
          marginBottom: req.provisionedInfo ? 12 : 0,
        }}
      >
        <div style={{ minWidth: 0 }}>
          {/* VNet name + badge */}
          <div
            style={{
              display: "flex",
              alignItems: "center",
              gap: 8,
              flexWrap: "wrap",
              marginBottom: 4,
            }}
          >
            <span
              style={{
                fontSize: 13,
                fontWeight: 600,
                color: "var(--black)",
                letterSpacing: "-0.01em",
              }}
            >
              {req.vnetName}
            </span>
            <StatusBadge status={liveStatus} />
          </div>

          {/* Meta row */}
          <div
            style={{
              display: "flex",
              alignItems: "center",
              gap: 12,
              flexWrap: "wrap",
            }}
          >
            <span style={{ fontSize: 11, color: "var(--hint)" }}>
              Env: <span style={{ color: "var(--muted)", fontWeight: 500 }}>{req.environment?.toUpperCase() ?? "—"}</span>
            </span>
            <span style={{ fontSize: 11, color: "var(--hint)", fontFamily: "var(--mono)" }}>
              #{req.requestId}
            </span>
            <span style={{ fontSize: 11, color: "var(--hint)" }}>
              {formatDateShort(req.createdAt)}
            </span>
            {req.comment && (
              <span
                style={{
                  fontSize: 11,
                  color: "var(--red)",
                  background: "var(--red-bg)",
                  border: "1px solid var(--red-border)",
                  padding: "1px 7px",
                  borderRadius: 4,
                }}
              >
                {req.comment}
              </span>
            )}
          </div>
        </div>

        {/* Action badges */}
        <div style={{ display: "flex", alignItems: "center", gap: 8, flexShrink: 0 }}>
          {liveStatus === "Completed" &&
            req.provisionedInfo &&
            !req.provisionedInfo.isDeleted &&
            !req.provisionedInfo.deletionStatus && (
              <button
                onClick={() => onRequestDeletion(req.provisionedInfo!.resourceId, req.vnetName)}
                style={{
                  fontSize: 11,
                  fontWeight: 500,
                  padding: "4px 10px",
                  borderRadius: "var(--r)",
                  border: "1px solid var(--red-border)",
                  background: "var(--white)",
                  color: "var(--red)",
                  cursor: "pointer",
                  transition: "all 0.15s",
                  fontFamily: "var(--sans)",
                  whiteSpace: "nowrap",
                }}
                onMouseEnter={(e) => (e.currentTarget.style.background = "var(--red-bg)")}
                onMouseLeave={(e) => (e.currentTarget.style.background = "var(--white)")}
              >
                Request deletion
              </button>
            )}

          {req.provisionedInfo?.deletionStatus === "Pending" && (
            <span
              style={{
                fontSize: 11,
                fontWeight: 500,
                padding: "4px 10px",
                borderRadius: "var(--r)",
                border: "1px solid var(--amber-border)",
                background: "var(--amber-bg)",
                color: "var(--amber)",
                whiteSpace: "nowrap",
              }}
            >
              Deletion pending
            </span>
          )}
        </div>
      </div>

      {/* Provisioned info tiles */}
      {req.provisionedInfo && (
        <div
          style={{
            display: "grid",
            gridTemplateColumns: "repeat(4, minmax(0,1fr))",
            gap: 8,
            marginBottom: liveHistory.length > 0 ? 12 : 0,
          }}
        >
          <InfoTile label="IP / CIDR"  value={req.provisionedInfo.ipAddress} mono />
          <InfoTile label="Allocated"  value={formatDateShort(req.provisionedInfo.allocatedAt)} />
          <InfoTile
            label="Expiry"
            value={<span style={{ color: expiryColor }}>{expiry.label}</span>}
          />
          <InfoTile
            label="Pipeline"
            value={
              githubUrl ? (
                <a
                  href={githubUrl}
                  target="_blank"
                  rel="noopener noreferrer"
                  style={{
                    color: "var(--orange-dark)",
                    textDecoration: "none",
                    fontWeight: 500,
                  }}
                >
                  {livePipeline?.status ?? "View"} →
                </a>
              ) : (
                <span style={{ color: "var(--hint)" }}>—</span>
              )
            }
          />
        </div>
      )}

      {/* Status timeline toggle */}
      {liveHistory.length > 0 && (
        <div>
          <button
            onClick={() => setHistoryOpen((s) => !s)}
            style={{
              background: "none",
              border: "none",
              cursor: "pointer",
              fontSize: 11,
              fontWeight: 500,
              color: "var(--hint)",
              display: "flex",
              alignItems: "center",
              gap: 5,
              fontFamily: "var(--sans)",
              padding: 0,
              transition: "color 0.15s",
            }}
            onMouseEnter={(e) => (e.currentTarget.style.color = "var(--muted)")}
            onMouseLeave={(e) => (e.currentTarget.style.color = "var(--hint)")}
          >
            <span style={{ fontSize: 9 }}>{historyOpen ? "▼" : "▶"}</span>
            Status timeline ({liveHistory.length} events)
          </button>

          {historyOpen && (
            <div
              style={{
                marginTop: 10,
                paddingLeft: 14,
                borderLeft: "2px solid var(--orange-mid)",
                display: "flex",
                flexDirection: "column",
                gap: 8,
              }}
            >
              {liveHistory.map((h, i) => (
                <div
                  key={i}
                  style={{ display: "flex", alignItems: "center", gap: 10, flexWrap: "wrap" }}
                >
                  <StatusBadge status={h.status} size="sm" />
                  <span style={{ fontSize: 11, color: "var(--hint)" }}>
                    {formatDate(h.changedAt)}
                  </span>
                  {h.changedBy && (
                    <span style={{ fontSize: 11, color: "var(--hint)" }}>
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

/* ─────────────────────────────────────────────
   PROJECT CARD
───────────────────────────────────────────── */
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
  const requests  = project.requests ?? [];
  const canDelete = requests.length === 0;

  return (
    <div
      style={{
        background: "var(--white)",
        border: "1px solid var(--line)",
        borderRadius: "var(--r3)",
        boxShadow: "var(--shadow)",
        overflow: "hidden",
      }}
    >
      {/* Project header */}
      <div
        onClick={() => setOpen((s) => !s)}
        style={{
          display: "flex",
          alignItems: "center",
          justifyContent: "space-between",
          padding: "13px 18px",
          background: "var(--white)",
          cursor: "pointer",
          borderBottom: open ? "1px solid var(--line2)" : "none",
          transition: "background 0.12s",
          userSelect: "none",
        }}
        onMouseEnter={(e) => (e.currentTarget.style.background = "var(--bg)")}
        onMouseLeave={(e) => (e.currentTarget.style.background = "var(--white)")}
      >
        <div style={{ display: "flex", alignItems: "center", gap: 10 }}>
          {/* Chevron */}
          <span
            style={{
              fontSize: 10,
              color: "var(--orange)",
              transition: "transform 0.2s",
              transform: open ? "rotate(0deg)" : "rotate(-90deg)",
              display: "inline-block",
            }}
          >
            ▼
          </span>

          {/* Project name */}
          <span
            style={{
              fontSize: 14,
              fontWeight: 600,
              color: "var(--black)",
              letterSpacing: "-0.01em",
            }}
          >
            {project.projectName}
          </span>

          {/* VNet count chip */}
          <span
            style={{
              fontSize: 11,
              fontWeight: 500,
              padding: "2px 8px",
              borderRadius: 10,
              background: "var(--bg)",
              border: "1px solid var(--line)",
              color: "var(--muted)",
              fontFamily: "var(--mono)",
            }}
          >
            {requests.length} VNet{requests.length !== 1 ? "s" : ""}
          </span>
        </div>

        <div style={{ display: "flex", alignItems: "center", gap: 10 }}>
          <span style={{ fontSize: 11, color: "var(--hint)" }}>
            {formatDateShort(project.createdAt)}
          </span>

          {canDelete && (
            <button
              onClick={(e) => {
                e.stopPropagation();
                onDelete(project.projectId, project.projectName);
              }}
              style={{
                fontSize: 11,
                fontWeight: 500,
                padding: "4px 10px",
                borderRadius: "var(--r)",
                border: "1px solid var(--line)",
                background: "transparent",
                color: "var(--muted)",
                cursor: "pointer",
                transition: "all 0.15s",
                fontFamily: "var(--sans)",
              }}
              onMouseEnter={(e) => {
                (e.currentTarget.style.borderColor = "var(--red-border)");
                (e.currentTarget.style.color = "var(--red)");
                (e.currentTarget.style.background = "var(--red-bg)");
              }}
              onMouseLeave={(e) => {
                (e.currentTarget.style.borderColor = "var(--line)");
                (e.currentTarget.style.color = "var(--muted)");
                (e.currentTarget.style.background = "transparent");
              }}
            >
              Delete project
            </button>
          )}
        </div>
      </div>

      {/* Request cards */}
      {open && (
        <div
          style={{
            padding: "12px 14px",
            background: "var(--surface)",
            display: "flex",
            flexDirection: "column",
            gap: 8,
          }}
        >
          {requests.length === 0 ? (
            <div style={{ textAlign: "center", padding: "24px 16px" }}>
              <div style={{ fontSize: 24, opacity: 0.3, marginBottom: 8 }}>☁</div>
              <p style={{ fontSize: 13, color: "var(--muted)", marginBottom: 10 }}>
                No VNets in this project yet.
              </p>
              <Link
                to="/dashboard/new-request"
                style={{
                  fontSize: 12,
                  fontWeight: 600,
                  color: "var(--orange-dark)",
                  background: "var(--orange-light)",
                  border: "1px solid var(--orange-mid)",
                  padding: "6px 14px",
                  borderRadius: "var(--r)",
                  textDecoration: "none",
                  display: "inline-block",
                }}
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

/* ─────────────────────────────────────────────
   MAIN DASHBOARD
───────────────────────────────────────────── */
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
    } catch { /* silent on poll */ }
    finally { setLoading(false); }
  }, []);

  useEffect(() => { fetchProjects(); }, [fetchProjects]);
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
  const activeVnets  = projects.reduce((s, p) => s + (p.requests ?? []).filter((r) => r.status === "Completed").length, 0);
  const pendingVnets = projects.reduce((s, p) => s + (p.requests ?? []).filter((r) => r.status === "Pending").length, 0);

  return (
    <div className="page-enter" style={{ maxWidth: 860, display: "flex", flexDirection: "column", gap: 24 }}>

      {/* Page header */}
      <div
        style={{
          display: "flex",
          alignItems: "flex-start",
          justifyContent: "space-between",
          flexWrap: "wrap",
          gap: 12,
        }}
      >
        <div>
          <h1
            style={{
              fontSize: 22,
              fontWeight: 600,
              color: "var(--black)",
              letterSpacing: "-0.02em",
              marginBottom: 3,
            }}
          >
            My resources
          </h1>
          <p style={{ fontSize: 13, color: "var(--muted)" }}>
            Your provisioned VNets and active requests · auto-refreshes every 8 s
          </p>
        </div>

        <Link
          to="/dashboard/new-request"
          style={{
            fontSize: 13,
            fontWeight: 600,
            padding: "9px 18px",
            borderRadius: "var(--r)",
            background: "var(--orange)",
            color: "#fff",
            textDecoration: "none",
            display: "inline-flex",
            alignItems: "center",
            gap: 6,
            boxShadow: "0 2px 8px rgba(255,121,0,0.25)",
            transition: "opacity 0.15s",
          }}
          onMouseEnter={(e) => ((e.currentTarget as HTMLAnchorElement).style.opacity = "0.88")}
          onMouseLeave={(e) => ((e.currentTarget as HTMLAnchorElement).style.opacity = "1")}
        >
          + New request
        </Link>
      </div>

      {/* Stats row */}
      <div style={{ display: "grid", gridTemplateColumns: "repeat(3, minmax(0,1fr))", gap: 10 }}>
        {[
          { label: "Total requests", value: totalVnets,  accent: false },
          { label: "Active VNets",   value: activeVnets,  accent: true  },
          { label: "Pending",        value: pendingVnets, accent: pendingVnets > 0 },
        ].map((stat) => (
          <div
            key={stat.label}
            style={{
              background: stat.accent ? "var(--orange-light)" : "var(--white)",
              border: `1px solid ${stat.accent ? "var(--orange-mid)" : "var(--line)"}`,
              borderRadius: "var(--r2)",
              padding: "16px 20px",
              textAlign: "center",
              boxShadow: "var(--shadow)",
            }}
          >
            <div
              style={{
                fontSize: 28,
                fontWeight: 600,
                fontFamily: "var(--mono)",
                color: stat.accent ? "var(--orange-dark)" : "var(--black)",
                lineHeight: 1,
                marginBottom: 5,
              }}
            >
              {stat.value}
            </div>
            <div
              style={{
                fontSize: 11,
                color: stat.accent ? "var(--orange-dark)" : "var(--muted)",
                opacity: stat.accent ? 0.75 : 1,
              }}
            >
              {stat.label}
            </div>
          </div>
        ))}
      </div>

      {/* Project list */}
      {loading ? (
        <div style={{ display: "flex", flexDirection: "column", gap: 10 }}>
          {[1, 2].map((i) => (
            <div
              key={i}
              style={{
                height: 90,
                background: "var(--white)",
                border: "1px solid var(--line)",
                borderRadius: "var(--r3)",
                animation: "pulse 1.5s ease-in-out infinite",
              }}
            />
          ))}
        </div>
      ) : projects.length === 0 ? (
        /* Empty state */
        <div
          style={{
            background: "var(--white)",
            border: "1px dashed var(--line)",
            borderRadius: "var(--r3)",
            padding: "56px 24px",
            textAlign: "center",
            boxShadow: "var(--shadow)",
          }}
        >
          <div style={{ fontSize: 36, opacity: 0.25, marginBottom: 12 }}>☁</div>
          <p style={{ fontSize: 15, fontWeight: 600, color: "var(--text)", marginBottom: 5 }}>
            No projects yet
          </p>
          <p style={{ fontSize: 13, color: "var(--muted)", marginBottom: 22, lineHeight: 1.6 }}>
            Submit your first VNet provisioning request to get started.
          </p>
          <Link
            to="/dashboard/new-request"
            style={{
              fontSize: 13,
              fontWeight: 600,
              padding: "9px 20px",
              borderRadius: "var(--r)",
              background: "var(--orange)",
              color: "#fff",
              textDecoration: "none",
              display: "inline-flex",
              alignItems: "center",
              gap: 6,
              boxShadow: "0 2px 8px rgba(255,121,0,0.25)",
            }}
          >
            + New request
          </Link>
        </div>
      ) : (
        <div style={{ display: "flex", flexDirection: "column", gap: 14 }}>
          {projects.map((project) => (
            <ProjectCard
              key={project.projectId}
              project={project}
              onDelete={(id, name) => setDeleteModal({ open: true, projectId: id, name })}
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
        title="Delete project"
        message={`Are you sure you want to delete "${deleteModal.name}"? This action cannot be undone.`}
        confirmLabel="Delete project"
        danger
        onConfirm={handleDeleteProject}
        onCancel={() => setDeleteModal({ open: false, projectId: 0, name: "" })}
      />

      {/* Request deletion modal */}
      <ConfirmModal
        isOpen={deletionModal.open}
        title="Request deletion"
        message={`Submit a deletion request for "${deletionModal.vnetName}"? An admin will review and approve before it is decommissioned.`}
        confirmLabel="Submit request"
        withInput
        inputLabel="Reason (optional)"
        inputPlaceholder="e.g. Project decommissioned, no longer needed"
        onConfirm={handleRequestDeletion}
        onCancel={() => setDeletionModal({ open: false, resourceId: 0, vnetName: "" })}
      />
    </div>
  );
}
