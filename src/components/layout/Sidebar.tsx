import { NavLink, useLocation } from "react-router-dom";
import { useAuth } from "../../hooks/useAuth";

interface Props {
  open: boolean;
  onClose: () => void;
}

const userLinks = [
  { to: "/dashboard",             label: "MY RESOURCES", icon: "▣" },
  { to: "/dashboard/new-request", label: "NEW REQUEST",  icon: "＋" },
];

const adminLinks = [
  { to: "/admin/dashboard",  label: "DASHBOARD",  icon: "▣" },
  { to: "/admin/requests",   label: "REQUESTS",   icon: "◈" },
  { to: "/admin/resources",  label: "RESOURCES",  icon: "◉" },
  { to: "/admin/audit",      label: "AUDIT LOGS", icon: "≡" },
];

export default function Sidebar({ open, onClose }: Props) {
  const { role } = useAuth();
  const location = useLocation();
  const links = role === "Admin" ? adminLinks : userLinks;

  return (
    <aside
      className={`
        fixed top-14 left-0 bottom-0 w-56 bg-[#0f0f0f] border-r border-[#1e1e1e] z-30
        transform transition-transform duration-200 ease-in-out
        lg:static lg:translate-x-0 lg:z-auto
        ${open ? "translate-x-0" : "-translate-x-full"}
      `}
    >
      <nav className="p-3 space-y-1">
        {links.map((link) => {
          const isActive =
            link.to === "/dashboard"
              ? location.pathname === "/dashboard"
              : location.pathname.startsWith(link.to);

          return (
            <NavLink
              key={link.to}
              to={link.to}
              onClick={onClose}
              className={`flex items-center gap-3 px-3 py-2.5 rounded text-xs font-mono tracking-widest transition-all ${
                isActive
                  ? "bg-[#ff7900]/10 text-[#ff7900] border-l-2 border-[#ff7900]"
                  : "text-zinc-500 hover:text-zinc-200 hover:bg-white/5 border-l-2 border-transparent"
              }`}
            >
              <span className="text-sm">{link.icon}</span>
              {link.label}
            </NavLink>
          );
        })}
      </nav>

      <div className="absolute bottom-4 left-3 right-3">
        <div className="text-[10px] font-mono text-zinc-700 px-3 space-y-0.5">
          <div>PROVISION COPILOT</div>
          <div>v1.0.0 · OBI Internal</div>
        </div>
      </div>
    </aside>
  );
}