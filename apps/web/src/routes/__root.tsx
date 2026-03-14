import { createRootRouteWithContext, Outlet, Link, useRouterState } from "@tanstack/react-router";
import type { QueryClient } from "@tanstack/react-query";
import { Box, Layers, Activity, Menu, X } from "lucide-react";
import { useState } from "react";
import { cn } from "../lib/utils";

type RouterContext = {
  queryClient: QueryClient;
};

export const Route = createRootRouteWithContext<RouterContext>()({
  component: RootLayout,
});

const navItems = [
  { to: "/", label: "Dashboard", icon: Activity },
  { to: "/parts", label: "Parts", icon: Box },
  { to: "/boms", label: "BOMs", icon: Layers },
] as const;

function RootLayout() {
  const [mobileOpen, setMobileOpen] = useState(false);
  const routerState = useRouterState();
  const currentPath = routerState.location.pathname;

  return (
    <div className="min-h-screen bg-surface-50">
      <nav className="fixed top-0 left-0 right-0 z-50 h-14 border-b border-surface-200 bg-white/80 backdrop-blur-md">
        <div className="mx-auto flex h-full max-w-7xl items-center justify-between px-4">
          <div className="flex items-center gap-8">
            <Link to="/" className="flex items-center gap-2">
              <div className="flex h-8 w-8 items-center justify-center rounded-lg bg-primary-600 text-white font-bold text-sm">
                f9
              </div>
              <span className="text-lg font-semibold text-surface-900">fab9</span>
            </Link>
            <div className="hidden md:flex items-center gap-1">
              {navItems.map((item) => {
                const isActive =
                  item.to === "/" ? currentPath === "/" : currentPath.startsWith(item.to);
                return (
                  <Link
                    key={item.to}
                    to={item.to}
                    className={cn(
                      "flex items-center gap-2 rounded-lg px-3 py-1.5 text-sm font-medium transition-colors",
                      isActive
                        ? "bg-primary-50 text-primary-700"
                        : "text-surface-600 hover:bg-surface-100 hover:text-surface-900",
                    )}
                  >
                    <item.icon className="h-4 w-4" />
                    {item.label}
                  </Link>
                );
              })}
            </div>
          </div>
          <button
            className="md:hidden p-2 rounded-lg hover:bg-surface-100"
            onClick={() => setMobileOpen(!mobileOpen)}
          >
            {mobileOpen ? <X className="h-5 w-5" /> : <Menu className="h-5 w-5" />}
          </button>
        </div>
      </nav>

      {mobileOpen && (
        <div className="fixed inset-0 z-40 md:hidden">
          <div className="absolute inset-0 bg-black/20" onClick={() => setMobileOpen(false)} />
          <div className="absolute top-14 left-0 right-0 border-b border-surface-200 bg-white p-4">
            {navItems.map((item) => (
              <Link
                key={item.to}
                to={item.to}
                onClick={() => setMobileOpen(false)}
                className="flex items-center gap-2 rounded-lg px-3 py-2 text-sm font-medium text-surface-700 hover:bg-surface-100"
              >
                <item.icon className="h-4 w-4" />
                {item.label}
              </Link>
            ))}
          </div>
        </div>
      )}

      <main className="mx-auto max-w-7xl px-4 pt-20 pb-12">
        <Outlet />
      </main>
    </div>
  );
}
