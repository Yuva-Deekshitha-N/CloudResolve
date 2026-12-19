import { useNavigate } from "react-router-dom";
import {
  LogOut,
  Sun,
  Moon,
  User,
  Mail,
  CalendarDays,
  ShieldCheck,
  Settings,
  Monitor,
} from "lucide-react";

import { useAuth } from "@/context/AuthContext";
import { useTheme } from "@/context/ThemeContext";
import { fmtDateTime } from "@/utils/formatters";

function getInitials(name = "") {
  return name
    .trim()
    .split(/\s+/)
    .map((w) => w[0])
    .join("")
    .toUpperCase()
    .slice(0, 2);
}

/* ========================================
   Account Information Row
   ======================================== */

function AccountRow({ icon: Icon, label, value }) {
  return (
    <div
      className="
        flex flex-col gap-3 py-6
        sm:flex-row sm:items-center
        sm:justify-between
      "
    >
      <div className="flex items-center gap-4">
        <div
          className="
            flex h-12 w-12 shrink-0
            items-center justify-center
            rounded-xl bg-[var(--raised)]
            text-[var(--muted)]
          "
        >
          <Icon className="h-[22px] w-[22px]" />
        </div>

        <span
          className="
            text-[17px] font-medium
            text-[var(--muted)]
          "
        >
          {label}
        </span>
      </div>

      <span
        className="
          break-all text-[17px] font-semibold
          text-[var(--ink)] sm:text-right
        "
      >
        {value || "—"}
      </span>
    </div>
  );
}

/* ========================================
   Profile Page
   ======================================== */

export default function ProfilePage() {
  const { user, logout } = useAuth();
  const { theme, toggle } = useTheme();
  const navigate = useNavigate();

  const handleLogout = () => {
    logout();
    navigate("/login");
  };

  if (!user) return null;

  return (
    <div className="mx-auto w-full max-w-[1100px] pb-10">

      {/* Page heading */}

      <header className="mb-9">
        <h1
          className="
            text-[34px] sm:text-[40px]
            font-bold tracking-[-0.045em]
            text-[var(--ink)]
          "
        >
          My Profile
        </h1>

        <p
          className="
            mt-2 text-[17px] sm:text-[18px]
            leading-relaxed text-[var(--muted)]
          "
        >
          Manage your account information and workspace
          preferences.
        </p>
      </header>

      <div className="flex flex-col gap-7">

        {/* ========================================
            Profile Overview Card
           ======================================== */}

        <section
          className="
            overflow-hidden rounded-2xl
            border border-[var(--edge)]
            bg-[var(--panel)]
          "
        >
          {/* Decorative profile banner */}

          <div
            className="relative h-[120px] sm:h-[150px]"
            style={{
              backgroundImage: `
                radial-gradient(
                  ellipse at 20% 100%,
                  #2563eb55,
                  transparent 70%
                ),
                linear-gradient(
                  110deg,
                  #14294b,
                  #101b35
                )
              `,
            }}
          >
            <div
              className="absolute inset-0 opacity-20"
              style={{
                backgroundImage: `
                  linear-gradient(
                    #80a6ff33 1px,
                    transparent 1px
                  ),
                  linear-gradient(
                    90deg,
                    #80a6ff33 1px,
                    transparent 1px
                  )
                `,
                backgroundSize: "30px 30px",
              }}
            />
          </div>

          <div className="relative px-6 pb-8 sm:px-9">

            {/* Large avatar */}

            <div
              className="
                -mt-[52px] flex h-[104px] w-[104px]
                items-center justify-center
                rounded-full
                border-[5px] border-[var(--panel)]
                bg-[#1d4ed8]
                text-[36px] font-bold text-white
                shadow-xl
              "
            >
              {getInitials(user.name)}
            </div>

            <div
              className="
                mt-5 flex flex-col gap-5
                sm:flex-row sm:items-center
                sm:justify-between
              "
            >
              <div>
                <h2
                  className="
                    text-[28px] sm:text-[32px]
                    font-bold tracking-tight
                    text-[var(--ink)]
                  "
                >
                  {user.name}
                </h2>

                <div
                  className="
                    mt-2 flex items-center gap-2
                    text-[16px] text-[var(--muted)]
                  "
                >
                  <Mail className="h-[18px] w-[18px]" />
                  <span className="break-all">
                    {user.email}
                  </span>
                </div>
              </div>

              <div
                className="
                  inline-flex w-fit items-center gap-2.5
                  rounded-xl border border-blue-500/25
                  bg-blue-500/10 px-4 py-3
                  text-[15px] font-medium text-blue-400
                "
              >
                <ShieldCheck className="h-5 w-5" />
                Workspace Member
              </div>
            </div>
          </div>
        </section>

        {/* ========================================
            Account Information
           ======================================== */}

        <section
          className="
            rounded-2xl border border-[var(--edge)]
            bg-[var(--panel)] p-6 sm:p-8
          "
        >
          <div className="mb-4 flex items-start gap-4">
            <div
              className="
                flex h-12 w-12 shrink-0
                items-center justify-center
                rounded-xl bg-blue-500/10
                text-blue-400
              "
            >
              <User className="h-6 w-6" />
            </div>

            <div>
              <h2
                className="
                  text-[23px] font-semibold
                  text-[var(--ink)]
                "
              >
                Account Information
              </h2>

              <p
                className="
                  mt-1 text-[15px]
                  text-[var(--muted)]
                "
              >
                Your personal details and account information.
              </p>
            </div>
          </div>

          <div className="divide-y divide-[var(--edge)]">
            <AccountRow
              icon={User}
              label="Full name"
              value={user.name}
            />

            <AccountRow
              icon={Mail}
              label="Email address"
              value={user.email}
            />

            <AccountRow
              icon={CalendarDays}
              label="Member since"
              value={
                user.createdAt
                  ? fmtDateTime(user.createdAt)
                  : "—"
              }
            />
          </div>
        </section>

        {/* ========================================
            Workspace Preferences
           ======================================== */}

        <section
          className="
            rounded-2xl border border-[var(--edge)]
            bg-[var(--panel)] p-6 sm:p-8
          "
        >
          <div className="mb-7 flex items-start gap-4">
            <div
              className="
                flex h-12 w-12 shrink-0
                items-center justify-center
                rounded-xl bg-violet-500/10
                text-violet-400
              "
            >
              <Settings className="h-6 w-6" />
            </div>

            <div>
              <h2
                className="
                  text-[23px] font-semibold
                  text-[var(--ink)]
                "
              >
                Workspace Preferences
              </h2>

              <p
                className="
                  mt-1 text-[15px]
                  text-[var(--muted)]
                "
              >
                Customize your CloudResolve experience.
              </p>
            </div>
          </div>

          {/* Theme settings */}

          <div
            className="
              flex flex-col gap-5
              rounded-xl border border-[var(--edge)]
              bg-[var(--page)] p-5 sm:p-6
              sm:flex-row sm:items-center
              sm:justify-between
            "
          >
            <div className="flex items-center gap-4">
              <div
                className="
                  flex h-12 w-12 shrink-0
                  items-center justify-center
                  rounded-xl bg-[var(--raised)]
                  text-[var(--muted)]
                "
              >
                <Monitor className="h-6 w-6" />
              </div>

              <div>
                <h3
                  className="
                    text-[18px] font-semibold
                    text-[var(--ink)]
                  "
                >
                  Appearance
                </h3>

                <p
                  className="
                    mt-1 text-[15px]
                    text-[var(--muted)]
                  "
                >
                  Choose your preferred interface theme.
                </p>
              </div>
            </div>

            {/* Interactive theme switch */}

            <div
              className="
                flex shrink-0 items-center gap-1
                rounded-xl border border-[var(--edge)]
                bg-[var(--panel)] p-1.5
              "
            >
              <button
                type="button"
                aria-pressed={theme === "light"}
                onClick={() => {
                  if (theme !== "light") toggle();
                }}
                className={`
                  flex flex-1 items-center justify-center
                  gap-2 rounded-lg px-4 py-3
                  text-[15px] font-medium
                  transition-all duration-200
                  ${
                    theme === "light"
                      ? "bg-[#2563eb] text-white shadow-sm"
                      : "text-[var(--muted)] hover:bg-[var(--raised)]"
                  }
                `}
              >
                <Sun className="h-5 w-5" />
                Light
              </button>

              <button
                type="button"
                aria-pressed={theme === "dark"}
                onClick={() => {
                  if (theme !== "dark") toggle();
                }}
                className={`
                  flex flex-1 items-center justify-center
                  gap-2 rounded-lg px-4 py-3
                  text-[15px] font-medium
                  transition-all duration-200
                  ${
                    theme === "dark"
                      ? "bg-[#2563eb] text-white shadow-sm"
                      : "text-[var(--muted)] hover:bg-[var(--raised)]"
                  }
                `}
              >
                <Moon className="h-5 w-5" />
                Dark
              </button>
            </div>
          </div>
        </section>

        {/* ========================================
            Session Management
           ======================================== */}

        <section
          className="
            rounded-2xl border border-[var(--edge)]
            bg-[var(--panel)] p-6 sm:p-8
          "
        >
          <div
            className="
              flex flex-col gap-6
              sm:flex-row sm:items-center
              sm:justify-between
            "
          >
            <div className="flex items-start gap-4">
              <div
                className="
                  flex h-12 w-12 shrink-0
                  items-center justify-center
                  rounded-xl bg-red-500/10
                  text-red-400
                "
              >
                <LogOut className="h-6 w-6" />
              </div>

              <div>
                <h2
                  className="
                    text-[22px] font-semibold
                    text-[var(--ink)]
                  "
                >
                  Session Management
                </h2>

                <p
                  className="
                    mt-1 text-[15px]
                    leading-relaxed
                    text-[var(--muted)]
                  "
                >
                  Sign out of your current CloudResolve session.
                </p>
              </div>
            </div>

            <button
              type="button"
              onClick={handleLogout}
              className="
                flex min-h-[50px] shrink-0
                items-center justify-center gap-3
                rounded-xl border border-red-500/30
                bg-red-500/10 px-7 py-3
                text-[16px] font-semibold text-red-400
                transition-all duration-200
                hover:border-red-500/60
                hover:bg-red-500/20
              "
            >
              <LogOut className="h-5 w-5" />
              Sign out
            </button>
          </div>
        </section>

        {/* Footer */}

        <p
          className="
            py-2 text-center text-[14px]
            text-[var(--muted)]
          "
        >
          CloudResolve · Monitor. Detect. Resolve.
        </p>
      </div>
    </div>
  );
}