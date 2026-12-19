import { useLocation, useNavigate } from "react-router-dom";
import { useState, useRef, useEffect } from "react";

import {
  ChevronDown,
  ChevronRight,
  PanelLeft,
  Menu,
  Plus,
  RefreshCw,
  Sun,
  Moon,
  LogOut,
  User,
  Clock,
} from "lucide-react";

import { useAuth } from "@/context/AuthContext";
import { useTheme } from "@/context/ThemeContext";
import { useRefresh } from "@/context/RefreshContext";
import { cn } from "@/lib/utils";

const ROUTE_META = {
  "/dashboard": { title: "Overview" },
  "/services": { title: "Services" },
  "/incidents": { title: "Incidents" },
  "/profile": { title: "Profile" },
};

/* ========================================
   User Initials
   ======================================== */

function getInitials(name = "") {
  return (
    (name || "")
      .trim()
      .split(/\s+/)
      .map((word) => word[0])
      .join("")
      .toUpperCase()
      .slice(0, 2) || "U"
  );
}

/* ========================================
   Header Icon Button
   ======================================== */

function GhostBtn({
  onClick,
  disabled,
  label,
  children,
  className: cls,
}) {
  return (
    <button
      type="button"
      onClick={onClick}
      disabled={disabled}
      aria-label={label}
      title={label}
      className={cn(
        "flex h-[52px] w-[52px] shrink-0",
        "items-center justify-center rounded-xl",
        "text-[var(--muted)]",
        "hover:bg-[var(--raised)]",
        "hover:text-[var(--ink)]",
        "transition-colors duration-200",
        "disabled:cursor-not-allowed disabled:opacity-50",
        cls
      )}
    >
      {children}
    </button>
  );
}

/* ========================================
   User Profile Dropdown
   ======================================== */

function UserMenu({ user, onLogout }) {
  const [open, setOpen] = useState(false);
  const ref = useRef(null);
  const navigate = useNavigate();

  useEffect(() => {
    const handleOutsideClick = (event) => {
      if (
        ref.current &&
        !ref.current.contains(event.target)
      ) {
        setOpen(false);
      }
    };

    const handleEscape = (event) => {
      if (event.key === "Escape") {
        setOpen(false);
      }
    };

    document.addEventListener(
      "mousedown",
      handleOutsideClick
    );

    document.addEventListener(
      "keydown",
      handleEscape
    );

    return () => {
      document.removeEventListener(
        "mousedown",
        handleOutsideClick
      );

      document.removeEventListener(
        "keydown",
        handleEscape
      );
    };
  }, []);

  return (
    <div className="relative shrink-0" ref={ref}>
      <button
        type="button"
        onClick={() => setOpen((value) => !value)}
        className="
          flex min-h-[56px] items-center
          justify-center gap-2.5
          rounded-xl px-2
          text-[var(--muted)]
          hover:bg-[var(--raised)]
          transition-colors duration-200
        "
        aria-expanded={open}
        aria-label="User menu"
      >
        {/* Larger avatar */}

        <span
          className="
            grid h-12 w-12 shrink-0
            place-items-center rounded-full
            border border-blue-400/25
            bg-blue-500/15
            text-[17px] font-bold
            text-blue-400
          "
        >
          {getInitials(user?.name)}
        </span>

        <ChevronDown
          className={cn(
            "hidden h-[18px] w-[18px] sm:block",
            "transition-transform duration-200",
            open && "rotate-180"
          )}
        />
      </button>

      {/* Profile dropdown */}

      {open && (
        <div
          className="
            absolute right-0 top-full z-50
            mt-3 w-[280px] max-w-[90vw]
            rounded-2xl
            border border-[var(--edge)]
            bg-[var(--panel)]
            p-2 shadow-2xl
          "
        >
          <div
            className="
              flex items-center gap-3
              border-b border-[var(--edge)]
              px-3 py-4
            "
          >
            <span
              className="
                grid h-12 w-12 shrink-0
                place-items-center rounded-full
                bg-blue-500/15
                text-base font-bold text-blue-400
              "
            >
              {getInitials(user?.name)}
            </span>

            <div className="min-w-0">
              <p
                className="
                  truncate text-[16px]
                  font-semibold text-[var(--ink)]
                "
              >
                {user?.name}
              </p>

              <p
                className="
                  mt-1 truncate text-[13px]
                  text-[var(--muted)]
                "
              >
                {user?.email}
              </p>
            </div>
          </div>

          <div className="space-y-1 pt-2">
            <button
              type="button"
              onClick={() => {
                navigate("/profile");
                setOpen(false);
              }}
              className="
                flex min-h-[50px] w-full
                items-center gap-3 rounded-lg
                px-3 text-[16px]
                text-[var(--ink)]
                hover:bg-[var(--raised)]
                transition-colors
              "
            >
              <User className="h-5 w-5" />
              My Profile
            </button>

            <button
              type="button"
              onClick={() => {
                onLogout();
                setOpen(false);
              }}
              className="
                flex min-h-[50px] w-full
                items-center gap-3 rounded-lg
                px-3 text-[16px]
                text-[var(--bad)]
                hover:bg-red-500/10
                transition-colors
              "
            >
              <LogOut className="h-5 w-5" />
              Sign out
            </button>
          </div>
        </div>
      )}
    </div>
  );
}

/* ========================================
   Main Application Header
   ======================================== */

export default function Header({
  onMobileMenu,
  onToggleSidebar,
}) {
  const { pathname } = useLocation();
  const { user, logout } = useAuth();
  const { theme, toggle } = useTheme();

  const navigate = useNavigate();

  const {
    onRefresh,
    lastUpdated,
    refreshing,
  } = useRefresh() ?? {};

  const base = "/" + pathname.split("/")[1];

  const meta = ROUTE_META[base] ?? {
    title: "CloudResolve",
  };

  const handleLogout = () => {
    logout();
    navigate("/login");
  };

  return (
    <header
      className="
        relative z-20 flex
        h-[76px] lg:h-[96px]
        shrink-0 items-center justify-between
        gap-3
        border-b border-[var(--edge)]
        bg-[var(--side)]
        px-3 sm:px-6 xl:px-8
      "
    >
      {/* Left section */}

      <div className="flex min-w-0 items-center gap-3">

        {/* Mobile menu */}

        <div className="md:hidden">
          <GhostBtn
            label="Open menu"
            onClick={onMobileMenu}
          >
            <Menu className="h-6 w-6" />
          </GhostBtn>
        </div>

        {/* Desktop sidebar toggle */}

        <div className="hidden md:block">
          <GhostBtn
            label="Toggle sidebar"
            onClick={onToggleSidebar}
          >
            <PanelLeft className="h-6 w-6" />
          </GhostBtn>
        </div>

        <span
          className="
            hidden h-8 w-px shrink-0
            bg-[var(--edge)] lg:block
          "
        />

        {/* Breadcrumb */}

        <div className="flex min-w-0 items-center gap-3">
          <span
            className="
              hidden text-[18px] font-medium
              text-[var(--muted)] lg:block
            "
          >
            Workspace
          </span>

          <ChevronRight
            className="
              hidden h-[18px] w-[18px]
              shrink-0 text-[var(--muted)]
              lg:block
            "
          />

          <span
            className="
              truncate text-[18px]
              font-semibold text-[var(--ink)]
            "
          >
            {meta.title}
          </span>
        </div>
      </div>

      {/* Right section */}

      <div
        className="
          flex shrink-0 items-center
          gap-1 sm:gap-2 xl:gap-4
        "
      >

        {/* Avoid duplicate Add Service on dashboard */}

        {base !== "/dashboard" && base !== "/services" && (
          <button
            type="button"
            onClick={() => navigate("/services")}
            className="
              hidden h-[52px] items-center
              justify-center gap-2.5
              rounded-xl
              bg-[var(--accent)]
              px-5 text-[16px]
              font-semibold text-white
              hover:bg-[var(--accent-hover)]
              transition-colors duration-200
              xl:flex
            "
          >
            <Plus className="h-5 w-5" />
            Add Service
          </button>
        )}

        {/* Last updated */}

        {lastUpdated && (
          <div
            className="
              hidden items-center gap-2
              text-[15px] text-[var(--muted)]
              2xl:flex
            "
          >
            <Clock className="h-[18px] w-[18px]" />
            <span>Updated {lastUpdated}</span>
          </div>
        )}

        {/* Refresh */}

        {onRefresh && (
          <GhostBtn
            onClick={onRefresh}
            disabled={refreshing}
            label="Refresh workspace"
          >
            <RefreshCw
              className={cn(
                "h-[23px] w-[23px]",
                refreshing && "animate-spin"
              )}
            />
          </GhostBtn>
        )}

        {/* Theme toggle */}

        <GhostBtn
          onClick={toggle}
          label={`Switch to ${
            theme === "dark" ? "light" : "dark"
          } theme`}
        >
          {theme === "dark" ? (
            <Sun className="h-6 w-6" />
          ) : (
            <Moon className="h-6 w-6" />
          )}
        </GhostBtn>

        <span
          className="
            hidden h-9 w-px
            bg-[var(--edge)] sm:block
          "
        />

        {/* Profile */}

        <UserMenu
          user={user}
          onLogout={handleLogout}
        />
      </div>
    </header>
  );
}