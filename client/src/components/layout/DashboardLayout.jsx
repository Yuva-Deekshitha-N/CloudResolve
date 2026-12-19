import { useState } from "react";
import { Outlet } from "react-router-dom";
import { Sidebar, MobileDrawer } from "./Sidebar";
import Header from "./Header";
import { RefreshProvider } from "@/context/RefreshContext";

export default function DashboardLayout() {
  const [mobileOpen, setMobileOpen] = useState(false);
  const [collapsed, setCollapsed] = useState(false);

  const toggleSidebar = () => {
    setCollapsed((v) => !v);
  };

  return (
    <RefreshProvider>
      <div
        className="
          flex h-dvh w-full
          overflow-hidden
          bg-[var(--page)]
          text-[var(--ink)]
        "
      >
        {/* Fixed sidebar */}
        <Sidebar
          collapsed={collapsed}
          onToggle={toggleSidebar}
        />

        {/* Mobile navigation */}
        <MobileDrawer
          open={mobileOpen}
          onClose={() => setMobileOpen(false)}
        />

        {/* Right workspace */}
        <div
          className="
            flex min-h-0 min-w-0 flex-1
            flex-col overflow-hidden
          "
        >
          {/* Fixed top header */}
          <div className="relative z-30 shrink-0">
            <Header
              onMobileMenu={() => setMobileOpen(true)}
              onToggleSidebar={toggleSidebar}
            />
          </div>

          {/* Independently scrollable content */}
          <main
            className="
              workspace-content
              min-h-0 min-w-0 flex-1
              overflow-y-auto overflow-x-hidden
              bg-[var(--page)]
              p-4 sm:p-6 lg:p-8
              2xl:px-10 2xl:py-8
            "
          >
            <Outlet />
          </main>
        </div>
      </div>
    </RefreshProvider>
  );
}