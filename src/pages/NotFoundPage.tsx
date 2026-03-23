import { Link, useNavigate } from "react-router-dom";
import { useAuth } from "../hooks/useAuth";

export default function NotFoundPage() {
  const { role } = useAuth();
  const navigate = useNavigate();
  const home = role === "Admin" ? "/admin/dashboard" : "/dashboard";

  return (
    <div className="min-h-screen bg-[#0a0a0a] flex items-center justify-center p-4 relative">
      <div className="absolute inset-0 bg-[linear-gradient(rgba(255,121,0,0.03)_1px,transparent_1px),linear-gradient(90deg,rgba(255,121,0,0.03)_1px,transparent_1px)] bg-[size:44px_44px]" />
      <div className="relative text-center space-y-5 max-w-sm">
        <div className="text-[80px] font-black font-mono text-[#ff7900]/20 leading-none">
          404
        </div>
        <div>
          <h1 className="text-white font-mono font-bold text-lg tracking-tight">
            PAGE NOT FOUND
          </h1>
          <p className="text-zinc-500 font-mono text-xs mt-1.5">
            The page you're looking for doesn't exist or you don't have access.
          </p>
        </div>
        <div className="flex gap-3 justify-center">
          <button
            onClick={() => navigate(-1)}
            className="text-zinc-400 hover:text-white font-mono text-xs border border-[#2a2a2a] hover:border-zinc-500 px-4 py-2 rounded-lg transition-all"
          >
            ← GO BACK
          </button>
          <Link
            to={home}
            className="bg-[#ff7900] hover:bg-[#e86e00] text-black font-bold font-mono text-xs px-4 py-2 rounded-lg transition-all"
          >
            HOME →
          </Link>
        </div>
      </div>
    </div>
  );
}