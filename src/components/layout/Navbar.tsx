import { Link } from "react-router-dom";
import { useAuth } from "../../hooks/useAuth";

interface Props {
  onMenuToggle: () => void;
}

export default function Navbar({ onMenuToggle }: Props) {
  const { name, role, logout } = useAuth();

  return (
    <header className="h-14 bg-[#0f0f0f] border-b border-[#1e1e1e] flex items-center px-4 gap-4 z-30 sticky top-0">
      <button
        onClick={onMenuToggle}
        className="lg:hidden text-zinc-400 hover:text-white p-1"
        aria-label="Toggle menu"
      >
        <svg
          className="w-5 h-5"
          fill="none"
          stroke="currentColor"
          viewBox="0 0 24 24"
        >
          <path
            strokeLinecap="round"
            strokeLinejoin="round"
            strokeWidth={2}
            d="M4 6h16M4 12h16M4 18h16"
          />
        </svg>
      </button>

      <Link
        to={role === "Admin" ? "/admin/dashboard" : "/dashboard"}
        className="flex items-center gap-2"
      >
        <div className="w-7 h-7 bg-[#ff7900] rounded flex items-center justify-center">
          <span className="text-black font-black text-xs font-mono">P</span>
        </div>
        <span className="text-white font-bold text-sm font-mono tracking-tight">
          PROVISION<span className="text-[#ff7900]">COPILOT</span>
        </span>
      </Link>

      <div className="ml-auto flex items-center gap-4">
        <span
          className={`hidden sm:inline-flex text-[10px] font-mono font-semibold px-2 py-0.5 rounded border ${
            role === "Admin"
              ? "border-[#ff7900]/40 text-[#ff7900] bg-[#ff7900]/10"
              : "border-zinc-600 text-zinc-400 bg-zinc-800"
          }`}
        >
          {role?.toUpperCase()}
        </span>

        <span className="hidden sm:block text-sm text-zinc-300 font-mono truncate max-w-[140px]">
          {name}
        </span>

        <button
          onClick={logout}
          className="text-zinc-500 hover:text-[#ff7900] transition-colors text-xs font-mono tracking-widest"
        >
          LOGOUT
        </button>
      </div>
    </header>
  );
}