import { useState } from "react";
import { Link, useNavigate } from "react-router-dom";
import { useForm } from "react-hook-form";
import { zodResolver } from "@hookform/resolvers/zod";
import { z } from "zod";
import toast from "react-hot-toast";
import { registerApi } from "../../api/auth";

const schema = z
  .object({
    name: z.string().min(2, "Name must be at least 2 characters"),
    email: z.string().email("Enter a valid email"),
    password: z
      .string()
      .min(8, "Minimum 8 characters")
      .regex(/[A-Z]/, "Must contain an uppercase letter")
      .regex(/[0-9]/, "Must contain a number")
      .regex(/[^a-zA-Z0-9]/, "Must contain a special character"),
    confirmPassword: z.string(),
  })
  .refine((d) => d.password === d.confirmPassword, {
    message: "Passwords do not match",
    path:    ["confirmPassword"],
  });

type FormData = z.infer<typeof schema>;

const PASSWORD_RULES = [
  { label: "8+ characters",     test: (v: string) => v.length >= 8 },
  { label: "Uppercase letter",  test: (v: string) => /[A-Z]/.test(v) },
  { label: "Number",            test: (v: string) => /[0-9]/.test(v) },
  { label: "Special character", test: (v: string) => /[^a-zA-Z0-9]/.test(v) },
];

const fieldStyle: React.CSSProperties = {
  height: 40,
  width: "100%",
  background: "var(--white)",
  border: "1px solid var(--line)",
  borderRadius: "var(--r)",
  padding: "0 12px",
  fontSize: 13,
  color: "var(--text)",
  outline: "none",
  fontFamily: "var(--sans)",
  transition: "border-color 0.15s, box-shadow 0.15s",
};

export default function RegisterPage() {
  const navigate = useNavigate();
  const [loading, setLoading] = useState(false);
  const [showPw, setShowPw]   = useState(false);
  const [pwValue, setPwValue] = useState("");

  const {
    register,
    handleSubmit,
    formState: { errors },
  } = useForm<FormData>({ resolver: zodResolver(schema) });

  const onSubmit = async (data: FormData) => {
    setLoading(true);
    try {
      await registerApi(data.name, data.email, data.password);
      toast.success("Account created! Please sign in.");
      navigate("/login");
    } catch (err: unknown) {
      const error = err as { response?: { data?: { message?: string } } };
      toast.error(error?.response?.data?.message || "Email already registered");
    } finally {
      setLoading(false);
    }
  };

  const FieldError = ({ msg }: { msg?: string }) =>
    msg ? (
      <p style={{ fontSize: 11, color: "var(--red)", display: "flex", alignItems: "center", gap: 4, marginTop: 2 }}>
        ⚠ {msg}
      </p>
    ) : null;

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
      {/* Grid background */}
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

      <div style={{ width: "100%", maxWidth: 440, position: "relative" }}>
        {/* Logo + heading */}
        <div style={{ textAlign: "center", marginBottom: 28 }}>
          <div style={{ display: "inline-flex", alignItems: "center", gap: 10, marginBottom: 16 }}>
            <div
              style={{
                width: 36,
                height: 36,
                background: "var(--orange)",
                borderRadius: 8,
                display: "flex",
                alignItems: "center",
                justifyContent: "center",
                boxShadow: "0 4px 12px rgba(255,121,0,0.25)",
              }}
            >
              <span style={{ fontFamily: "var(--mono)", color: "#fff", fontWeight: 500, fontSize: 16 }}>P</span>
            </div>
            <span style={{ fontSize: 16, fontWeight: 600, color: "var(--black)" }}>
              Provision<span style={{ color: "var(--orange)" }}>Copilot</span>
            </span>
          </div>
          <h1 style={{ fontSize: 22, fontWeight: 600, color: "var(--black)", letterSpacing: "-0.02em", marginBottom: 4 }}>
            Create account
          </h1>
          <p style={{ fontSize: 13, color: "var(--muted)" }}>Register as a provisioning user</p>
        </div>

        {/* Card */}
        <div
          style={{
            background: "var(--white)",
            border: "1px solid var(--line)",
            borderRadius: "var(--r3)",
            padding: "28px 32px",
            boxShadow: "var(--shadow-md)",
          }}
        >
          <form onSubmit={handleSubmit(onSubmit)} style={{ display: "flex", flexDirection: "column", gap: 18 }}>

            {/* Full name */}
            <div style={{ display: "flex", flexDirection: "column", gap: 5 }}>
              <label style={{ fontSize: 12, fontWeight: 500, color: "var(--text)" }}>
                Full name <span style={{ color: "var(--orange)" }}>*</span>
              </label>
              <input
                {...register("name")}
                type="text"
                autoFocus
                placeholder="Jane Smith"
                style={errors.name ? { ...fieldStyle, borderColor: "var(--red)" } : fieldStyle}
                onFocus={(e) => { e.target.style.borderColor="var(--orange)"; e.target.style.boxShadow="0 0 0 3px rgba(255,121,0,0.1)"; }}
                onBlur={(e)  => { e.target.style.borderColor=errors.name?"var(--red)":"var(--line)"; e.target.style.boxShadow="none"; }}
              />
              <FieldError msg={errors.name?.message} />
            </div>

            {/* Email */}
            <div style={{ display: "flex", flexDirection: "column", gap: 5 }}>
              <label style={{ fontSize: 12, fontWeight: 500, color: "var(--text)" }}>
                Email address <span style={{ color: "var(--orange)" }}>*</span>
              </label>
              <input
                {...register("email")}
                type="email"
                autoComplete="email"
                placeholder="you@obi.com"
                style={errors.email ? { ...fieldStyle, borderColor: "var(--red)" } : fieldStyle}
                onFocus={(e) => { e.target.style.borderColor="var(--orange)"; e.target.style.boxShadow="0 0 0 3px rgba(255,121,0,0.1)"; }}
                onBlur={(e)  => { e.target.style.borderColor=errors.email?"var(--red)":"var(--line)"; e.target.style.boxShadow="none"; }}
              />
              <FieldError msg={errors.email?.message} />
            </div>

            {/* Password */}
            <div style={{ display: "flex", flexDirection: "column", gap: 5 }}>
              <label style={{ fontSize: 12, fontWeight: 500, color: "var(--text)" }}>
                Password <span style={{ color: "var(--orange)" }}>*</span>
              </label>
              <div style={{ position: "relative" }}>
                <input
                  {...register("password")}
                  type={showPw ? "text" : "password"}
                  autoComplete="new-password"
                  placeholder="Min 8 chars, A-Z, 0-9, symbol"
                  onChange={(e) => setPwValue(e.target.value)}
                  style={{
                    ...(errors.password ? { ...fieldStyle, borderColor: "var(--red)" } : fieldStyle),
                    paddingRight: 52,
                  }}
                  onFocus={(e) => { e.target.style.borderColor="var(--orange)"; e.target.style.boxShadow="0 0 0 3px rgba(255,121,0,0.1)"; }}
                  onBlur={(e)  => { e.target.style.borderColor=errors.password?"var(--red)":"var(--line)"; e.target.style.boxShadow="none"; }}
                />
                <button
                  type="button"
                  onClick={() => setShowPw((s) => !s)}
                  style={{
                    position: "absolute",
                    right: 10,
                    top: "50%",
                    transform: "translateY(-50%)",
                    background: "none",
                    border: "none",
                    cursor: "pointer",
                    fontSize: 11,
                    fontWeight: 500,
                    color: "var(--muted)",
                    fontFamily: "var(--sans)",
                  }}
                >
                  {showPw ? "Hide" : "Show"}
                </button>
              </div>

              {/* Strength rules */}
              {pwValue.length > 0 && (
                <div
                  style={{
                    display: "grid",
                    gridTemplateColumns: "1fr 1fr",
                    gap: "4px 16px",
                    marginTop: 6,
                    padding: "10px 12px",
                    background: "var(--bg)",
                    border: "1px solid var(--line2)",
                    borderRadius: "var(--r)",
                  }}
                >
                  {PASSWORD_RULES.map((rule) => {
                    const passed = rule.test(pwValue);
                    return (
                      <div
                        key={rule.label}
                        style={{
                          display: "flex",
                          alignItems: "center",
                          gap: 6,
                          fontSize: 11,
                          color: passed ? "var(--green)" : "var(--hint)",
                          transition: "color 0.15s",
                        }}
                      >
                        <span
                          style={{
                            width: 14,
                            height: 14,
                            borderRadius: "50%",
                            border: `1.5px solid ${passed ? "var(--green)" : "var(--line)"}`,
                            background: passed ? "var(--green-bg)" : "transparent",
                            display: "flex",
                            alignItems: "center",
                            justifyContent: "center",
                            fontSize: 9,
                            flexShrink: 0,
                            transition: "all 0.15s",
                          }}
                        >
                          {passed && "✓"}
                        </span>
                        {rule.label}
                      </div>
                    );
                  })}
                </div>
              )}
              <FieldError msg={errors.password?.message} />
            </div>

            {/* Confirm password */}
            <div style={{ display: "flex", flexDirection: "column", gap: 5 }}>
              <label style={{ fontSize: 12, fontWeight: 500, color: "var(--text)" }}>
                Confirm password <span style={{ color: "var(--orange)" }}>*</span>
              </label>
              <input
                {...register("confirmPassword")}
                type={showPw ? "text" : "password"}
                autoComplete="new-password"
                placeholder="Repeat your password"
                style={errors.confirmPassword ? { ...fieldStyle, borderColor: "var(--red)" } : fieldStyle}
                onFocus={(e) => { e.target.style.borderColor="var(--orange)"; e.target.style.boxShadow="0 0 0 3px rgba(255,121,0,0.1)"; }}
                onBlur={(e)  => { e.target.style.borderColor=errors.confirmPassword?"var(--red)":"var(--line)"; e.target.style.boxShadow="none"; }}
              />
              <FieldError msg={errors.confirmPassword?.message} />
            </div>

            {/* Submit */}
            <button
              type="submit"
              disabled={loading}
              style={{
                width: "100%",
                height: 42,
                background: "var(--orange)",
                color: "#fff",
                border: "none",
                borderRadius: "var(--r)",
                fontSize: 13,
                fontWeight: 600,
                cursor: loading ? "not-allowed" : "pointer",
                opacity: loading ? 0.7 : 1,
                transition: "all 0.15s",
                fontFamily: "var(--sans)",
                display: "flex",
                alignItems: "center",
                justifyContent: "center",
                gap: 8,
                boxShadow: "0 2px 8px rgba(255,121,0,0.25)",
                marginTop: 4,
              }}
              onMouseEnter={(e) => { if (!loading) (e.currentTarget.style.opacity = "0.9"); }}
              onMouseLeave={(e) => { (e.currentTarget.style.opacity = loading ? "0.7" : "1"); }}
            >
              {loading ? (
                <>
                  <span
                    style={{
                      width: 14,
                      height: 14,
                      border: "2px solid rgba(255,255,255,0.3)",
                      borderTopColor: "#fff",
                      borderRadius: "50%",
                      animation: "spin 0.7s linear infinite",
                      display: "inline-block",
                    }}
                  />
                  Creating account…
                </>
              ) : "Create account →"}
            </button>
          </form>

          <div style={{ marginTop: 24, paddingTop: 20, borderTop: "1px solid var(--line2)", textAlign: "center" }}>
            <span style={{ fontSize: 12, color: "var(--muted)" }}>Already have an account? </span>
            <Link to="/login" style={{ fontSize: 12, color: "var(--orange)", fontWeight: 500, textDecoration: "none" }}>
              Sign in
            </Link>
          </div>
        </div>

        <p style={{ textAlign: "center", fontSize: 11, color: "var(--hint)", marginTop: 14 }}>
          Admin accounts are provisioned by IT · Contact your administrator
        </p>
      </div>
    </div>
  );
}
