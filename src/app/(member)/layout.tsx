"use client";

import { useEffect } from "react";
import { usePathname, useRouter } from "next/navigation";
import MemberNavbar from "@/web/ui/MemberNavbar";
import Footer from "@/web/ui/Footer";
import { useAuth } from "@/web/member";
import "@/web/member.css";

export default function MemberLayout({ children }: { children: React.ReactNode }) {
  const { authReady, isLoggedIn } = useAuth();
  const router = useRouter();
  const pathname = usePathname();

  useEffect(() => {
    if (authReady && !isLoggedIn) router.replace(`/member-login?next=${encodeURIComponent(pathname)}`);
  }, [authReady, isLoggedIn, router, pathname]);

  if (!authReady || !isLoggedIn) return null;
  return (
    <div className="memberSite">
      <header style={{ position: "sticky", top: 0, zIndex: 1100 }}>
        <MemberNavbar />
      </header>
      <main style={{ flex: 1, display: "flex", flexDirection: "column", background: "#fff", paddingBottom: "var(--page-bottom-space)" }}>{children}</main>
      <Footer />
    </div>
  );
}
