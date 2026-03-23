import { getStatusConfig } from "../../utils/status";

interface Props {
  status: string;
  size?: "sm" | "md";
}

export default function StatusBadge({ status, size = "md" }: Props) {
  const config = getStatusConfig(status);
  const textSize = size === "sm" ? "text-[10px]" : "text-[11px]";
  const padding  = size === "sm" ? "px-1.5 py-0.5" : "px-2 py-0.5";

  return (
    <span
      className={`inline-flex items-center gap-1.5 font-mono font-medium rounded-full ${textSize} ${padding} ${config.className}`}
    >
      <span className={`w-1.5 h-1.5 rounded-full flex-shrink-0 ${config.dot}`} />
      {config.label}
    </span>
  );
}