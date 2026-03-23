import { NavLink, useLocation } from "react-router-dom";
import { useAuth } from "../../hooks/useAuth";

interface Props {
  open:        boolean;
  onClose:     () => void;
  width:       number;
  navbarHeight: number;
}

/* ─── Brand icon helper ─────────────────────────────────────────────
   Icons live in /public/icons/
   Names provided by the client:
     Dashboard (user)  → apps-ui-round.png
     New Request       → clipboard-reminders.png
     Dashboard (admin) → apps-ui-round.png
     Requests          → clipboard-reminders.png
     Resources         → database.png
     Audit logs        → layers.png
     (Admin new req)   → form-plus-small.png   [used on admin nav if added]
─────────────────────────────────────────────────────────────────── */
function NavIcon({ src, active }: { src: string; active: boolean }) {
  return (
    <img
      src={`/icons/${src}`}
      alt=""
      width={18}
      height={18}
      style={{
        objectFit:  "contain",
        flexShrink: 0,
        opacity:    active ? 1 : 0.45,
        filter:     active
          ? "invert(50%) sepia(100%) saturate(500%) hue-rotate(0deg) brightness(110%)"   /* orange tint */
          : "none",
        transition: "all 0.15s",
      }}
    />
  );
}

const userLinks = [
  { to: "/dashboard",             label: "My resources", icon: "apps-ui-round.png"       },
  { to: "/dashboard/new-request", label: "New request",  icon: "clipboard-reminders.png" },
];

const adminLinks = [
  { to: "/admin/dashboard",  label: "Dashboard",  icon: "apps-ui-round.png"       },
  { to: "/admin/requests",   label: "Requests",   icon: "clipboard-reminders.png" },
  { to: "/admin/resources",  label: "Resources",  icon: "database.png"            },
  { to: "/admin/audit",      label: "Audit logs", icon: "layers.png"              },
];

export default function Sidebar({ open, onClose, width, navbarHeight }: Props) {
  const { role } = useAuth();
  const location = useLocation();
  const links = role === "Admin" ? adminLinks : userLinks;

  return (
    <aside
      style={{
        width,
        background: "var(--white)",
        borderRight: "1px solid var(--line)",
        display:       "flex",
        flexDirection: "column",
        flexShrink:    0,
        padding:       "18px 10px 16px",
        position:      "fixed",
        top:           navbarHeight,
        left:          0,
        bottom:        0,
        zIndex:        100,
        transform:     open ? "translateX(0)" : "translateX(-100%)",
        transition:    "transform 0.22s ease",
        overflowY:     "auto",
      }}
    >
      {/* Section label */}
      <div
        style={{
          fontSize:      11,
          fontWeight:    600,
          color:         "var(--hint)",
          padding:       "0 12px",
          marginBottom:  8,
          letterSpacing: "0.08em",
          textTransform: "uppercase",
        }}
      >
        {role === "Admin" ? "Administration" : "Navigation"}
      </div>

      {/* Links */}
      <nav style={{ display: "flex", flexDirection: "column", gap: 2 }}>
        {links.map((link) => {
          const isActive =
            link.to === "/dashboard" || link.to === "/admin/dashboard"
              ? location.pathname === link.to
              : location.pathname.startsWith(link.to);

          return (
            <NavLink
              key={link.to}
              to={link.to}
              style={{
                display:        "flex",
                alignItems:     "center",
                gap:            10,
                padding:        "10px 12px",
                borderRadius:   "var(--r)",
                fontSize:       14,
                fontWeight:     isActive ? 600 : 400,
                color:          isActive ? "#cc6100" : "var(--muted)",
                background:     isActive ? "var(--orange-light)" : "transparent",
                textDecoration: "none",
                transition:     "all 0.12s",
              }}
              onMouseEnter={(e) => {
                if (!isActive) {
                  (e.currentTarget as HTMLAnchorElement).style.background = "var(--bg)";
                  (e.currentTarget as HTMLAnchorElement).style.color = "var(--text)";
                }
              }}
              onMouseLeave={(e) => {
                if (!isActive) {
                  (e.currentTarget as HTMLAnchorElement).style.background = "transparent";
                  (e.currentTarget as HTMLAnchorElement).style.color = "var(--muted)";
                }
              }}
            >
              <NavIcon src={link.icon} active={isActive} />
              {link.label}
            </NavLink>
          );
        })}
      </nav>

      {/* Footer */}
      <div
        style={{
          marginTop:   "auto",
          padding:     "14px 12px 0",
          borderTop:   "1px solid var(--line2)",
        }}
      >
        <div style={{ fontSize: 11, color: "var(--hint)", lineHeight: 1.7 }}>
          ProvisionCopilot · v1.0.0
          <br />
          OBI International
        </div>
      </div>
    </aside>
  );
}
