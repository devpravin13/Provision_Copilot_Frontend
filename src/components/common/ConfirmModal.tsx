import { useState, useEffect } from "react";

interface Props {
  isOpen:           boolean;
  title:            string;
  message:          string;
  confirmLabel?:    string;
  cancelLabel?:     string;
  danger?:          boolean;
  withInput?:       boolean;
  inputLabel?:      string;
  inputPlaceholder?: string;
  onConfirm:        (value?: string) => void;
  onCancel:         () => void;
}

export default function ConfirmModal({
  isOpen,
  title,
  message,
  confirmLabel  = "Confirm",
  cancelLabel   = "Cancel",
  danger        = false,
  withInput     = false,
  inputLabel    = "Comment (optional)",
  inputPlaceholder = "",
  onConfirm,
  onCancel,
}: Props) {
  const [value, setValue] = useState("");

  useEffect(() => {
    if (!isOpen) setValue("");
  }, [isOpen]);

  useEffect(() => {
    const handler = (e: KeyboardEvent) => { if (e.key === "Escape") onCancel(); };
    document.addEventListener("keydown", handler);
    return () => document.removeEventListener("keydown", handler);
  }, [onCancel]);

  if (!isOpen) return null;

  return (
    /* Backdrop */
    <div
      style={{
        position: "fixed",
        inset: 0,
        zIndex: 1000,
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
        onClick={onCancel}
      />

      {/* Modal card */}
      <div
        style={{
          position: "relative",
          background: "var(--white)",
          border: "1px solid var(--line)",
          borderRadius: "var(--r3)",
          boxShadow: "var(--shadow-lg)",
          width: "100%",
          maxWidth: 460,
          animation: "fadeIn 0.18s ease",
        }}
      >
        {/* Header */}
        <div
          style={{
            padding: "18px 24px",
            borderBottom: "1px solid var(--line2)",
            display: "flex",
            alignItems: "flex-start",
            justifyContent: "space-between",
            gap: 12,
          }}
        >
          <div>
            <h3
              style={{ fontSize: 15, fontWeight: 600, color: "var(--black)", marginBottom: 4 }}
            >
              {title}
            </h3>
            <p
              style={{ fontSize: 13, color: "var(--muted)", lineHeight: 1.6 }}
            >
              {message}
            </p>
          </div>
          <button
            onClick={onCancel}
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
              flexShrink: 0,
              marginTop: 2,
            }}
          >
            ✕
          </button>
        </div>

        {/* Body */}
        <div style={{ padding: "20px 24px" }}>
          {withInput && (
            <div style={{ marginBottom: 20 }}>
              <label
                style={{
                  display: "block",
                  fontSize: 12,
                  fontWeight: 500,
                  color: "var(--text)",
                  marginBottom: 6,
                }}
              >
                {inputLabel}
              </label>
              <textarea
                value={value}
                onChange={(e) => setValue(e.target.value)}
                placeholder={inputPlaceholder}
                rows={3}
                style={{
                  width: "100%",
                  background: "var(--bg)",
                  border: "1px solid var(--line)",
                  borderRadius: "var(--r)",
                  padding: "10px 12px",
                  fontSize: 13,
                  color: "var(--text)",
                  fontFamily: "var(--sans)",
                  resize: "vertical",
                  outline: "none",
                  lineHeight: 1.6,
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
            </div>
          )}

          {/* Actions */}
          <div style={{ display: "flex", gap: 8, justifyContent: "flex-end" }}>
            <button
              onClick={onCancel}
              style={{
                fontSize: 13,
                fontWeight: 500,
                padding: "8px 16px",
                borderRadius: "var(--r)",
                border: "1px solid var(--line)",
                background: "var(--white)",
                color: "var(--muted)",
                cursor: "pointer",
                transition: "all 0.15s",
                fontFamily: "var(--sans)",
              }}
              onMouseEnter={(e) => {
                (e.target as HTMLButtonElement).style.borderColor = "var(--hint)";
                (e.target as HTMLButtonElement).style.color = "var(--text)";
              }}
              onMouseLeave={(e) => {
                (e.target as HTMLButtonElement).style.borderColor = "var(--line)";
                (e.target as HTMLButtonElement).style.color = "var(--muted)";
              }}
            >
              {cancelLabel}
            </button>
            <button
              onClick={() => onConfirm(withInput ? value : undefined)}
              style={{
                fontSize: 13,
                fontWeight: 500,
                padding: "8px 18px",
                borderRadius: "var(--r)",
                border: "none",
                background: danger ? "var(--red)" : "var(--orange)",
                color: "#fff",
                cursor: "pointer",
                transition: "all 0.15s",
                fontFamily: "var(--sans)",
              }}
              onMouseEnter={(e) => {
                (e.target as HTMLButtonElement).style.opacity = "0.88";
              }}
              onMouseLeave={(e) => {
                (e.target as HTMLButtonElement).style.opacity = "1";
              }}
            >
              {confirmLabel}
            </button>
          </div>
        </div>
      </div>
    </div>
  );
}
