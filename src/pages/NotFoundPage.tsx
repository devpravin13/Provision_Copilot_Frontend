import { Link, useNavigate } from "react-router-dom";
import { useAuth } from "../hooks/useAuth";

export default function NotFoundPage() {
  const { role }  = useAuth();
  const navigate  = useNavigate();
  const home      = role === "Admin" ? "/admin/dashboard" : "/dashboard";

  return (
    <div
      style={{
        minHeight: "100vh",
        background: "var(--bg)",
        display: "flex",
        alignItems: "center",
        justifyContent: "center",
        padding: 16,
        position: "relative",
        overflow: "hidden",
      }}
    >
      {/* Subtle grid */}
      <div
        style={{
          position: "absolute",
          inset: 0,
          backgroundImage:
            "linear-gradient(rgba(255,121,0,0.04) 1px, transparent 1px), linear-gradient(90deg, rgba(255,121,0,0.04) 1px, transparent 1px)",
          backgroundSize: "40px 40px",
          pointerEvents: "none",
        }}
      />

      <div style={{ position: "relative", textAlign: "center", maxWidth: 420 }}>

        {/* Card */}
        <div
          style={{
            background: "var(--white)",
            border: "1px solid var(--line)",
            borderRadius: "var(--r3)",
            boxShadow: "var(--shadow-md)",
            padding: "48px 40px",
          }}
        >
          {/* Big 404 */}
          <div
            style={{
              fontFamily: "var(--mono)",
              fontSize: 80,
              fontWeight: 500,
              color: "var(--orange-mid)",
              lineHeight: 1,
              marginBottom: 16,
              letterSpacing: "-0.04em",
            }}
          >
            404
          </div>

          {/* Orange accent bar */}
          <div
            style={{
              width: 40,
              height: 3,
              background: "var(--orange)",
              borderRadius: 2,
              margin: "0 auto 20px",
            }}
          />

          <h1
            style={{
              fontSize: 18,
              fontWeight: 600,
              color: "var(--black)",
              letterSpacing: "-0.01em",
              marginBottom: 8,
            }}
          >
            Page not found
          </h1>
          <p
            style={{
              fontSize: 13,
              color: "var(--muted)",
              lineHeight: 1.6,
              marginBottom: 28,
            }}
          >
            The page you're looking for doesn't exist or you don't have access to it.
          </p>

          <div style={{ display: "flex", gap: 10, justifyContent: "center" }}>
            <button
              onClick={() => navigate(-1)}
              style={{
                fontSize: 13,
                fontWeight: 500,
                padding: "9px 18px",
                borderRadius: "var(--r)",
                border: "1px solid var(--line)",
                background: "var(--white)",
                color: "var(--muted)",
                cursor: "pointer",
                transition: "all 0.15s",
                fontFamily: "var(--sans)",
              }}
              onMouseEnter={(e) => {
                (e.currentTarget.style.borderColor = "var(--hint)");
                (e.currentTarget.style.color = "var(--text)");
              }}
              onMouseLeave={(e) => {
                (e.currentTarget.style.borderColor = "var(--line)");
                (e.currentTarget.style.color = "var(--muted)");
              }}
            >
              ← Go back
            </button>
            <Link
              to={home}
              style={{
                fontSize: 13,
                fontWeight: 600,
                padding: "9px 18px",
                borderRadius: "var(--r)",
                background: "var(--orange)",
                color: "#fff",
                textDecoration: "none",
                transition: "opacity 0.15s",
                boxShadow: "0 2px 8px rgba(255,121,0,0.25)",
              }}
              onMouseEnter={(e) => ((e.currentTarget as HTMLAnchorElement).style.opacity = "0.88")}
              onMouseLeave={(e) => ((e.currentTarget as HTMLAnchorElement).style.opacity = "1")}
            >
              Go to dashboard →
            </Link>
          </div>
        </div>

        <p style={{ fontSize: 11, color: "var(--hint)", marginTop: 16 }}>
          ProvisionCopilot · v1.0.0 · OBI International
        </p>
      </div>
    </div>
  );
}
