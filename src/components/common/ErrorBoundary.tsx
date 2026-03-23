import { Component, type ReactNode } from "react";

interface Props  { children: ReactNode; }
interface State  { hasError: boolean; error: string; }

export default class ErrorBoundary extends Component<Props, State> {
  constructor(props: Props) {
    super(props);
    this.state = { hasError: false, error: "" };
  }

  static getDerivedStateFromError(error: Error): State {
    return { hasError: true, error: error.message };
  }

  render() {
    if (this.state.hasError) {
      return (
        <div
          style={{
            minHeight: "100vh",
            background: "var(--bg)",
            display: "flex",
            alignItems: "center",
            justifyContent: "center",
            padding: 16,
          }}
        >
          <div
            style={{
              background: "var(--white)",
              border: "1px solid var(--line)",
              borderRadius: "var(--r3)",
              boxShadow: "var(--shadow-md)",
              padding: "40px 36px",
              maxWidth: 440,
              width: "100%",
              textAlign: "center",
            }}
          >
            {/* Icon */}
            <div
              style={{
                width: 52,
                height: 52,
                borderRadius: "50%",
                background: "var(--red-bg)",
                border: "1px solid var(--red-border)",
                display: "flex",
                alignItems: "center",
                justifyContent: "center",
                margin: "0 auto 16px",
              }}
            >
              <svg width="22" height="22" fill="none" stroke="var(--red)" viewBox="0 0 24 24">
                <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={1.5}
                  d="M12 9v3.75m-9.303 3.376c-.866 1.5.217 3.374 1.948 3.374h14.71c1.73 0 2.813-1.874 1.948-3.374L13.949 3.378c-.866-1.5-3.032-1.5-3.898 0L2.697 16.126zM12 15.75h.007v.008H12v-.008z" />
              </svg>
            </div>

            <h1
              style={{ fontSize: 17, fontWeight: 600, color: "var(--black)", marginBottom: 8 }}
            >
              Something went wrong
            </h1>
            <p
              style={{
                fontSize: 13,
                color: "var(--muted)",
                lineHeight: 1.6,
                marginBottom: 24,
                wordBreak: "break-word",
              }}
            >
              {this.state.error || "An unexpected error occurred."}
            </p>

            <button
              onClick={() => window.location.reload()}
              style={{
                fontSize: 13,
                fontWeight: 600,
                padding: "9px 22px",
                borderRadius: "var(--r)",
                background: "var(--orange)",
                color: "#fff",
                border: "none",
                cursor: "pointer",
                fontFamily: "var(--sans)",
                boxShadow: "0 2px 8px rgba(255,121,0,0.25)",
                transition: "opacity 0.15s",
              }}
              onMouseEnter={(e) => ((e.currentTarget.style.opacity = "0.88"))}
              onMouseLeave={(e) => ((e.currentTarget.style.opacity = "1"))}
            >
              Reload page
            </button>
          </div>
        </div>
      );
    }

    return this.props.children;
  }
}
