import { getStatusConfig } from "../../utils/status";

interface Props {
  status: string;
  size?: "sm" | "md";
}

export default function StatusBadge({ status, size = "md" }: Props) {
  const config = getStatusConfig(status);
  const isSmall = size === "sm";

  return (
    <span
      style={{
        display: "inline-flex",
        alignItems: "center",
        gap: 5,
        fontWeight: 500,
        fontFamily: "var(--sans)",
        borderRadius: 20,
        border: `1px solid ${config.borderColor}`,
        background: config.bg,
        color: config.color,
        fontSize: isSmall ? 10 : 11,
        padding: isSmall ? "2px 8px" : "4px 10px",
        lineHeight: 1.4,
        whiteSpace: "nowrap",
      }}
    >
      <span
        style={{
          width: isSmall ? 5 : 6,
          height: isSmall ? 5 : 6,
          borderRadius: "50%",
          background: config.color,
          flexShrink: 0,
          animation:
            status === "Provisioning" || status === "Running"
              ? "pulse 1.4s ease-in-out infinite"
              : "none",
        }}
      />
      {config.label}
    </span>
  );
}
