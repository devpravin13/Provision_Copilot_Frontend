import { useState } from "react";
import { Link, useNavigate } from "react-router-dom";
import { useForm } from "react-hook-form";
import { zodResolver } from "@hookform/resolvers/zod";
import { z } from "zod";
import toast from "react-hot-toast";
import { loginApi } from "../../api/auth";
import { useAuth } from "../../hooks/useAuth";

const schema = z.object({
  email: z.string().email("Enter a valid email"),
  password: z.string().min(1, "Password is required"),
});

type FormData = z.infer<typeof schema>;

export default function LoginPage() {
  const navigate = useNavigate();
  const { login } = useAuth();
  const [loading, setLoading] = useState(false);
  const [showPassword, setShowPassword] = useState(false);

  const {
    register,
    handleSubmit,
    formState: { errors },
  } = useForm<FormData>({ resolver: zodResolver(schema) });

  const onSubmit = async (data: FormData) => {
    setLoading(true);
    try {
      const res = await loginApi(data.email, data.password);
      login(res);
      toast.success("Welcome back!");
      if (res.role === "Admin") {
        navigate("/admin/dashboard");
      } else {
        navigate("/dashboard");
      }
    } catch (err: unknown) {
      const error = err as { response?: { data?: { message?: string } } };
      const msg = error?.response?.data?.message || "Invalid email or password";
      toast.error(msg);
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="min-h-screen bg-[#0a0a0a] flex items-center justify-center p-4 relative overflow-hidden">
      {/* Background grid */}
      <div className="absolute inset-0 bg-[linear-gradient(rgba(255,121,0,0.04)_1px,transparent_1px),linear-gradient(90deg,rgba(255,121,0,0.04)_1px,transparent_1px)] bg-[size:44px_44px]" />

      {/* Glow */}
      <div className="absolute top-1/2 left-1/2 -translate-x-1/2 -translate-y-1/2 w-[500px] h-[500px] bg-[#ff7900]/5 rounded-full blur-[120px] pointer-events-none" />

      <div className="relative w-full max-w-sm">
        {/* Logo */}
        <div className="text-center mb-8">
          <div className="inline-flex items-center justify-center gap-2.5 mb-5">
            <div className="w-9 h-9 bg-[#ff7900] rounded-lg flex items-center justify-center shadow-lg shadow-[#ff7900]/20">
              <span className="text-black font-black text-base font-mono">P</span>
            </div>
            <span className="text-white font-bold text-lg font-mono tracking-tight">
              PROVISION<span className="text-[#ff7900]">COPILOT</span>
            </span>
          </div>
          <h1 className="text-2xl font-bold text-white font-mono tracking-tight">
            SIGN IN
          </h1>
          <p className="text-zinc-500 text-xs font-mono mt-1.5">
            Azure VNet Provisioning Portal
          </p>
        </div>

        {/* Card */}
        <div className="bg-[#111111] border border-[#1e1e1e] rounded-xl p-7 shadow-2xl">
          <form onSubmit={handleSubmit(onSubmit)} className="space-y-5">
            {/* Email */}
            <div>
              <label className="block text-[11px] font-mono text-zinc-400 mb-1.5 tracking-widest">
                EMAIL ADDRESS
              </label>
              <input
                {...register("email")}
                type="email"
                autoComplete="email"
                autoFocus
                placeholder="user@company.com"
                className={`w-full bg-[#0d0d0d] border rounded-lg px-3.5 py-2.5 text-sm text-white font-mono placeholder:text-zinc-700 focus:outline-none transition-colors ${
                  errors.email
                    ? "border-red-500/60 focus:border-red-500"
                    : "border-[#2a2a2a] focus:border-[#ff7900]"
                }`}
              />
              {errors.email && (
                <p className="text-red-400 text-[11px] font-mono mt-1.5 flex items-center gap-1">
                  <span>✕</span> {errors.email.message}
                </p>
              )}
            </div>

            {/* Password */}
            <div>
              <label className="block text-[11px] font-mono text-zinc-400 mb-1.5 tracking-widest">
                PASSWORD
              </label>
              <div className="relative">
                <input
                  {...register("password")}
                  type={showPassword ? "text" : "password"}
                  autoComplete="current-password"
                  placeholder="••••••••"
                  className={`w-full bg-[#0d0d0d] border rounded-lg px-3.5 py-2.5 text-sm text-white font-mono placeholder:text-zinc-700 focus:outline-none transition-colors pr-10 ${
                    errors.password
                      ? "border-red-500/60 focus:border-red-500"
                      : "border-[#2a2a2a] focus:border-[#ff7900]"
                  }`}
                />
                <button
                  type="button"
                  onClick={() => setShowPassword(!showPassword)}
                  className="absolute right-3 top-1/2 -translate-y-1/2 text-zinc-600 hover:text-zinc-300 transition-colors text-xs font-mono"
                >
                  {showPassword ? "HIDE" : "SHOW"}
                </button>
              </div>
              {errors.password && (
                <p className="text-red-400 text-[11px] font-mono mt-1.5 flex items-center gap-1">
                  <span>✕</span> {errors.password.message}
                </p>
              )}
            </div>

            {/* Submit */}
            <button
              type="submit"
              disabled={loading}
              className="w-full bg-[#ff7900] hover:bg-[#e86e00] active:bg-[#d46300] disabled:opacity-50 disabled:cursor-not-allowed text-black font-bold font-mono text-sm py-3 rounded-lg transition-all tracking-widest shadow-lg shadow-[#ff7900]/20 mt-1"
            >
              {loading ? (
                <span className="flex items-center justify-center gap-2">
                  <span className="w-3.5 h-3.5 border-2 border-black/30 border-t-black rounded-full animate-spin" />
                  SIGNING IN...
                </span>
              ) : (
                "SIGN IN →"
              )}
            </button>
          </form>

          <div className="mt-6 pt-5 border-t border-[#1a1a1a] text-center">
            <span className="text-zinc-600 text-xs font-mono">
              No account?{" "}
            </span>
            <Link
              to="/register"
              className="text-[#ff7900] text-xs font-mono hover:underline underline-offset-2"
            >
              REGISTER HERE
            </Link>
          </div>
        </div>

        {/* Cloud provider pills */}
        <div className="mt-5 flex items-center justify-center gap-2 flex-wrap">
          <span className="text-[10px] font-mono text-zinc-400 bg-[#111] border border-[#ff7900]/20 px-2.5 py-1 rounded-full">
            ☁ Azure · Active
          </span>
          <span className="text-[10px] font-mono text-zinc-700 bg-[#0d0d0d] border border-[#1a1a1a] px-2.5 py-1 rounded-full">
            ☁ AWS · Coming Soon
          </span>
          <span className="text-[10px] font-mono text-zinc-700 bg-[#0d0d0d] border border-[#1a1a1a] px-2.5 py-1 rounded-full">
            ☁ GCP · Coming Soon
          </span>
        </div>

        <p className="text-center text-[10px] font-mono text-zinc-700 mt-4">
          OBI International · Internal Tool · v1.0.0
        </p>
      </div>
    </div>
  );
}