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

const handlePrint = () => {
  if (!detail) return;

  const printWindow = window.open("", "_blank", "width=900,height=700");
  if (!printWindow) return;

  const vnetAddresses = detail.vnetAddresses.map(a => `<span class="tag">${a}</span>`).join("");

  const subnetsRows = detail.subnets.map(s => `
    <tr>
      <td>${s.subnetName || "—"}</td>
      <td>${s.subnetAddress}</td>
      <td>${s.subnetType}</td>
      <td>${s.subnetShortName}</td>
    </tr>
  `).join("");

  const timelineItems = detail.statusHistory.map(h => `
    <li>
      <div class="dot"></div>
      <div>
        <div class="tl-status">${h.status}</div>
        <div class="tl-meta">${h.changedBy ? `by ${h.changedBy} · ` : ""}${h.changedAt ? new Date(h.changedAt).toLocaleString() : ""}</div>
      </div>
    </li>
  `).join("");

  const provisionedBlock = detail.provisionedResource ? `
    <div class="section-title">PROVISIONED RESOURCE</div>
    <div class="grid">
      <div class="card"><div class="card-label">RESOURCE ID</div><div class="card-value">#${detail.provisionedResource.resourceId}</div></div>
      <div class="card"><div class="card-label">IP / CIDR</div><div class="card-value">${detail.provisionedResource.ipAddress}</div></div>
      <div class="card"><div class="card-label">TF STATE</div><div class="card-value">${detail.provisionedResource.tfState ?? "—"}</div></div>
      <div class="card"><div class="card-label">ALLOCATED</div><div class="card-value">${detail.provisionedResource.allocatedAt ? new Date(detail.provisionedResource.allocatedAt).toLocaleDateString() : "—"}</div></div>
      <div class="card"><div class="card-label">RESOURCE NAME</div><div class="card-value">${detail.provisionedResource.resourceName}</div></div>
      <div class="card"><div class="card-label">EXPIRY</div><div class="card-value">${detail.provisionedResource.expiryAt ? new Date(detail.provisionedResource.expiryAt).toLocaleDateString() : "No expiry"}</div></div>
    </div>
  ` : "";

  const pipelineBlock = (detail.pipelineStatus || detail.githubRunId) ? `
    <div class="section-title">PIPELINE</div>
    <div class="grid">
      <div class="card"><div class="card-label">STATUS</div><div class="card-value">${detail.pipelineStatus ?? "—"}</div></div>
      <div class="card"><div class="card-label">STARTED</div><div class="card-value">${detail.pipelineStartedAt ? new Date(detail.pipelineStartedAt).toLocaleString() : "—"}</div></div>
      <div class="card"><div class="card-label">COMPLETED</div><div class="card-value">${detail.pipelineCompletedAt ? new Date(detail.pipelineCompletedAt).toLocaleString() : "—"}</div></div>
      <div class="card"><div class="card-label">GITHUB RUN</div><div class="card-value"><a href="${detail.githubRunUrl ?? ""}">${detail.githubRunId ?? "—"}</a></div></div>
    </div>
  ` : "";

  const yamlBlock = detail.lldYaml ? `
    <div class="section-title">YAML CONFIGURATION</div>
    <pre>${detail.lldYaml}</pre>
  ` : "";

  printWindow.document.write(`
    <!DOCTYPE html>
    <html>
      <head>
        <title>LLD Report — ${detail.vnetName ?? "Request"}</title>
        <style>
          * { box-sizing: border-box; margin: 0; padding: 0; }
          body { font-family: 'Courier New', monospace; font-size: 12px; color: #000; background: #fff; padding: 32px; }
          h1 { font-size: 18px; font-weight: bold; margin-bottom: 6px; }
          p  { font-size: 12px; color: #555; margin-bottom: 4px; }
          hr { border: none; border-top: 1px solid #ccc; margin: 20px 0; }
          .section-title { font-size: 10px; text-transform: uppercase; letter-spacing: 0.1em; color: #888; margin-bottom: 8px; margin-top: 20px; font-weight: bold; }
          .grid { display: grid; grid-template-columns: repeat(4, 1fr); gap: 8px; margin-bottom: 8px; }
          .grid-3 { display: grid; grid-template-columns: repeat(3, 1fr); gap: 8px; margin-bottom: 8px; }
          .card { border: 1px solid #ddd; border-radius: 4px; padding: 8px 10px; }
          .card-label { font-size: 9px; text-transform: uppercase; letter-spacing: 0.08em; color: #999; margin-bottom: 3px; }
          .card-value { font-size: 11px; font-weight: 600; color: #111; word-break: break-all; }
          .tags { display: flex; flex-wrap: wrap; gap: 6px; margin-bottom: 8px; }
          .tag { border: 1px solid #ccc; border-radius: 4px; padding: 4px 10px; font-size: 11px; }
          table { width: 100%; border-collapse: collapse; font-size: 11px; margin-bottom: 8px; }
          th { background: #f5f5f5; padding: 7px 10px; text-align: left; font-size: 10px; text-transform: uppercase; letter-spacing: 0.06em; color: #666; border-bottom: 1px solid #ddd; }
          td { padding: 7px 10px; border-bottom: 1px solid #eee; color: #222; word-break: break-all; }
          pre { background: #f8f8f8; border: 1px solid #ddd; border-radius: 4px; padding: 14px; font-size: 10px; white-space: pre-wrap; word-break: break-all; line-height: 1.6; }
          .timeline { list-style: none; padding: 0; }
          .timeline li { display: flex; gap: 12px; padding-bottom: 14px; }
          .dot { width: 8px; height: 8px; border-radius: 50%; background: #ff7900; margin-top: 3px; flex-shrink: 0; }
          .tl-status { font-size: 12px; font-weight: 700; }
          .tl-meta { font-size: 10px; color: #888; margin-top: 2px; }
          a { color: #ff7900; word-break: break-all; }
        </style>
      </head>
      <body>
        <h1>PROVISION COPILOT — LLD REPORT</h1>
        <p>${detail.vnetName} · Request #${detail.requestId} · ${detail.status}</p>
        <p style="color:#999; font-size:10px;">Generated: ${new Date().toLocaleString()}</p>
        <hr />

        <div class="section-title">REQUEST DETAILS</div>
        <div class="grid">
          <div class="card"><div class="card-label">REQUEST ID</div><div class="card-value">#${detail.requestId}</div></div>
          <div class="card"><div class="card-label">STATUS</div><div class="card-value">${detail.status}</div></div>
          <div class="card"><div class="card-label">SUBMITTED</div><div class="card-value">${detail.createdAt ? new Date(detail.createdAt).toLocaleString() : "—"}</div></div>
          <div class="card"><div class="card-label">APPROVED AT</div><div class="card-value">${detail.approvedAt ? new Date(detail.approvedAt).toLocaleString() : "—"}</div></div>
          <div class="card"><div class="card-label">USER</div><div class="card-value">${detail.userName}</div></div>
          <div class="card"><div class="card-label">PROJECT</div><div class="card-value">${detail.projectName}</div></div>
          <div class="card"><div class="card-label">ENVIRONMENT</div><div class="card-value">${detail.environment?.toUpperCase()}</div></div>
          <div class="card"><div class="card-label">APPROVED BY</div><div class="card-value">${detail.approvedByName ?? "—"}</div></div>
        </div>

        ${provisionedBlock}
        ${pipelineBlock}

        <hr />

        <div class="section-title">VNET CONFIGURATION</div>
        <div class="grid-3">
          <div class="card"><div class="card-label">VNET NAME</div><div class="card-value">${detail.vnetName}</div></div>
          <div class="card"><div class="card-label">CUSTOMER</div><div class="card-value">${detail.customerName}</div></div>
          <div class="card"><div class="card-label">BUSINESS UNIT</div><div class="card-value">${detail.businessUnit?.toUpperCase()}</div></div>
          <div class="card"><div class="card-label">LOCATION</div><div class="card-value">${detail.location}</div></div>
          <div class="card"><div class="card-label">NETWORK TYPE</div><div class="card-value">${detail.networkType?.toUpperCase()}</div></div>
          <div class="card"><div class="card-label">ENVIRONMENT</div><div class="card-value">${detail.environment?.toUpperCase()}</div></div>
          <div class="card"><div class="card-label">RESOURCE GROUP</div><div class="card-value">${detail.resourceGroup}</div></div>
          <div class="card"><div class="card-label">SUBSCRIPTION</div><div class="card-value">${detail.subscriptionId}</div></div>
        </div>

        ${detail.vnetAddresses.length > 0 ? `
          <div class="section-title">ADDRESS SPACES</div>
          <div class="tags">${vnetAddresses}</div>
        ` : ""}

        ${detail.subnets.length > 0 ? `
          <div class="section-title">SUBNETS (${detail.subnets.length})</div>
          <table>
            <thead>
              <tr>
                <th>SUBNET NAME</th>
                <th>ADDRESS</th>
                <th>TYPE</th>
                <th>SHORT NAME</th>
              </tr>
            </thead>
            <tbody>${subnetsRows}</tbody>
          </table>
        ` : ""}

        ${yamlBlock}

        <hr />

        <div class="section-title">STATUS TIMELINE</div>
        <ul class="timeline">${timelineItems}</ul>

      </body>
    </html>
  `);

  printWindow.document.close();
  printWindow.focus();
  setTimeout(() => {
    printWindow.print();
    printWindow.close();
  }, 500);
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
    } finally {
      setActionLoading(false);
    }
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
    } finally {
      setActionLoading(false);
    }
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

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center p-4">
      {/* Backdrop */}
      <div className="absolute inset-0 bg-black/75 backdrop-blur-sm" onClick={onClose} />

      {/* Modal */}
      <div className="relative bg-[#111] border border-[#222] rounded-xl shadow-2xl w-full max-w-3xl max-h-[90vh] flex flex-col">

        {/* Header */}
        <div className="flex items-start justify-between px-5 py-4 border-b border-[#1e1e1e] flex-shrink-0 no-print">
          <div className="min-w-0 flex-1">
            <div className="flex items-center gap-3 flex-wrap">
              <span className="text-white font-mono font-bold text-sm truncate">
                {loading ? "Loading..." : detail?.vnetName ?? `Request #${requestId}`}
              </span>
              {detail && <StatusBadge status={detail.status} />}
            </div>
            <div className="flex items-center gap-3 mt-1 flex-wrap">
              {detail && (
                <>
                  <span className="text-zinc-600 font-mono text-xs">#{detail.requestId}</span>
                  <span className="text-zinc-600 font-mono text-xs">{detail.userName}</span>
                  <span className="text-zinc-600 font-mono text-xs">{detail.projectName}</span>
                  <span className="text-zinc-600 font-mono text-xs">{detail.environment?.toUpperCase()}</span>
                </>
              )}
            </div>
          </div>
          <div className="flex items-center gap-2 ml-4 flex-shrink-0">
            {detail && (
              <button
                onClick={() => handlePrint()}
                className="text-zinc-600 hover:text-[#ff7900] transition-colors text-[10px] font-mono border border-[#2a2a2a] hover:border-[#ff7900]/40 px-2.5 py-1 rounded-lg"
              >
                🖨 PRINT
              </button>
            )}
            <button
              onClick={onClose}
              className="text-zinc-600 hover:text-white transition-colors"
            >
              <svg className="w-5 h-5" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M6 18L18 6M6 6l12 12" />
              </svg>
            </button>
          </div>
        </div>

        {/* Tabs */}
        <div className="flex border-b border-[#1e1e1e] flex-shrink-0 no-print">
          {(["info", "vnet", "timeline"] as const).map((t) => (
            <button
              key={t}
              onClick={() => setTab(t)}
              className={`px-5 py-2.5 text-[11px] font-mono tracking-widest transition-colors border-b-2 ${
                tab === t
                  ? "border-[#ff7900] text-[#ff7900]"
                  : "border-transparent text-zinc-600 hover:text-zinc-300"
              }`}
            >
              {t === "info" ? "REQUEST INFO" : t === "vnet" ? "VNET & SUBNETS" : "TIMELINE"}
            </button>
          ))}
        </div>

        {/* Printable body */}
        <div ref={printRef} className="overflow-y-auto flex-1 p-5">

          {/* Print-only header */}
          <div className="hidden print:block mb-6">
            <h1 className="text-xl font-bold font-mono">PROVISION COPILOT — LLD REPORT</h1>
            <p className="text-sm font-mono mt-1">
              {detail?.vnetName} · Request #{detail?.requestId} · {detail?.status}
            </p>
            <p className="text-xs font-mono text-gray-500 mt-0.5">
              Generated: {new Date().toLocaleString()}
            </p>
            <hr className="my-4" />
          </div>

          {loading ? (
            <div className="space-y-3">
              {[1, 2, 3, 4].map((i) => (
                <div key={i} className="h-14 bg-[#0d0d0d] rounded-lg animate-pulse" />
              ))}
            </div>
          ) : error ? (
            <div className="text-center py-10">
              <p className="text-red-400 font-mono text-sm">{error}</p>
            </div>
          ) : detail ? (
            <>
              {/* ── REQUEST INFO TAB ── */}
              {tab === "info" && (
                <div className="space-y-4">
                  <div>
                    <p className="text-[10px] font-mono text-zinc-600 tracking-widest mb-2">REQUEST DETAILS</p>
                    <div className="grid grid-cols-2 sm:grid-cols-4 gap-2">
                      {[
                        { label: "REQUEST ID",  value: `#${detail.requestId}` },
                        { label: "STATUS",      value: <StatusBadge status={detail.status} size="sm" /> },
                        { label: "SUBMITTED",   value: formatDate(detail.createdAt) },
                        { label: "APPROVED AT", value: formatDate(detail.approvedAt) },
                        { label: "USER",        value: detail.userName },
                        { label: "PROJECT",     value: detail.projectName },
                        { label: "ENVIRONMENT", value: detail.environment?.toUpperCase() },
                        { label: "APPROVED BY", value: detail.approvedByName ?? "—" },
                      ].map((item) => (
                        <div key={item.label} className="bg-[#0a0a0a] border border-[#1e1e1e] rounded-lg px-3 py-2.5">
                          <div className="text-[10px] font-mono text-zinc-600 mb-1 tracking-widest">{item.label}</div>
                          <div className="text-xs font-mono text-zinc-200">{item.value}</div>
                        </div>
                      ))}
                    </div>
                  </div>

                  {/* Provisioned resource */}
                  {detail.provisionedResource && (
                    <div>
                      <p className="text-[10px] font-mono text-zinc-600 tracking-widest mb-2">PROVISIONED RESOURCE</p>
                      <div className="grid grid-cols-2 sm:grid-cols-4 gap-2">
                        {[
                          { label: "RESOURCE ID",   value: `#${detail.provisionedResource.resourceId}` },
                          { label: "IP / CIDR",     value: detail.provisionedResource.ipAddress },
                          { label: "TF STATE",      value: detail.provisionedResource.tfState ?? "—" },
                          { label: "ALLOCATED",     value: formatDateShort(detail.provisionedResource.allocatedAt) },
                          { label: "EXPIRY",        value: <span className={expiry.className}>{expiry.label}</span> },
                          { label: "RESOURCE NAME", value: detail.provisionedResource.resourceName },
                        ].map((item) => (
                          <div key={item.label} className="bg-[#0a0a0a] border border-[#1e1e1e] rounded-lg px-3 py-2.5">
                            <div className="text-[10px] font-mono text-zinc-600 mb-1 tracking-widest">{item.label}</div>
                            <div className="text-xs font-mono text-zinc-200">{item.value}</div>
                          </div>
                        ))}
                      </div>
                    </div>
                  )}

                  {/* Pipeline */}
                  {(detail.pipelineStatus || detail.githubRunId) && (
                    <div>
                      <p className="text-[10px] font-mono text-zinc-600 tracking-widest mb-2">PIPELINE</p>
                      <div className="bg-[#0a0a0a] border border-[#1e1e1e] rounded-lg px-4 py-3">
                        <div className="flex items-center justify-between flex-wrap gap-3">
                          <div className="flex items-center gap-4 flex-wrap">
                            <div>
                              <div className="text-[10px] font-mono text-zinc-600 mb-1">STATUS</div>
                              <StatusBadge status={detail.pipelineStatus ?? "—"} size="sm" />
                            </div>
                            {detail.pipelineStartedAt && (
                              <div>
                                <div className="text-[10px] font-mono text-zinc-600 mb-1">STARTED</div>
                                <div className="text-xs font-mono text-zinc-300">{formatDate(detail.pipelineStartedAt)}</div>
                              </div>
                            )}
                            {detail.pipelineCompletedAt && (
                              <div>
                                <div className="text-[10px] font-mono text-zinc-600 mb-1">COMPLETED</div>
                                <div className="text-xs font-mono text-zinc-300">{formatDate(detail.pipelineCompletedAt)}</div>
                              </div>
                            )}
                          </div>
                          {githubUrl && (
                            <a href={githubUrl} target="_blank" rel="noopener noreferrer" className="text-[10px] font-mono text-[#ff7900] hover:underline border border-[#ff7900]/20 px-3 py-1.5 rounded transition-all no-print">
                              VIEW ON GITHUB →
                            </a>
                          )}
                          {githubUrl && (
                            <span className="hidden print:inline text-xs font-mono text-gray-600">
                              GitHub: {githubUrl}
                            </span>
                          )}
                        </div>
                      </div>
                    </div>
                  )}
                </div>
              )}

              {/* ── VNET & SUBNETS TAB ── */}
              {tab === "vnet" && (
                <div className="space-y-4">
                  <div>
                    <p className="text-[10px] font-mono text-zinc-600 tracking-widest mb-2">VNET CONFIGURATION</p>
                    <div className="grid grid-cols-2 sm:grid-cols-3 gap-2">
                      {[
                        { label: "VNET NAME",      value: detail.vnetName },
                        { label: "CUSTOMER",       value: detail.customerName },
                        { label: "BUSINESS UNIT",  value: detail.businessUnit?.toUpperCase() },
                        { label: "LOCATION",       value: detail.location },
                        { label: "NETWORK TYPE",   value: detail.networkType?.toUpperCase() },
                        { label: "ENVIRONMENT",    value: detail.environment?.toUpperCase() },
                        { label: "RESOURCE GROUP", value: detail.resourceGroup },
                        { label: "SUBSCRIPTION",   value: detail.subscriptionId },
                      ].map((item) => (
                        <div key={item.label} className="bg-[#0a0a0a] border border-[#1e1e1e] rounded-lg px-3 py-2.5">
                          <div className="text-[10px] font-mono text-zinc-600 mb-1 tracking-widest">{item.label}</div>
                          <div className="text-xs font-mono text-zinc-200 truncate" title={item.value}>{item.value || "—"}</div>
                        </div>
                      ))}
                    </div>
                  </div>

                  {/* Address spaces */}
                  {detail.vnetAddresses.length > 0 && (
                    <div>
                      <p className="text-[10px] font-mono text-zinc-600 tracking-widest mb-2">ADDRESS SPACES</p>
                      <div className="flex flex-wrap gap-2">
                        {detail.vnetAddresses.map((addr, i) => (
                          <span key={i} className="text-xs font-mono text-zinc-300 bg-[#0a0a0a] border border-[#2a2a2a] px-3 py-1.5 rounded-lg">
                            {addr}
                          </span>
                        ))}
                      </div>
                    </div>
                  )}

                  {/* Subnets */}
                  {detail.subnets.length > 0 && (
                    <div>
                      <p className="text-[10px] font-mono text-zinc-600 tracking-widest mb-2">
                        SUBNETS ({detail.subnets.length})
                      </p>
                      <div className="border border-[#1e1e1e] rounded-lg overflow-hidden">
                        <div className="grid grid-cols-12 gap-2 px-3 py-2 bg-[#0a0a0a] border-b border-[#1e1e1e]">
                          <div className="col-span-5 text-[10px] font-mono text-zinc-600 tracking-widest">SUBNET NAME</div>
                          <div className="col-span-3 text-[10px] font-mono text-zinc-600 tracking-widest">ADDRESS</div>
                          <div className="col-span-2 text-[10px] font-mono text-zinc-600 tracking-widest">TYPE</div>
                          <div className="col-span-2 text-[10px] font-mono text-zinc-600 tracking-widest">SHORT</div>
                        </div>
                        {detail.subnets.map((s, i) => (
                          <div key={i} className="grid grid-cols-12 gap-2 px-3 py-2.5 border-b border-[#1a1a1a] last:border-0 hover:bg-[#0d0d0d] transition-colors">
                            <div className="col-span-5 text-xs font-mono text-zinc-300 truncate" title={s.subnetName}>{s.subnetName || "—"}</div>
                            <div className="col-span-3 text-xs font-mono text-zinc-400">{s.subnetAddress}</div>
                            <div className="col-span-2 text-xs font-mono text-zinc-500">{s.subnetType}</div>
                            <div className="col-span-2 text-xs font-mono text-zinc-500">{s.subnetShortName}</div>
                          </div>
                        ))}
                      </div>
                    </div>
                  )}

                  {/* YAML */}
                  {detail.lldYaml && (
                    <div>
                      <div className="flex items-center justify-between mb-2">
                        <p className="text-[10px] font-mono text-zinc-600 tracking-widest">YAML CONFIGURATION</p>
                        <button
                          onClick={handleCopyYaml}
                          className="text-[10px] font-mono text-[#ff7900] hover:underline border border-[#ff7900]/20 px-2 py-1 rounded transition-all no-print"
                        >
                          {copied ? "✓ COPIED" : "COPY"}
                        </button>
                      </div>
                      <pre className="bg-[#0a0a0a] border border-[#1e1e1e] rounded-lg p-4 text-xs font-mono text-zinc-300 overflow-x-auto whitespace-pre leading-relaxed max-h-64 print:max-h-none">
                        {detail.lldYaml}
                      </pre>
                    </div>
                  )}

                  {detail.subnets.length === 0 && detail.vnetAddresses.length === 0 && (
                    <div className="text-center py-10">
                      <p className="text-zinc-600 font-mono text-sm">No VNet details available.</p>
                    </div>
                  )}
                </div>
              )}

              {/* ── TIMELINE TAB ── */}
              {tab === "timeline" && (
                <div>
                  {detail.statusHistory.length === 0 ? (
                    <div className="text-center py-12">
                      <p className="text-zinc-600 font-mono text-sm">No status history available.</p>
                    </div>
                  ) : (
                    <div className="space-y-0">
                      {detail.statusHistory.map((h, i) => (
                        <div key={i} className="flex gap-4">
                          <div className="flex flex-col items-center">
                            <div className="w-2.5 h-2.5 rounded-full bg-[#ff7900] mt-0.5 flex-shrink-0" />
                            {i < detail.statusHistory.length - 1 && (
                              <div className="w-px flex-1 bg-[#2a2a2a] my-1" />
                            )}
                          </div>
                          <div className="pb-4 min-w-0">
                            <div className="flex items-center gap-2 flex-wrap">
                              <StatusBadge status={h.status} size="sm" />
                              {h.changedBy && (
                                <span className="text-zinc-600 font-mono text-[10px]">
                                  by {h.changedBy}
                                </span>
                              )}
                            </div>
                            <div className="text-zinc-600 font-mono text-[10px] mt-0.5">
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

        {/* Footer — approve/reject */}
        {detail?.status === "Pending" && (
          <div className="border-t border-[#1e1e1e] px-5 py-4 flex-shrink-0 bg-[#0d0d0d] rounded-b-xl no-print">
            {action === null ? (
              <div className="flex items-center justify-between">
                <span className="text-zinc-600 font-mono text-xs">
                  This request is awaiting your decision.
                </span>
                <div className="flex gap-2">
                  <button
                    onClick={() => { setAction("reject"); setActionInput(""); }}
                    className="text-xs font-mono font-bold text-red-400 hover:text-red-300 border border-red-500/20 hover:border-red-500/40 px-4 py-2 rounded-lg transition-all"
                  >
                    ✕ REJECT
                  </button>
                  <button
                    onClick={() => { setAction("approve"); setActionInput(""); }}
                    className="text-xs font-mono font-bold text-black bg-[#ff7900] hover:bg-[#e86e00] px-4 py-2 rounded-lg transition-all"
                  >
                    ✓ APPROVE
                  </button>
                </div>
              </div>
            ) : (
              <div className="space-y-3">
                <div className="flex items-center justify-between">
                  <span className={`text-xs font-mono font-bold ${
                    action === "approve" ? "text-green-400" : "text-red-400"
                  }`}>
                    {action === "approve" ? "✓ APPROVING REQUEST" : "✕ REJECTING REQUEST"}
                  </span>
                  <button
                    onClick={() => setAction(null)}
                    className="text-zinc-600 hover:text-white font-mono text-xs transition-colors"
                  >
                    CANCEL
                  </button>
                </div>
                <textarea
                  value={actionInput}
                  onChange={(e) => setActionInput(e.target.value)}
                  placeholder={
                    action === "approve"
                      ? "Comment (optional)"
                      : "Reason (optional)"
                  }
                  rows={2}
                  className="w-full bg-[#0a0a0a] border border-[#2a2a2a] rounded-lg px-3 py-2 text-sm text-white font-mono placeholder:text-zinc-700 focus:outline-none focus:border-[#ff7900] transition-colors resize-none"
                />
                <div className="flex justify-end">
                  <button
                    onClick={action === "approve" ? handleApprove : handleReject}
                    disabled={actionLoading}
                    className={`text-xs font-mono font-bold px-6 py-2 rounded-lg transition-all disabled:opacity-50 ${
                      action === "approve"
                        ? "bg-[#ff7900] hover:bg-[#e86e00] text-black"
                        : "bg-red-500/90 hover:bg-red-500 text-white"
                    }`}
                  >
                    {actionLoading ? (
                      <span className="flex items-center gap-2">
                        <span className="w-3 h-3 border-2 border-current/30 border-t-current rounded-full animate-spin" />
                        {action === "approve" ? "APPROVING..." : "REJECTING..."}
                      </span>
                    ) : (
                      action === "approve" ? "CONFIRM APPROVE →" : "CONFIRM REJECT →"
                    )}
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