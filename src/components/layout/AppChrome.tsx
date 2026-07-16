"use client";

import { usePathname } from "next/navigation";
import { Header } from "@/components/layout/Header";
import { Footer } from "@/components/layout/Footer";
import { AppSidebar } from "@/components/layout/AppSidebar";
import { UserAccountBar } from "@/components/layout/user-account-bar";

function useWorkspaceLayout(pathname: string) {
  if (pathname.startsWith("/login") || pathname.startsWith("/register")) return "auth";
  if (
    pathname.startsWith("/create") ||
    pathname.startsWith("/dashboard") ||
    pathname.startsWith("/templates") ||
    pathname.startsWith("/pricing")
  ) {
    return "workspace";
  }
  return "marketing";
}

export function AppChrome({ children }: { children: React.ReactNode }) {
  const pathname = usePathname() || "/";
  const mode = useWorkspaceLayout(pathname);

  if (mode === "auth") {
    return <main className="flex-1">{children}</main>;
  }

  if (mode === "workspace") {
    const fillHeight = pathname.startsWith("/create");
    return (
      <div className="flex h-screen overflow-hidden bg-[#0c0c0e]">
        <AppSidebar />
        <div className="flex min-h-0 min-w-0 flex-1 flex-col overflow-hidden">
          <header className="flex h-14 shrink-0 items-center justify-end gap-3 border-b border-white/5 px-4 md:px-6">
            <UserAccountBar />
          </header>
          <main
            className={
              fillHeight
                ? "flex min-h-0 flex-1 flex-col overflow-hidden"
                : "min-h-0 flex-1 overflow-y-auto"
            }
          >
            {children}
          </main>
        </div>
      </div>
    );
  }

  return (
    <>
      <Header />
      <main className="flex-1">{children}</main>
      <Footer />
    </>
  );
}
