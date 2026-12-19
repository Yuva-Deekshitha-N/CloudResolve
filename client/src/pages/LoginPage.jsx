import { useState } from "react";
import { useNavigate, Link } from "react-router-dom";
import {
  Eye,
  EyeOff,
  Cloud,
  Activity,
  Shield,
  Zap,
  RefreshCw,
} from "lucide-react";

import { useAuth } from "@/context/AuthContext";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";

const FEATURES = [
  {
    icon: Activity,
    label: "Automated Monitoring",
    description: "Continuous service health checks",
  },
  {
    icon: Shield,
    label: "Incident Management",
    description: "Detect and resolve outages",
  },
  {
    icon: Zap,
    label: "Performance Analytics",
    description: "Actionable infrastructure insights",
  },
];

/* ========================================
   Brand Component
   ======================================== */

function Brand() {
  return (
    <span className="inline-flex items-center gap-3">
      <span
        className="
          grid h-12 w-12 shrink-0 place-items-center
          rounded-xl border border-[#60a5fa]/50
          bg-[#2563eb] text-white logo-glow
        "
      >
        <Cloud className="h-7 w-7" />
      </span>

      <span className="text-2xl font-bold tracking-[-0.045em]">
        CloudResolve
      </span>
    </span>
  );
}

/* ========================================
   Login Page
   ======================================== */

export default function LoginPage() {
  const { login } = useAuth();
  const navigate = useNavigate();

  const [form, setForm] = useState({
    email: "",
    password: "",
  });

  const [errors, setErrors] = useState({});
  const [apiError, setApiError] = useState("");
  const [loading, setLoading] = useState(false);
  const [showPw, setShowPw] = useState(false);

  /* Form validation */

  const validate = () => {
    const e = {};

    if (!form.email) {
      e.email = "Email is required.";
    } else if (!/\S+@\S+\.\S+/.test(form.email)) {
      e.email = "Enter a valid email address.";
    }

    if (!form.password) {
      e.password = "Enter a password.";
    }

    return e;
  };

  /* Login submission */

  const handleSubmit = async (e) => {
    e.preventDefault();

    if (loading) return;

    const validationErrors = validate();

    if (Object.keys(validationErrors).length) {
      setErrors(validationErrors);
      return;
    }

    setErrors({});
    setApiError("");
    setLoading(true);

    try {
      await login(form);
      navigate("/dashboard");
    } catch (err) {
      setApiError(
        err.response?.data?.message ??
          "Login failed. Please check your credentials."
      );
    } finally {
      setLoading(false);
    }
  };

  /* Input handler */

  const set = (key) => (e) => {
    const value = e.target.value;

    setForm((previous) => ({
      ...previous,
      [key]: value,
    }));

    setErrors((previous) => ({
      ...previous,
      [key]: undefined,
    }));
  };

  return (
    <main
      className="
        grid min-h-dvh
        lg:grid-cols-2
      "
    >
      {/* ========================================
          LEFT PANEL
          ======================================== */}

      <section
        className="
          relative hidden flex-col justify-between
          overflow-hidden border-r border-[#29374c]
          bg-[#101b35] p-8 text-[#f8fafc]
          lg:flex xl:p-12 2xl:p-14
        "
        style={{
          backgroundImage: `
            radial-gradient(
              ellipse at 52% 69%,
              #173465 0%,
              transparent 65%
            ),
            linear-gradient(
              #80a6ff0d 1px,
              transparent 1px
            ),
            linear-gradient(
              90deg,
              #80a6ff0d 1px,
              transparent 1px
            )
          `,
          backgroundSize: "auto, 30px 30px, 30px 30px",
        }}
      >
        {/* Logo */}

        <Brand />

        {/* Main promotional content */}

        <div
          className="
            relative mx-auto w-full
            max-w-[680px] py-10
          "
        >
          {/* Tagline */}

          <div
            className="
              mb-6 inline-flex items-center gap-2.5
              rounded-full border border-[#4d73b0]
              bg-[#183058] px-4 py-2
              text-base font-medium text-[#c0d8ff]
            "
          >
            <Activity className="h-5 w-5" />

            Monitor. Detect. Resolve.
          </div>

          {/* Main heading */}

          <h1
            className="
              max-w-[680px]
              text-5xl font-bold
              leading-[1.08]
              tracking-[-0.05em]
              xl:text-6xl
              2xl:text-7xl
            "
          >
            Stay ahead of
            <span className="block">
              every outage.
            </span>
          </h1>

          {/* Description */}

          <p
            className="
              mt-6 max-w-[580px]
              text-lg leading-8
              text-[#a9bddb]
              2xl:text-xl
            "
          >
            Monitor infrastructure, detect failures and
            resolve incidents from one unified workspace.
          </p>

          {/* Decorative uptime visualization */}

          <div className="mt-9" aria-hidden="true">
            <div className="mb-3 flex items-center justify-between">
              <span className="text-sm font-medium text-[#a9bddb]">
                Service health visualization
              </span>

              <span className="text-xs text-[#a9bddb]">
                Illustrative
              </span>
            </div>

            <div className="flex h-8 items-end gap-1">
              {Array.from({ length: 40 }, (_, i) => (
                <div
                  key={i}
                  className="
                    min-w-0 flex-1 rounded-[3px]
                    transition-opacity duration-200
                    hover:opacity-100
                  "
                  style={{
                    height:
                      i % 13 === 0
                        ? 18
                        : i % 7 === 0
                        ? 23
                        : 28,

                    background:
                      i % 13 === 0
                        ? "#EF4444"
                        : i % 7 === 0
                        ? "#F59E0B"
                        : "#22C55E",

                    opacity: 0.8,
                  }}
                />
              ))}
            </div>
          </div>
        </div>

        {/* Feature cards */}

        <div className="grid grid-cols-3 gap-3 xl:gap-4">
          {FEATURES.map(({ icon: Icon, label, description }) => (
            <div
              key={label}
              className="
                flex min-w-0 flex-col items-start
                gap-3 rounded-xl
                border border-[#34517b]
                bg-[#132746] p-4
                transition-colors duration-200
                hover:border-[#60a5fa]
                hover:bg-[#183058]
                2xl:p-5
              "
            >
              <div
                className="
                  grid h-10 w-10 place-items-center
                  rounded-lg bg-[#2563eb]/15
                "
              >
                <Icon className="h-5 w-5 text-[#85b3ff]" />
              </div>

              <div>
                <h3
                  className="
                    text-sm font-semibold
                    leading-5 text-[#e2edff]
                    xl:text-base
                  "
                >
                  {label}
                </h3>

                <p
                  className="
                    mt-1.5 text-xs leading-5
                    text-[#a9bddb]
                    2xl:text-sm
                  "
                >
                  {description}
                </p>
              </div>
            </div>
          ))}
        </div>
      </section>

      {/* ========================================
          RIGHT PANEL — LOGIN FORM
          ======================================== */}

      <section
        className="
          grid min-w-0 content-center
          bg-[var(--page)]
          px-6 py-12
          sm:px-12
          lg:px-10
          xl:px-16
        "
      >
        <div className="mx-auto w-full max-w-[520px]">

          {/* Mobile branding */}

          <div className="mb-10 lg:hidden">
            <Brand />
          </div>

          {/* Welcome heading */}

          <div className="mb-9">
            <h2
              className="
                text-4xl font-bold
                tracking-[-0.035em]
                text-[var(--ink)]
                xl:text-[42px]
              "
            >
              Welcome back
            </h2>

            <p
              className="
                mt-3 text-lg leading-7
                text-[var(--muted)]
              "
            >
              Sign in to your CloudResolve workspace.
            </p>
          </div>

          {/* API error */}

          {apiError && (
            <div
              role="alert"
              className="
                mb-6 rounded-xl
                border border-[var(--bad)]/40
                bg-[var(--bad)]/10
                p-4 text-base
                text-[var(--bad)]
              "
            >
              {apiError}
            </div>
          )}

          {/* Login form */}

          <form
            noValidate
            onSubmit={handleSubmit}
            className="space-y-6"
          >
            {/* Email address */}

            <div>
              <label
                htmlFor="login-email"
                className="
                  block text-base font-semibold
                  text-[var(--ink)]
                "
              >
                Email address
              </label>

              <Input
                id="login-email"
                type="email"
                autoComplete="email"
                placeholder="you@example.com"
                className="
                  mt-2.5 h-14 w-full
                  rounded-xl px-4
                  text-base md:text-base
                "
                value={form.email}
                onChange={set("email")}
                aria-invalid={!!errors.email}
                aria-describedby={
                  errors.email ? "email-error" : undefined
                }
              />

              {errors.email && (
                <span
                  id="email-error"
                  className="
                    mt-2 block text-sm
                    text-[var(--bad)]
                  "
                >
                  {errors.email}
                </span>
              )}
            </div>

            {/* Password */}

            <div>
              <label
                htmlFor="login-password"
                className="
                  block text-base font-semibold
                  text-[var(--ink)]
                "
              >
                Password
              </label>

              <div className="relative mt-2.5">
                <Input
                  id="login-password"
                  type={showPw ? "text" : "password"}
                  autoComplete="current-password"
                  placeholder="Enter your password"
                  value={form.password}
                  onChange={set("password")}
                  className="
                    h-14 w-full rounded-xl
                    px-4 pr-14
                    text-base md:text-base
                  "
                  aria-invalid={!!errors.password}
                  aria-describedby={
                    errors.password
                      ? "password-error"
                      : undefined
                  }
                />

                {/* Password visibility */}

                <button
                  type="button"
                  title={
                    showPw
                      ? "Hide password"
                      : "Show password"
                  }
                  aria-label={
                    showPw
                      ? "Hide password"
                      : "Show password"
                  }
                  aria-pressed={showPw}
                  onClick={() => setShowPw((v) => !v)}
                  className="
                    absolute inset-y-0 right-0
                    grid w-14 place-items-center
                    rounded-xl
                    text-[var(--muted)]
                    transition-colors
                    hover:text-[var(--ink)]
                  "
                >
                  {showPw ? (
                    <EyeOff className="h-5 w-5" />
                  ) : (
                    <Eye className="h-5 w-5" />
                  )}
                </button>
              </div>

              {errors.password && (
                <span
                  id="password-error"
                  className="
                    mt-2 block text-sm
                    text-[var(--bad)]
                  "
                >
                  {errors.password}
                </span>
              )}
            </div>

            {/* Submit button */}

            <div className="pt-2">
              <Button
                type="submit"
                disabled={loading}
                aria-busy={loading}
                className="
                  h-14 w-full rounded-xl
                  bg-[#2563eb]
                  text-lg font-semibold text-white
                  shadow-lg shadow-blue-600/15
                  transition-colors duration-200
                  hover:bg-[#1d4ed8]
                  hover:shadow-blue-600/25
                "
              >
                {loading ? (
                  <span className="flex items-center gap-3">
                    <RefreshCw className="h-5 w-5 animate-spin" />
                    Opening workspace…
                  </span>
                ) : (
                  "Sign In"
                )}
              </Button>
            </div>
          </form>

          {/* Registration link */}

          <p
            className="
              mt-7 text-center text-base
              text-[var(--muted)]
            "
          >
            Don't have an account?{" "}

            <Link
              to="/register"
              className="
                font-semibold text-blue-400
                transition-colors
                hover:text-blue-300
                hover:underline
              "
            >
              Create an account
            </Link>
          </p>

          {/* Footer */}

          <div
            className="
              mt-10 flex items-center justify-center
              gap-2 border-t border-[var(--edge)]
              pt-6 text-sm text-[var(--muted)]
            "
          >
            <Shield className="h-4 w-4" />

            CloudResolve · Monitor. Detect. Resolve.
          </div>
        </div>
      </section>
    </main>
  );
}