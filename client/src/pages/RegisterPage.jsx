import { useState } from "react";
import { useNavigate, Link } from "react-router-dom";
import { Eye, EyeOff, Cloud, Activity, Shield, Zap, Check, Info } from "lucide-react";
import { useAuth } from "@/context/AuthContext";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";

function Brand() {
  return (
    <span className="inline-flex items-center gap-3">
      <span
        className="grid shrink-0 place-items-center rounded-xl border border-[#60a5fa]/50 bg-[#2563eb] text-white logo-glow"
        style={{ width: 48, height: 48 }}
      >
        <Cloud className="h-7 w-7" />
      </span>
      <span className="text-2xl font-bold tracking-[-0.045em]">CloudResolve</span>
    </span>
  );
}

function RefreshCwIcon(props) {
  return (
    <svg {...props} viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
      <path d="M20 11a8 8 0 0 0-14-5L3 9m0-5v5h5m-4 4a8 8 0 0 0 14 5l3-3m-5 0h5v5" />
    </svg>
  );
}

export default function RegisterPage() {
  const { register } = useAuth();
  const navigate = useNavigate();
  const [form, setForm] = useState({ name: "", email: "", password: "" });
  const [errors, setErrors] = useState({});
  const [apiError, setApiError] = useState("");
  const [loading, setLoading] = useState(false);
  const [showPw, setShowPw] = useState(false);

  const requirements = [
    ["8 or more characters", form.password.length >= 8],
    ["At least one number", /\d/.test(form.password)],
  ];

  const validate = () => {
    const e = {};
    if (!form.name.trim() || form.name.length < 2) e.name = "Enter your full name.";
    if (!/\S+@\S+\.\S+/.test(form.email.trim())) e.email = "Enter a valid email address.";
    if (!form.password) e.password = "Enter a password.";
    else if (requirements.some(([, ok]) => !ok)) e.password = "Meet the password requirements below.";
    return e;
  };

  const handleSubmit = async (e) => {
    e.preventDefault();
    const e2 = validate();
    if (Object.keys(e2).length) { setErrors(e2); return; }
    setErrors({});
    setApiError("");
    setLoading(true);
    try {
      await register(form);
      navigate("/dashboard");
    } catch (err) {
      setApiError(err.response?.data?.message ?? "Registration failed. Please try again.");
    } finally {
      setLoading(false);
    }
  };

  const set = (k) => (e) => setForm((f) => ({ ...f, [k]: e.target.value }));

  return (
    <main className="grid min-h-dvh lg:grid-cols-2">
      {/* Left panel */}
      <div
        className="relative hidden flex-col justify-between overflow-hidden border-r border-[#29374c] bg-[#101b35] p-10 text-[#f8fafc] lg:flex xl:p-14"
        style={{
          backgroundImage:
            "radial-gradient(ellipse at 52% 69%, #173465 0%, transparent 65%), linear-gradient(#80a6ff0d 1px, transparent 1px), linear-gradient(90deg,#80a6ff0d 1px,transparent 1px)",
          backgroundSize: "auto, 30px 30px, 30px 30px",
        }}
      >
        <Brand />

        <div className="relative mx-auto w-full max-w-xl py-8">
          <div className="mb-4 inline-flex items-center gap-2 rounded-full border border-[#4d73b0] bg-[#183058] px-3 py-1 text-sm text-[#c0d8ff]">
            <Activity className="h-[15px] w-[15px]" /> Monitor. Detect. Resolve.
          </div>
          <h1 className="max-w-lg text-5xl leading-[1.08] font-bold tracking-[-0.055em] xl:text-6xl">
            Start monitoring in minutes.
          </h1>
          <p className="mt-5 max-w-md text-base leading-7 text-[#a9bddb]">
            Add your services, configure monitoring intervals and get automatic incident detection — all from one dashboard.
          </p>
        </div>

        <div className="grid grid-cols-3 gap-3">
          {[
            { icon: Activity, label: "Automated Monitoring" },
            { icon: Shield,   label: "Incident Management" },
            { icon: Zap,      label: "Performance Analytics" },
          ].map(({ icon: Icon, label }) => (
            <div key={label} className="flex flex-col items-start gap-2 rounded-lg border border-[#34517b] bg-[#132746] p-3 text-sm text-[#dbe8ff]">
              <Icon className="h-[18px] w-[18px] text-[#85b3ff]" />
              {label}
            </div>
          ))}
        </div>
      </div>

      {/* Right panel */}
      <div className="grid content-center px-5 py-10 sm:px-12">
        <div className="mx-auto w-full max-w-md">
          <div className="mb-8 lg:hidden"><Brand /></div>

          <h2 className="text-3xl font-bold tracking-tight text-[var(--ink)]">Create an account</h2>
          <p className="mt-2 text-[var(--muted)]">Set up your CloudResolve workspace.</p>

          {apiError && (
            <p role="alert" className="mt-4 rounded-lg border border-[var(--bad)]/40 bg-[var(--bad)]/10 p-3 text-sm text-[var(--bad)]">
              {apiError}
            </p>
          )}

          <form noValidate onSubmit={handleSubmit} className="mt-6 space-y-4">
            <label className="block font-medium text-[var(--ink)]">
              Full name
              <Input
                autoComplete="name"
                className="mt-1.5"
                value={form.name}
                onChange={set("name")}
                aria-invalid={!!errors.name}
              />
              {errors.name && <span className="mt-1 block text-sm text-[var(--bad)]">{errors.name}</span>}
            </label>

            <label className="block font-medium text-[var(--ink)]">
              Email address
              <Input
                type="email"
                autoComplete="email"
                placeholder="you@example.com"
                className="mt-1.5"
                value={form.email}
                onChange={set("email")}
                aria-invalid={!!errors.email}
              />
              {errors.email && <span className="mt-1 block text-sm text-[var(--bad)]">{errors.email}</span>}
            </label>

            <div>
              <label htmlFor="reg-password" className="font-medium text-[var(--ink)]">Password</label>
              <div className="relative mt-1.5">
                <Input
                  id="reg-password"
                  type={showPw ? "text" : "password"}
                  autoComplete="new-password"
                  value={form.password}
                  onChange={set("password")}
                  className="pr-11"
                  aria-invalid={!!errors.password}
                />
                <button
                  type="button"
                  title={showPw ? "Hide password" : "Show password"}
                  aria-label={showPw ? "Hide password" : "Show password"}
                  onClick={() => setShowPw((v) => !v)}
                  className="absolute inset-y-0 right-0 grid w-11 place-items-center rounded-lg text-[var(--muted)] hover:text-[var(--ink)]"
                >
                  {showPw ? <EyeOff className="h-[17px] w-[17px]" /> : <Eye className="h-[17px] w-[17px]" />}
                </button>
              </div>
              {errors.password && <span className="mt-1 block text-sm text-[var(--bad)]">{errors.password}</span>}
              {form.password && (
                <ul className="mt-2 space-y-1 text-[var(--muted)]">
                  {requirements.map(([text, ok]) => (
                    <li key={text} className={`flex items-center gap-2 text-sm ${ok ? "text-[var(--good)]" : ""}`}>
                      {ok ? <Check className="h-[14px] w-[14px]" /> : <Info className="h-[14px] w-[14px]" />}
                      {text}
                    </li>
                  ))}
                </ul>
              )}
            </div>

            <div className="grid">
              <Button type="submit" disabled={loading}>
                {loading ? (
                  <span className="flex items-center gap-2">
                    <RefreshCwIcon className="h-4 w-4 animate-spin" />
                    Creating account…
                  </span>
                ) : "Create Account"}
              </Button>
            </div>
          </form>

          <p className="mt-4 text-[var(--muted)]">
            Already have an account?{" "}
            <Link to="/login" className="font-semibold text-[var(--accent)] hover:underline">
              Sign in
            </Link>
          </p>
        </div>
      </div>
    </main>
  );
}
