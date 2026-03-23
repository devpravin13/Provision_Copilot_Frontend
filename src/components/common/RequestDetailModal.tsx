import { useState, useEffect, useRef } from "react";
import { getRequestDetail, type RequestDetail } from "../../api/requests";
import { approveRequest, rejectRequest } from "../../api/approval";
import StatusBadge from "./StatusBadge";
import { formatDate, formatDateShort, getExpiryDisplay } from "../../utils/dates";
import toast from "react-hot-toast";

interface Props {
  requestId: number | null;
  onClose:   () => void;
  onRefresh: () => void;
}

/* ── helpers ──────────────────────────────── */
function InfoTile({
  label,
  value,
  mono = false,
}: {
  label: string;
  value: React.ReactNode;
  mono?: boolean;
}) {
  return (
    <div
      style={{
        background: "var(--bg)",
        border: "1px solid var(--line2)",
        borderRadius: "var(--r)",
        padding: "10px 14px",
      }}
    >
      <div
        style={{
          fontSize: 10,
          fontWeight: 500,
          color: "var(--hint)",
          marginBottom: 4,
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
          wordBreak: "break-all",
        }}
      >
        {value || "—"}
      </div>
    </div>
  );
}

/* ── component ────────────────────────────── */
export default function RequestDetailModal({ requestId, onClose, onRefresh }: Props) {
  const [detail, setDetail]               = useState<RequestDetail | null>(null);
  const [loading, setLoading]             = useState(false);
  const [error, setError]                 = useState("");
  const [tab, setTab]                     = useState<"info" | "vnet" | "timeline">("info");
  const [copied, setCopied]               = useState(false);
  const [action, setAction]               = useState<"approve" | "reject" | null>(null);
  const [actionInput, setActionInput]     = useState("");
  const [actionLoading, setActionLoading] = useState(false);

  const printRef = useRef<HTMLDivElement>(null);

  /* ── print ── */
  const handlePrint = () => {
    if (!detail) return;
    const printWindow = window.open("", "_blank", "width=900,height=700");
    if (!printWindow) return;

    const vnetAddresses = detail.vnetAddresses.map((a) => `<span class="tag">${a}</span>`).join("");
    const subnetsRows   = detail.subnets
      .map(
        (s) => `<tr>
          <td>${s.subnetName || "—"}</td>
          <td>${s.subnetAddress}</td>
          <td>${s.subnetType}</td>
          <td>${s.subnetShortName}</td>
        </tr>`
      )
      .join("");

    const timelineItems = detail.statusHistory
      .map(
        (h) => `<li>
          <div class="dot"></div>
          <div>
            <div class="tl-status">${h.status}</div>
            <div class="tl-meta">${h.changedBy ? `by ${h.changedBy} · ` : ""}${h.changedAt ? new Date(h.changedAt).toLocaleString() : ""}</div>
          </div>
        </li>`
      )
      .join("");

    printWindow.document.write(`
      <!DOCTYPE html><html><head>
      <title>LLD Report — ${detail.vnetName ?? "Request"}</title>
      <style>
        * { box-sizing: border-box; margin: 0; padding: 0; }
        body { font-family: 'DM Sans', sans-serif; font-size: 12px; color: #1c1c1c; background: #fff; padding: 32px; }
        h1 { font-size: 18px; font-weight: 600; margin-bottom: 6px; }
        p  { font-size: 12px; color: #6a6a6a; margin-bottom: 4px; }
        hr { border: none; border-top: 1px solid #e9e6e0; margin: 20px 0; }
        .section-title { font-size: 10px; text-transform: uppercase; letter-spacing: 0.08em; color: #b0aeaa; margin-bottom: 8px; margin-top: 20px; font-weight: 600; }
        .grid { display: grid; grid-template-columns: repeat(4, 1fr); gap: 8px; margin-bottom: 8px; }
        .card { border: 1px solid #e9e6e0; border-radius: 8px; padding: 8px 12px; }
        .card-label { font-size: 9px; text-transform: uppercase; letter-spacing: 0.06em; color: #b0aeaa; margin-bottom: 3px; }
        .card-value { font-size: 11px; font-weight: 600; color: #1c1c1c; word-break: break-all; }
        .tags { display: flex; flex-wrap: wrap; gap: 6px; margin-bottom: 8px; }
        .tag { border: 1px solid #ffdcb8; border-radius: 6px; padding: 3px 10px; font-size: 11px; background: #fff4ea; color: #d46300; }
        table { width: 100%; border-collapse: collapse; font-size: 11px; }
        th { background: #f5f4f1; padding: 7px 10px; text-align: left; font-size: 10px; text-transform: uppercase; letter-spacing: 0.05em; color: #b0aeaa; border-bottom: 1px solid #e9e6e0; }
        td { padding: 7px 10px; border-bottom: 1px solid #f0ede8; color: #1c1c1c; word-break: break-all; }
        pre { background: #f5f4f1; border: 1px solid #e9e6e0; border-radius: 8px; padding: 14px; font-size: 10px; white-space: pre-wrap; word-break: break-all; line-height: 1.6; font-family: 'DM Mono', monospace; }
        .timeline { list-style: none; }
        .timeline li { display: flex; gap: 12px; padding-bottom: 14px; }
        .dot { width: 8px; height: 8px; border-radius: 50%; background: #ff7900; margin-top: 3px; flex-shrink: 0; }
        .tl-status { font-size: 12px; font-weight: 600; }
        .tl-meta { font-size: 10px; color: #b0aeaa; margin-top: 2px; }
        a { color: #ff7900; }
      </style></head><body>
      <h1>ProvisionCopilot — LLD Report</h1>
      <p>${detail.vnetName} · Request #${detail.requestId} · ${detail.status}</p>
      <p style="color:#b0aeaa;font-size:10px;">Generated: ${new Date().toLocaleString()}</p>
      <hr />
      <div class="section-title">Request Details</div>
      <div class="grid">
        <div class="card"><div class="card-label">Request ID</div><div class="card-value">#${detail.requestId}</div></div>
        <div class="card"><div class="card-label">Status</div><div class="card-value">${detail.status}</div></div>
        <div class="card"><div class="card-label">Submitted</div><div class="card-value">${detail.createdAt ? new Date(detail.createdAt).toLocaleDateString() : "—"}</div></div>
        <div class="card"><div class="card-label">Approved at</div><div class="card-value">${detail.approvedAt ? new Date(detail.approvedAt).toLocaleDateString() : "—"}</div></div>
        <div class="card"><div class="card-label">User</div><div class="card-value">${detail.userName}</div></div>
        <div class="card"><div class="card-label">Project</div><div class="card-value">${detail.projectName}</div></div>
        <div class="card"><div class="card-label">Environment</div><div class="card-value">${detail.environment?.toUpperCase()}</div></div>
        <div class="card"><div class="card-label">Approved by</div><div class="card-value">${detail.approvedByName ?? "—"}</div></div>
      </div>
      ${detail.vnetAddresses.length > 0 ? `<div class="section-title">Address Spaces</div><div class="tags">${vnetAddresses}</div>` : ""}
      ${detail.subnets.length > 0 ? `<div class="section-title">Subnets (${detail.subnets.length})</div><table><thead><tr><th>Subnet Name</th><th>Address</th><th>Type</th><th>Short Name</th></tr></thead><tbody>${subnetsRows}</tbody></table>` : ""}
      ${detail.lldYaml ? `<hr /><div class="section-title">YAML Configuration</div><pre>${detail.lldYaml}</pre>` : ""}
      <hr />
      <div class="section-title">Status Timeline</div>
      <ul class="timeline">${timelineItems}</ul>
      </body></html>
    `);
    printWindow.document.close();
    printWindow.focus();
    setTimeout(() => { printWindow.print(); printWindow.close(); }, 500);
  };

  useEffect(() => {
    if (!requestId) { setDetail(null); return; }
    setLoading(true);
    setError("");
    setTab("info");
    setAction(null);
    setActionInput("");
    getRequestDetail(requestId)
      .then(setDetail)
      .catch(() => setError("Failed to load request details."))
      .finally(() => setLoading(false));
  }, [requestId]);

  const handleApprove = async () => {
    if (!detail) return;
    setActionLoading(true);
    try {
      await approveRequest(detail.requestId, actionInput);
      toast.success(`Request #${detail.requestId} approved.`);
      onRefresh();
      onClose();
    } catch {
      toast.error("Failed to approve request.");
    } finally { setActionLoading(false); }
  };

  const handleReject = async () => {
    if (!detail) return;
    setActionLoading(true);
    try {
      await rejectRequest(detail.requestId, actionInput);
      toast.success(`Request #${detail.requestId} rejected.`);
      onRefresh();
      onClose();
    } catch {
      toast.error("Failed to reject request.");
    } finally { setActionLoading(false); }
  };

  const handleCopyYaml = () => {
    if (!detail?.lldYaml) return;
    navigator.clipboard.writeText(detail.lldYaml);
    setCopied(true);
    setTimeout(() => setCopied(false), 2000);
  };

  if (!requestId) return null;

  const expiry    = getExpiryDisplay(detail?.provisionedResource?.expiryAt);
  const githubUrl = detail?.githubRunUrl ?? (detail?.githubRunId
    ? `https://github.com/OBI-International-Integrator/Provisioning_Pilot/actions/runs/${detail.githubRunId}`
    : null);

  const tabs = [
    { id: "info",     label: "Request info" },
    { id: "vnet",     label: "VNet & subnets" },
    { id: "timeline", label: "Timeline" },
  ] as const;

  return (
    /* Backdrop */
    <div
      style={{
        position: "fixed",
        inset: 0,
        zIndex: 500,
        display: "flex",
        alignItems: "center",
        justifyContent: "center",
        padding: 16,
      }}
    >
      <div
        style={{
          position: "absolute",
          inset: 0,
          background: "rgba(0,0,0,0.28)",
          backdropFilter: "blur(2px)",
        }}
        onClick={onClose}
      />

      {/* Modal */}
      <div
        style={{
          position: "relative",
          background: "var(--white)",
          border: "1px solid var(--line)",
          borderRadius: "var(--r3)",
          boxShadow: "var(--shadow-lg)",
          width: "100%",
          maxWidth: 720,
          maxHeight: "90vh",
          display: "flex",
          flexDirection: "column",
          animation: "fadeIn 0.2s ease",
        }}
      >
        {/* Header */}
        <div
          style={{
            display: "flex",
            alignItems: "flex-start",
            justifyContent: "space-between",
            padding: "18px 24px",
            borderBottom: "1px solid var(--line2)",
            flexShrink: 0,
            gap: 12,
          }}
        >
          <div style={{ minWidth: 0, flex: 1 }}>
            <div style={{ display: "flex", alignItems: "center", gap: 10, flexWrap: "wrap" }}>
              <span
                style={{ fontSize: 15, fontWeight: 600, color: "var(--black)", letterSpacing: "-0.01em" }}
              >
                {loading ? "Loading…" : detail?.vnetName ?? `Request #${requestId}`}
              </span>
              {detail && <StatusBadge status={detail.status} />}
            </div>
            {detail && (
              <div
                style={{
                  display: "flex",
                  alignItems: "center",
                  gap: 12,
                  marginTop: 4,
                  flexWrap: "wrap",
                }}
              >
                {[`#${detail.requestId}`, detail.userName, detail.projectName, detail.environment?.toUpperCase()].map(
                  (item) => (
                    <span
                      key={item}
                      style={{ fontSize: 12, color: "var(--hint)", fontFamily: "var(--mono)" }}
                    >
                      {item}
                    </span>
                  )
                )}
              </div>
            )}
          </div>

          <div style={{ display: "flex", alignItems: "center", gap: 8, flexShrink: 0 }}>
            {detail && (
              <button
                onClick={handlePrint}
                style={{
                  fontSize: 11,
                  fontWeight: 500,
                  color: "var(--muted)",
                  border: "1px solid var(--line)",
                  background: "var(--white)",
                  padding: "5px 12px",
                  borderRadius: "var(--r)",
                  cursor: "pointer",
                  display: "flex",
                  alignItems: "center",
                  gap: 5,
                  transition: "all 0.15s",
                  fontFamily: "var(--sans)",
                }}
                onMouseEnter={(e) => {
                  (e.currentTarget as HTMLButtonElement).style.borderColor = "var(--hint)";
                  (e.currentTarget as HTMLButtonElement).style.color = "var(--text)";
                }}
                onMouseLeave={(e) => {
                  (e.currentTarget as HTMLButtonElement).style.borderColor = "var(--line)";
                  (e.currentTarget as HTMLButtonElement).style.color = "var(--muted)";
                }}
              >
                <svg width="13" height="13" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                  <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={1.5}
                    d="M6.72 13.829c-.24.03-.48.062-.72.096m.72-.096a42.415 42.415 0 0110.56 0m-10.56 0L6.34 18m10.94-4.171c.24.03.48.062.72.096m-.72-.096L17.66 18m0 0l.229 2.523a1.125 1.125 0 01-1.12 1.227H7.231c-.662 0-1.18-.568-1.12-1.227L6.34 18m11.318 0h1.091A2.25 2.25 0 0021 15.75V9.456c0-1.081-.768-2.015-1.837-2.175a48.055 48.055 0 00-1.913-.247M6.34 18H5.25A2.25 2.25 0 013 15.75V9.456c0-1.081.768-2.015 1.837-2.175a48.041 48.041 0 011.913-.247m10.5 0a48.536 48.536 0 00-10.5 0m10.5 0V3.375c0-.621-.504-1.125-1.125-1.125h-8.25c-.621 0-1.125.504-1.125 1.125v3.659M18 10.5h.008v.008H18V10.5zm-3 0h.008v.008H15V10.5z" />
                </svg>
                Print
              </button>
            )}
            <button
              onClick={onClose}
              style={{
                width: 28,
                height: 28,
                borderRadius: 6,
                border: "1px solid var(--line)",
                background: "transparent",
                cursor: "pointer",
                display: "flex",
                alignItems: "center",
                justifyContent: "center",
                fontSize: 14,
                color: "var(--muted)",
              }}
            >
              ✕
            </button>
          </div>
        </div>

        {/* Tabs */}
        <div
          style={{
            display: "flex",
            borderBottom: "1px solid var(--line)",
            flexShrink: 0,
            padding: "0 24px",
          }}
        >
          {tabs.map((t) => (
            <button
              key={t.id}
              onClick={() => setTab(t.id)}
              style={{
                padding: "10px 16px",
                fontSize: 12,
                fontWeight: 500,
                background: "none",
                border: "none",
                borderBottom: `2px solid ${tab === t.id ? "var(--orange)" : "transparent"}`,
                color: tab === t.id ? "var(--orange)" : "var(--muted)",
                cursor: "pointer",
                transition: "all 0.12s",
                fontFamily: "var(--sans)",
                marginBottom: -1,
              }}
            >
              {t.label}
            </button>
          ))}
        </div>

        {/* Body */}
        <div ref={printRef} style={{ overflowY: "auto", flex: 1, padding: "20px 24px" }}>
          {loading ? (
            <div style={{ display: "flex", flexDirection: "column", gap: 10 }}>
              {[1, 2, 3].map((i) => (
                <div
                  key={i}
                  style={{
                    height: 56,
                    background: "var(--bg)",
                    borderRadius: "var(--r)",
                    animation: "pulse 1.5s ease-in-out infinite",
                  }}
                />
              ))}
            </div>
          ) : error ? (
            <div style={{ textAlign: "center", padding: "32px 0" }}>
              <p
                style={{
                  fontSize: 13,
                  color: "var(--red)",
                  background: "var(--red-bg)",
                  border: "1px solid var(--red-border)",
                  borderRadius: "var(--r)",
                  padding: "10px 16px",
                  display: "inline-block",
                }}
              >
                {error}
              </p>
            </div>
          ) : detail ? (
            <>
              {/* REQUEST INFO TAB */}
              {tab === "info" && (
                <div style={{ display: "flex", flexDirection: "column", gap: 20, animation: "fadeIn 0.2s ease" }}>

                  {/* Request details */}
                  <div>
                    <p style={{ fontSize: 11, fontWeight: 500, color: "var(--hint)", marginBottom: 10, textTransform: "uppercase", letterSpacing: "0.05em" }}>
                      Request details
                    </p>
                    <div style={{ display: "grid", gridTemplateColumns: "repeat(4,1fr)", gap: 8 }}>
                      <InfoTile label="Request ID"  value={`#${detail.requestId}`} mono />
                      <InfoTile label="Status"      value={<StatusBadge status={detail.status} size="sm" />} />
                      <InfoTile label="Submitted"   value={formatDate(detail.createdAt)} />
                      <InfoTile label="Approved at" value={formatDate(detail.approvedAt)} />
                      <InfoTile label="User"        value={detail.userName} />
                      <InfoTile label="Project"     value={detail.projectName} />
                      <InfoTile label="Environment" value={detail.environment?.toUpperCase()} />
                      <InfoTile label="Approved by" value={detail.approvedByName ?? "—"} />
                    </div>
                  </div>

                  {/* Provisioned resource */}
                  {detail.provisionedResource && (
                    <div>
                      <p style={{ fontSize: 11, fontWeight: 500, color: "var(--hint)", marginBottom: 10, textTransform: "uppercase", letterSpacing: "0.05em" }}>
                        Provisioned resource
                      </p>
                      <div style={{ display: "grid", gridTemplateColumns: "repeat(3,1fr)", gap: 8 }}>
                        <InfoTile label="Resource ID"   value={`#${detail.provisionedResource.resourceId}`} mono />
                        <InfoTile label="IP / CIDR"     value={detail.provisionedResource.ipAddress} mono />
                        <InfoTile label="TF state"      value={detail.provisionedResource.tfState ?? "—"} />
                        <InfoTile label="Allocated"     value={formatDateShort(detail.provisionedResource.allocatedAt)} />
                        <InfoTile label="Resource name" value={detail.provisionedResource.resourceName} />
                        <InfoTile
                          label="Expiry"
                          value={
                            <span style={{ color: expiry.className?.includes("red") ? "var(--red)" : expiry.className?.includes("amber") ? "var(--amber)" : "var(--text)" }}>
                              {expiry.label}
                            </span>
                          }
                        />
                      </div>
                    </div>
                  )}

                  {/* Pipeline */}
                  {(detail.pipelineStatus || detail.githubRunId) && (
                    <div>
                      <p style={{ fontSize: 11, fontWeight: 500, color: "var(--hint)", marginBottom: 10, textTransform: "uppercase", letterSpacing: "0.05em" }}>
                        Pipeline
                      </p>
                      <div
                        style={{
                          background: "var(--bg)",
                          border: "1px solid var(--line)",
                          borderRadius: "var(--r)",
                          padding: "12px 16px",
                          display: "flex",
                          alignItems: "center",
                          justifyContent: "space-between",
                          flexWrap: "wrap",
                          gap: 12,
                        }}
                      >
                        <div style={{ display: "flex", alignItems: "center", gap: 16, flexWrap: "wrap" }}>
                          <div>
                            <div style={{ fontSize: 10, color: "var(--hint)", marginBottom: 3, textTransform: "uppercase", letterSpacing: "0.05em" }}>Status</div>
                            <StatusBadge status={detail.pipelineStatus ?? "—"} size="sm" />
                          </div>
                          {detail.pipelineStartedAt && (
                            <div>
                              <div style={{ fontSize: 10, color: "var(--hint)", marginBottom: 3, textTransform: "uppercase", letterSpacing: "0.05em" }}>Started</div>
                              <div style={{ fontSize: 12, color: "var(--text)" }}>{formatDate(detail.pipelineStartedAt)}</div>
                            </div>
                          )}
                          {detail.pipelineCompletedAt && (
                            <div>
                              <div style={{ fontSize: 10, color: "var(--hint)", marginBottom: 3, textTransform: "uppercase", letterSpacing: "0.05em" }}>Completed</div>
                              <div style={{ fontSize: 12, color: "var(--text)" }}>{formatDate(detail.pipelineCompletedAt)}</div>
                            </div>
                          )}
                        </div>
                        {githubUrl && (
                          <a
                            href={githubUrl}
                            target="_blank"
                            rel="noopener noreferrer"
                            style={{
                              fontSize: 12,
                              fontWeight: 500,
                              color: "var(--orange-dark)",
                              background: "var(--orange-light)",
                              border: "1px solid var(--orange-mid)",
                              padding: "5px 12px",
                              borderRadius: "var(--r)",
                              textDecoration: "none",
                              display: "inline-flex",
                              alignItems: "center",
                              gap: 5,
                            }}
                          >
                            View on GitHub →
                          </a>
                        )}
                      </div>
                    </div>
                  )}
                </div>
              )}

              {/* VNET & SUBNETS TAB */}
              {tab === "vnet" && (
                <div style={{ display: "flex", flexDirection: "column", gap: 20, animation: "fadeIn 0.2s ease" }}>
                  {/* Config grid */}
                  <div>
                    <p style={{ fontSize: 11, fontWeight: 500, color: "var(--hint)", marginBottom: 10, textTransform: "uppercase", letterSpacing: "0.05em" }}>
                      VNet configuration
                    </p>
                    <div style={{ display: "grid", gridTemplateColumns: "repeat(3,1fr)", gap: 8 }}>
                      <InfoTile label="VNet name"      value={detail.vnetName} mono />
                      <InfoTile label="Customer"       value={detail.customerName} />
                      <InfoTile label="Business unit"  value={detail.businessUnit?.toUpperCase()} />
                      <InfoTile label="Location"       value={detail.location} />
                      <InfoTile label="Network type"   value={detail.networkType?.toUpperCase()} />
                      <InfoTile label="Environment"    value={detail.environment?.toUpperCase()} />
                      <InfoTile label="Resource group" value={detail.resourceGroup} mono />
                      <InfoTile label="Subscription"   value={detail.subscriptionId} mono />
                    </div>
                  </div>

                  {/* Address spaces */}
                  {detail.vnetAddresses.length > 0 && (
                    <div>
                      <p style={{ fontSize: 11, fontWeight: 500, color: "var(--hint)", marginBottom: 8, textTransform: "uppercase", letterSpacing: "0.05em" }}>
                        Address spaces
                      </p>
                      <div style={{ display: "flex", flexWrap: "wrap", gap: 8 }}>
                        {detail.vnetAddresses.map((addr, i) => (
                          <span
                            key={i}
                            style={{
                              fontSize: 12,
                              fontFamily: "var(--mono)",
                              fontWeight: 500,
                              padding: "5px 12px",
                              background: "var(--orange-light)",
                              border: "1px solid var(--orange-mid)",
                              borderRadius: 6,
                              color: "var(--orange-dark)",
                            }}
                          >
                            {addr}
                          </span>
                        ))}
                      </div>
                    </div>
                  )}

                  {/* Subnets table */}
                  {detail.subnets.length > 0 && (
                    <div>
                      <p style={{ fontSize: 11, fontWeight: 500, color: "var(--hint)", marginBottom: 8, textTransform: "uppercase", letterSpacing: "0.05em" }}>
                        Subnets ({detail.subnets.length})
                      </p>
                      <div
                        style={{
                          border: "1px solid var(--line)",
                          borderRadius: "var(--r2)",
                          overflow: "hidden",
                        }}
                      >
                        {/* Head */}
                        <div
                          style={{
                            display: "grid",
                            gridTemplateColumns: "5fr 3fr 2fr 2fr",
                            padding: "8px 14px",
                            background: "var(--bg)",
                            borderBottom: "1px solid var(--line)",
                          }}
                        >
                          {["Subnet name", "Address", "Type", "Short name"].map((h) => (
                            <span key={h} style={{ fontSize: 10, fontWeight: 500, color: "var(--hint)", textTransform: "uppercase", letterSpacing: "0.05em" }}>
                              {h}
                            </span>
                          ))}
                        </div>
                        {/* Rows */}
                        {detail.subnets.map((s, i) => (
                          <div
                            key={i}
                            style={{
                              display: "grid",
                              gridTemplateColumns: "5fr 3fr 2fr 2fr",
                              padding: "10px 14px",
                              borderBottom: i < detail.subnets.length - 1 ? "1px solid var(--line2)" : "none",
                            }}
                          >
                            <span style={{ fontSize: 12, fontFamily: "var(--mono)", color: "var(--text)" }}>{s.subnetName || "—"}</span>
                            <span style={{ fontSize: 12, fontFamily: "var(--mono)", color: "var(--muted)" }}>{s.subnetAddress}</span>
                            <span style={{ fontSize: 11, padding: "2px 8px", borderRadius: 4, background: "var(--bg)", border: "1px solid var(--line)", color: "var(--muted)", display: "inline-block", width: "fit-content" }}>{s.subnetType}</span>
                            <span style={{ fontSize: 12, fontFamily: "var(--mono)", color: "var(--muted)" }}>{s.subnetShortName}</span>
                          </div>
                        ))}
                      </div>
                    </div>
                  )}

                  {/* YAML */}
                  {detail.lldYaml && (
                    <div>
                      <div
                        style={{
                          display: "flex",
                          alignItems: "center",
                          justifyContent: "space-between",
                          marginBottom: 8,
                        }}
                      >
                        <p style={{ fontSize: 11, fontWeight: 500, color: "var(--hint)", textTransform: "uppercase", letterSpacing: "0.05em" }}>
                          YAML configuration
                        </p>
                        <button
                          onClick={handleCopyYaml}
                          style={{
                            fontSize: 11,
                            fontWeight: 500,
                            color: "var(--orange-dark)",
                            background: "var(--orange-light)",
                            border: "1px solid var(--orange-mid)",
                            padding: "4px 10px",
                            borderRadius: "var(--r)",
                            cursor: "pointer",
                            fontFamily: "var(--sans)",
                            display: "flex",
                            alignItems: "center",
                            gap: 4,
                          }}
                        >
                          {copied ? "✓ Copied" : "Copy"}
                        </button>
                      </div>
                      <pre
                        style={{
                          background: "#f8f7f5",
                          border: "1px solid var(--line)",
                          borderRadius: "var(--r)",
                          padding: 14,
                          fontSize: 11,
                          fontFamily: "var(--mono)",
                          color: "var(--text)",
                          overflowX: "auto",
                          whiteSpace: "pre",
                          lineHeight: 1.7,
                          maxHeight: 220,
                        }}
                      >
                        {detail.lldYaml}
                      </pre>
                    </div>
                  )}
                </div>
              )}

              {/* TIMELINE TAB */}
              {tab === "timeline" && (
                <div style={{ animation: "fadeIn 0.2s ease" }}>
                  {detail.statusHistory.length === 0 ? (
                    <p style={{ textAlign: "center", padding: "32px 0", color: "var(--hint)", fontSize: 13 }}>
                      No status history available.
                    </p>
                  ) : (
                    <div>
                      {detail.statusHistory.map((h, i) => (
                        <div key={i} style={{ display: "flex", gap: 14 }}>
                          {/* Line + dot */}
                          <div style={{ display: "flex", flexDirection: "column", alignItems: "center", flexShrink: 0 }}>
                            <div
                              style={{
                                width: 10,
                                height: 10,
                                borderRadius: "50%",
                                background: "var(--orange)",
                                border: "2px solid var(--white)",
                                outline: "2px solid var(--orange-mid)",
                                marginTop: 3,
                                flexShrink: 0,
                              }}
                            />
                            {i < detail.statusHistory.length - 1 && (
                              <div
                                style={{
                                  flex: 1,
                                  width: 1,
                                  background: "var(--line)",
                                  margin: "4px 0",
                                  minHeight: 20,
                                }}
                              />
                            )}
                          </div>
                          {/* Content */}
                          <div style={{ paddingBottom: i < detail.statusHistory.length - 1 ? 18 : 0 }}>
                            <div style={{ marginBottom: 3 }}>
                              <StatusBadge status={h.status} size="sm" />
                            </div>
                            <div style={{ fontSize: 11, color: "var(--hint)" }}>
                              {h.changedBy && `by ${h.changedBy} · `}
                              {formatDate(h.changedAt)}
                            </div>
                          </div>
                        </div>
                      ))}
                    </div>
                  )}
                </div>
              )}
            </>
          ) : null}
        </div>

        {/* Footer — approve / reject */}
        {detail?.status === "Pending" && (
          <div
            style={{
              borderTop: "1px solid var(--line)",
              padding: "16px 24px",
              flexShrink: 0,
              background: "var(--bg)",
              borderRadius: "0 0 var(--r3) var(--r3)",
            }}
          >
            {action === null ? (
              <div style={{ display: "flex", alignItems: "center", justifyContent: "space-between" }}>
                <span style={{ fontSize: 12, color: "var(--muted)" }}>
                  This request is awaiting your decision.
                </span>
                <div style={{ display: "flex", gap: 8 }}>
                  <button
                    onClick={() => { setAction("reject"); setActionInput(""); }}
                    style={{
                      fontSize: 12,
                      fontWeight: 500,
                      color: "var(--red)",
                      border: "1px solid var(--red-border)",
                      background: "var(--white)",
                      padding: "7px 14px",
                      borderRadius: "var(--r)",
                      cursor: "pointer",
                      fontFamily: "var(--sans)",
                      transition: "all 0.15s",
                    }}
                    onMouseEnter={(e) => (e.currentTarget.style.background = "var(--red-bg)")}
                    onMouseLeave={(e) => (e.currentTarget.style.background = "var(--white)")}
                  >
                    Reject
                  </button>
                  <button
                    onClick={() => { setAction("approve"); setActionInput(""); }}
                    style={{
                      fontSize: 12,
                      fontWeight: 500,
                      color: "#fff",
                      background: "var(--orange)",
                      border: "none",
                      padding: "7px 16px",
                      borderRadius: "var(--r)",
                      cursor: "pointer",
                      fontFamily: "var(--sans)",
                      transition: "opacity 0.15s",
                    }}
                    onMouseEnter={(e) => (e.currentTarget.style.opacity = "0.88")}
                    onMouseLeave={(e) => (e.currentTarget.style.opacity = "1")}
                  >
                    Approve
                  </button>
                </div>
              </div>
            ) : (
              <div style={{ display: "flex", flexDirection: "column", gap: 12 }}>
                <div style={{ display: "flex", alignItems: "center", justifyContent: "space-between" }}>
                  <span
                    style={{
                      fontSize: 13,
                      fontWeight: 600,
                      color: action === "approve" ? "var(--green)" : "var(--red)",
                    }}
                  >
                    {action === "approve" ? "Approving request" : "Rejecting request"}
                  </span>
                  <button
                    onClick={() => setAction(null)}
                    style={{ background: "none", border: "none", cursor: "pointer", fontSize: 12, color: "var(--muted)", fontFamily: "var(--sans)" }}
                  >
                    Cancel
                  </button>
                </div>
                <textarea
                  value={actionInput}
                  onChange={(e) => setActionInput(e.target.value)}
                  placeholder={action === "approve" ? "Add a note (optional)" : "Reason for rejection (optional)"}
                  rows={2}
                  style={{
                    width: "100%",
                    background: "var(--white)",
                    border: "1px solid var(--line)",
                    borderRadius: "var(--r)",
                    padding: "10px 12px",
                    fontSize: 13,
                    color: "var(--text)",
                    fontFamily: "var(--sans)",
                    resize: "none",
                    outline: "none",
                    transition: "border-color 0.15s",
                  }}
                  onFocus={(e) => {
                    e.target.style.borderColor = "var(--orange)";
                    e.target.style.boxShadow = "0 0 0 3px rgba(255,121,0,0.1)";
                  }}
                  onBlur={(e) => {
                    e.target.style.borderColor = "var(--line)";
                    e.target.style.boxShadow = "none";
                  }}
                />
                <div style={{ display: "flex", justifyContent: "flex-end" }}>
                  <button
                    onClick={action === "approve" ? handleApprove : handleReject}
                    disabled={actionLoading}
                    style={{
                      fontSize: 12,
                      fontWeight: 500,
                      padding: "8px 18px",
                      borderRadius: "var(--r)",
                      border: "none",
                      background: action === "approve" ? "var(--orange)" : "var(--red)",
                      color: "#fff",
                      cursor: actionLoading ? "not-allowed" : "pointer",
                      opacity: actionLoading ? 0.6 : 1,
                      fontFamily: "var(--sans)",
                      display: "flex",
                      alignItems: "center",
                      gap: 6,
                      transition: "opacity 0.15s",
                    }}
                  >
                    {actionLoading && (
                      <span
                        style={{
                          width: 12,
                          height: 12,
                          border: "2px solid rgba(255,255,255,0.3)",
                          borderTopColor: "#fff",
                          borderRadius: "50%",
                          animation: "spin 0.7s linear infinite",
                          display: "inline-block",
                        }}
                      />
                    )}
                    {actionLoading
                      ? action === "approve" ? "Approving…" : "Rejecting…"
                      : action === "approve" ? "Confirm approval →" : "Confirm rejection →"}
                  </button>
                </div>
              </div>
            )}
          </div>
        )}
      </div>
    </div>
  );
}
