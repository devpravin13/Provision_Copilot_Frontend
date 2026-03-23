import { Link, useLocation } from "react-router-dom";
import { useRequests } from "../../hooks/useRequests";
import { getResources, getPendingDeletions } from "../../api/resources";
import { useState, useEffect } from "react";
import type { ResourceRow, DeletionRow } from "../../api/resources";

export default function AdminDashboard() {
  const { requests } = useRequests();
  const [resources, setResources]   = useState<ResourceRow[]>([]);
  const [deletions, setDeletions]   = useState<DeletionRow[]>([]);
  const location = useLocation();

  useEffect(() => {
    getResources().then(setResources).catch(() => {});
    getPendingDeletions().then(setDeletions).catch(() => {});
  }, []);

  const pending      = requests.filter((r) => r.status === "Pending").length;
  const provisioning = requests.filter((r) => r.status === "Provisioning").length;
  const completed    = requests.filter((r) => r.status === "Completed").length;
  const active       = resources.filter((r) => !r.isDeleted).length;
  const pendingDel   = deletions.length;

  const stats = [
    { label: "PENDING REQUESTS",    value: pending,      accent: pending > 0,      to: "/admin/requests"  },
    { label: "PROVISIONING",        value: provisioning,  accent: provisioning > 0,  to: "/admin/requests"  },
    { label: "COMPLETED",           value: completed,     accent: false,             to: "/admin/requests"  },
    { label: "ACTIVE RESOURCES",    value: active,        accent: false,             to: "/admin/resources" },
    { label: "PENDING DELETIONS",   value: pendingDel,   accent: pendingDel > 0,    to: "/admin/resources" },
  ];

  const navLinks = [
    { to: "/admin/requests",  label: "REQUESTS TABLE",  desc: "Review, approve and reject provisioning requests" },
    { to: "/admin/resources", label: "RESOURCES",       desc: "Manage provisioned resources and deletions"       },
    { to: "/admin/audit",     label: "AUDIT LOGS",      desc: "Full audit trail of all system actions"           },
  ];

  return (
    <div className="max-w-5xl mx-auto space-y-6">
      {/* Header */}
      <div>
        <h1 className="text-white font-mono font-bold text-xl tracking-tight">
          ADMIN DASHBOARD
        </h1>
        <p className="text-zinc-500 text-xs font-mono mt-0.5">
          Provision Copilot — Network Resource Management
        </p>
      </div>

      {/* Stats */}
      <div className="grid grid-cols-2 sm:grid-cols-5 gap-3">
        {stats.map((s) => (
          <Link
            key={s.label}
            to={s.to}
            className="bg-[#111] border border-[#1e1e1e] hover:border-[#2a2a2a] rounded-xl px-4 py-3 text-center transition-colors"
          >
            <div className={`text-2xl font-bold font-mono ${s.accent ? "text-[#ff7900]" : "text-white"}`}>
              {s.value}
            </div>
            <div className="text-[10px] font-mono text-zinc-600 mt-0.5 tracking-widest">
              {s.label}
            </div>
          </Link>
        ))}
      </div>

      {/* Quick nav */}
      <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
        {navLinks.map((n) => (
          <Link
            key={n.to}
            to={n.to}
            className="bg-[#111] border border-[#1e1e1e] hover:border-[#ff7900]/30 rounded-xl p-5 transition-all group"
          >
            <div className="text-white font-mono font-bold text-sm group-hover:text-[#ff7900] transition-colors">
              {n.label} →
            </div>
            <div className="text-zinc-600 font-mono text-xs mt-1.5 leading-relaxed">
              {n.desc}
            </div>
          </Link>
        ))}
      </div>

      {/* Recent pending */}
      {pending > 0 && (
        <div className="bg-[#111] border border-[#ff7900]/20 rounded-xl p-4">
          <div className="flex items-center justify-between mb-3">
            <span className="text-[11px] font-mono text-[#ff7900] tracking-widest font-semibold">
              {pending} PENDING REQUEST{pending !== 1 ? "S" : ""} AWAITING APPROVAL
            </span>
            <Link
              to="/admin/requests"
              className="text-[10px] font-mono text-[#ff7900] hover:underline"
            >
              VIEW ALL →
            </Link>
          </div>
          <div className="space-y-2">
            {requests
              .filter((r) => r.status === "Pending")
              .slice(0, 3)
              .map((r) => (
                <div
                  key={r.requestId}
                  className="flex items-center justify-between bg-[#0a0a0a] border border-[#1e1e1e] rounded-lg px-3 py-2"
                >
                  <div>
                    <span className="text-white font-mono text-xs font-semibold">
                      {r.vnetName}
                    </span>
                    <span className="text-zinc-500 font-mono text-xs ml-2">
                      · {r.userName} · {r.projectName}
                    </span>
                  </div>
                  <Link
                    to="/admin/requests"
                    className="text-[10px] font-mono text-[#ff7900] hover:underline"
                  >
                    REVIEW →
                  </Link>
                </div>
              ))}
          </div>
        </div>
      )}
    </div>
  );
}