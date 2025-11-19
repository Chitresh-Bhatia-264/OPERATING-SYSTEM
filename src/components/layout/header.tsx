"use client";

import { usePathname } from "next/navigation";
import { SidebarTrigger } from "@/components/ui/sidebar";
import { ThemeToggle } from "@/components/theme-toggle";

export default function Header() {
  const pathname = usePathname();
  
  // Return null if it's the landing page
  if (pathname === '/') {
    return null;
  }
  
  const pageTitle =
    pathname
      .split("/")
      .pop()
      ?.replace(/-/g, " ") || "Dashboard";

  return (
    <header className="sticky top-0 z-10 flex h-16 items-center gap-4 border-b bg-background/80 px-4 backdrop-blur-sm sm:px-6">
      <div className="md:hidden">
        <SidebarTrigger />
      </div>
      <h1 className="hidden text-lg font-semibold capitalize md:block">
        {pageTitle === "dashboard" ? "Dashboard" : pageTitle}
      </h1>
      <div className="ml-auto flex items-center gap-4">
        <ThemeToggle />
      </div>
    </header>
  );
}
