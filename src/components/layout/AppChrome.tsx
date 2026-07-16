"use client";

import { usePathname } from "next/navigation";
import { Header } from "@/components/layout/Header";
import { Footer } from "@/components/layout/Footer";
import { AppSidebar } from "@/components/layout/AppSidebar";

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
        <main
          className={
            fillHeight
              ? "flex min-h-0 min-w-0 flex-1 flex-col overflow-hidden"
              : "min-h-0 min-w-0 flex-1 overflow-y-auto"
          }
        >
          {children}
        </main>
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
