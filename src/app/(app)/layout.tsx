import type { ReactNode } from "react";

import { DesktopSidebar, MobileHeader, MobileNav } from "@/components/app-nav";
import { requireUser } from "@/lib/auth";

export default async function AppLayout({ children }: { children: ReactNode }) {
  const user = await requireUser();
  const name = user.name || user.email.split("@")[0];

  return (
    <div className="min-h-screen lg:flex">
      <DesktopSidebar userName={name} userEmail={user.email} />
      <div className="min-w-0 flex-1">
        <MobileHeader userName={name} />
        <main className="mx-auto w-full max-w-6xl px-4 pb-28 pt-6 sm:px-6 lg:px-10 lg:pb-12 lg:pt-10">
          {children}
        </main>
      </div>
      <MobileNav />
    </div>
  );
}
