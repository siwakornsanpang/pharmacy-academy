"use client";

import { useEffect, useState } from "react";
import { usePathname, useRouter } from "next/navigation";
import Header from "./layout/Header";
import Sidebar from "./layout/Sidebar";
import { isBackofficeHub } from "@/config/menu";
import { getStaff, type MockStaff } from "@/lib/session";

export default function BackofficeLayout({ children }: { children: React.ReactNode }) {
  const pathname = usePathname();
  const router = useRouter();
  const isHub = isBackofficeHub(pathname);
  const [isSidebarOpen, setIsSidebarOpen] = useState(!isHub);
  const [staff, setStaff] = useState<MockStaff | null>(null);

  useEffect(() => {
    const s = getStaff();
    if (!s) router.replace("/login");
    else setStaff(s);
  }, [router]);

  useEffect(() => {
    setIsSidebarOpen(!isHub);
  }, [isHub]);

  if (!staff) return null;

  return (
    <div
      className="min-h-screen font-sans"
      style={{
        background:
          "radial-gradient(ellipse 80% 50% at 50% -10%, rgba(115,115,0,0.16), transparent 55%), linear-gradient(180deg, #f3f1dc 0%, #f7f4ea 180px, #f7f4ea 100%)",
      }}
    >
      <Header variant={isHub ? "hub" : "module"} onToggle={() => setIsSidebarOpen((p) => !p)} userName={staff.displayName} />
      {!isHub && <Sidebar isOpen={isSidebarOpen} userName={staff.displayName} />}
      <main
        className={`pt-[72px] transition-all duration-300 ease-in-out ${!isHub && isSidebarOpen ? "pl-[240px]" : "pl-0"}`}
      >
        <div className={isHub ? "p-0" : "p-6"}>{children}</div>
      </main>
    </div>
  );
}
