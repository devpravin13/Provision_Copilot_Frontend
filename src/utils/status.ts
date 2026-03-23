export const STATUS_CONFIG: Record <
  string,
  { label: string; className: string; dot: string }
> = {
  Pending: {
    label: "Pending",
    className: "bg-orange-500/10 text-orange-400 border border-orange-500/20",
    dot: "bg-orange-400",
  },
  Approved: {
    label: "Approved",
    className: "bg-blue-500/10 text-blue-400 border border-blue-500/20",
    dot: "bg-blue-400",
  },
  Provisioning: {
    label: "Provisioning",
    className: "bg-blue-500/10 text-blue-400 border border-blue-500/20",
    dot: "bg-blue-400 animate-pulse",
  },
  Completed: {
    label: "Completed",
    className: "bg-green-500/10 text-green-400 border border-green-500/20",
    dot: "bg-green-400",
  },
  Failed: {
    label: "Failed",
    className: "bg-red-500/10 text-red-400 border border-red-500/20",
    dot: "bg-red-400",
  },
  Rejected: {
    label: "Rejected",
    className: "bg-red-500/10 text-red-400 border border-red-500/20",
    dot: "bg-red-400",
  },
  Deleted: {
    label: "Deleted",
    className: "bg-zinc-500/10 text-zinc-500 border border-zinc-500/20",
    dot: "bg-zinc-500",
  },
  TF_Generated: {
    label: "TF Generated",
    className: "bg-green-500/10 text-green-400 border border-green-500/20",
    dot: "bg-green-400",
  },
  Running: {
    label: "Running",
    className: "bg-blue-500/10 text-blue-400 border border-blue-500/20",
    dot: "bg-blue-400 animate-pulse",
  },
};

export const getStatusConfig = (status: string) =>
  STATUS_CONFIG[status] ?? {
    label: status,
    className: "bg-zinc-500/10 text-zinc-400 border border-zinc-500/20",
    dot: "bg-zinc-400",
  };