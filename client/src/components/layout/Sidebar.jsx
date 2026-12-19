import { NavLink, useNavigate } from "react-router-dom";
import { useEffect } from "react";

import {
  LayoutDashboard,
  Server,
  AlertTriangle,
  User,
  LogOut,
  Cloud,
  ChevronLeft,
  ChevronRight,
  X,
  Menu,
} from "lucide-react";

import { cn } from "@/lib/utils";
import { useAuth } from "@/context/AuthContext";

const NAV = [
  { to: "/dashboard", label: "Overview", icon: LayoutDashboard },
  { to: "/services", label: "Services", icon: Server },
  { to: "/incidents", label: "Incidents", icon: AlertTriangle },
  { to: "/profile", label: "Profile", icon: User },
];

/* ========================================
   CloudResolve Branding
   ======================================== */

function Brand({ compact = false }) {
  return (
    <span className="inline-flex items-center gap-3.5">
      <span
        className="
          grid h-[54px] w-[54px] shrink-0
          place-items-center rounded-[14px]
          border border-[#60a5fa]/50
          bg-[#2563eb] text-white logo-glow
        "
      >
        <Cloud className="h-8 w-8" />
      </span>

      {!compact && (
        <span
          className="
            whitespace-nowrap
            text-[24px] xl:text-[28px]
            font-bold tracking-[-0.045em]
            text-[var(--ink)]
          "
        >
          CloudResolve
        </span>
      )}
    </span>
  );
}

/* ========================================
   Navigation Section
   ======================================== */

function NavSection({ compact, onClose }) {
  const { logout } = useAuth();
  const navigate = useNavigate();

  const handleLogout = () => {
    logout();
    navigate("/login");
    onClose?.();
  };

  return (
    <>
      {/* Logo header */}

      <div
        className={cn(
          "flex h-[76px] lg:h-[96px] shrink-0 items-center",
          "border-b border-[var(--edge)]",
          compact ? "justify-center" : "px-5 xl:px-6"
        )}
      >
        <NavLink
          to="/dashboard"
          onClick={onClose}
          aria-label="CloudResolve overview"
        >
          <Brand compact={compact} />
        </NavLink>
      </div>

      {/* Workspace navigation */}

      <nav
        aria-label="Workspace navigation"
        className={cn(
          "flex-1 overflow-y-auto pt-9",
          compact ? "px-3" : "px-4 xl:px-5"
        )}
      >
        {!compact && (
          <div
            className="
              mb-5 px-3
              text-[14px] font-semibold
              uppercase tracking-[0.15em]
              text-[var(--muted)]
            "
          >
            Workspace
          </div>
        )}

        <div className="space-y-3">
          {NAV.map(({ to, label, icon: Icon }) => (
            <NavLink
              key={to}
              to={to}
              onClick={onClose}
              title={compact ? label : undefined}
              aria-label={label}
              className={({ isActive }) =>
                cn(
                  "relative flex min-h-[64px]",
                  "items-center gap-4 rounded-xl",
                  "border text-[18px] font-medium",
                  "transition-all duration-200",

                  compact
                    ? "justify-center px-0"
                    : "px-4 py-3",

                  isActive
                    ? [
                        "border-blue-400/25",
                        "bg-blue-500/[0.12]",
                        "text-blue-400",
                        "before:absolute",
                        "before:inset-y-3",
                        "before:-left-px",
                        "before:w-1",
                        "before:rounded-full",
                        "before:bg-blue-400",
                      ].join(" ")
                    : [
                        "border-transparent",
                        "text-[var(--muted)]",
                        "hover:bg-[var(--raised)]",
                        "hover:text-[var(--ink)]",
                      ].join(" ")
                )
              }
            >
              <Icon className="h-[26px] w-[26px] shrink-0" />

              {!compact && (
                <span className="whitespace-nowrap">
                  {label}
                </span>
              )}
            </NavLink>
          ))}
        </div>
      </nav>

      {/* Sidebar footer */}

      <div
        className={cn(
          "mt-auto shrink-0 border-t",
          "border-[var(--edge)] py-5",
          compact ? "px-3" : "px-4 xl:px-5"
        )}
      >
        {/* Workspace information */}

        {!compact && (
          <div
            className="
              mb-5 rounded-2xl
              border border-[var(--edge)]
              bg-[var(--page)]
              p-5
              transition-colors duration-200
              hover:border-blue-400/30
            "
          >
            <div className="flex items-center gap-3">
              <span
                className="
                  h-3 w-3 shrink-0
                  rounded-full bg-blue-400
                "
              />

              <span
                className="
                  text-[16px] font-semibold
                  text-[var(--ink)]
                "
              >
                Monitoring Workspace
              </span>
            </div>

            <p
              className="
                mt-3 text-[14px]
                leading-relaxed
                text-[var(--muted)]
              "
            >
              Monitor services and manage infrastructure
              incidents in one unified workspace.
            </p>
          </div>
        )}

        {/* Logout button */}

        <button
          type="button"
          onClick={handleLogout}
          title={compact ? "Logout" : undefined}
          aria-label="Logout"
          className={cn(
            "flex min-h-[58px] w-full",
            "items-center gap-4 rounded-xl",
            "text-[var(--muted)]",
            "transition-colors duration-200",
            "hover:bg-red-500/10 hover:text-red-400",

            compact
              ? "justify-center"
              : "px-4 py-3"
          )}
        >
          <LogOut className="h-[25px] w-[25px] shrink-0" />

          {!compact && (
            <span className="text-[18px] font-medium">
              Logout
            </span>
          )}
        </button>
      </div>
    </>
  );
}

/* ========================================
   Desktop Sidebar
   ======================================== */

export function Sidebar({ collapsed, onToggle }) {
  return (
    <aside
      className={cn(
        "relative hidden h-dvh shrink-0 flex-col",
        "border-r border-[var(--edge)]",
        "bg-[var(--side)] md:flex",
        "transition-[width] duration-300 ease-in-out",

        collapsed
          ? "w-[96px]"
          : "w-[280px] lg:w-[320px] xl:w-[340px]"
      )}
    >
      <NavSection compact={collapsed} />

      {/* Collapse / expand button */}

      <button
        type="button"
        onClick={onToggle}
        aria-expanded={!collapsed}
        aria-label={
          collapsed ? "Expand sidebar" : "Collapse sidebar"
        }
        title={
          collapsed ? "Expand sidebar" : "Collapse sidebar"
        }
        className="
          absolute -right-4
          top-[60px] lg:top-[80px]
          z-30 flex h-8 w-8
          items-center justify-center
          rounded-full
          border border-[var(--edge)]
          bg-[var(--panel)]
          text-[var(--muted)]
          shadow-md
          transition-colors duration-200
          hover:border-blue-400/50
          hover:bg-[var(--raised)]
          hover:text-blue-400
        "
      >
        {collapsed ? (
          <ChevronRight className="h-5 w-5" />
        ) : (
          <ChevronLeft className="h-5 w-5" />
        )}
      </button>
    </aside>
  );
}

/* ========================================
   Mobile Navigation Drawer
   ======================================== */

export function MobileDrawer({ open, onClose }) {
  useEffect(() => {
    if (!open) return;

    const handleKeyDown = (event) => {
      if (event.key === "Escape") {
        onClose?.();
      }
    };

    document.addEventListener("keydown", handleKeyDown);

    return () => {
      document.removeEventListener("keydown", handleKeyDown);
    };
  }, [open, onClose]);

  if (!open) return null;

  return (
    <>
      {/* Background overlay */}

      <div
        className="
          fixed inset-0 z-40
          bg-black/60 backdrop-blur-sm
          md:hidden
        "
        onClick={onClose}
        aria-hidden="true"
      />

      {/* Mobile sidebar */}

      <aside
        aria-label="Mobile navigation"
        className="
          fixed inset-y-0 left-0 z-50
          flex w-[340px] max-w-[90vw]
          flex-col
          border-r border-[var(--edge)]
          bg-[var(--side)]
          shadow-2xl md:hidden
        "
      >
        <div className="flex shrink-0 justify-end px-3 pt-2">
          <button
            type="button"
            onClick={onClose}
            aria-label="Close navigation"
            className="
              grid h-9 w-9 place-items-center
              rounded-lg
              text-[var(--muted)]
              transition-colors
              hover:bg-[var(--raised)]
              hover:text-[var(--ink)]
            "
          >
            <X className="h-6 w-6" />
          </button>
        </div>

        <NavSection
          compact={false}
          onClose={onClose}
        />
      </aside>
    </>
  );
}

/* ========================================
   Mobile Menu Button
   ======================================== */

export function MobileMenuButton({ onClick }) {
  return (
    <button
      type="button"
      onClick={onClick}
      aria-label="Open menu"
      className="
        flex h-[52px] w-[52px]
        items-center justify-center
        rounded-xl
        text-[var(--muted)]
        transition-colors duration-200
        hover:bg-[var(--raised)]
        hover:text-[var(--ink)]
        md:hidden
      "
    >
      <Menu className="h-7 w-7" />
    </button>
  );
}