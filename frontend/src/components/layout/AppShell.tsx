"use client";

import { Suspense, useEffect, useState, type ReactNode } from "react";
import { api } from "@/lib/api";
import type { User } from "@/types/meeting";
import Navbar from "./Navbar";
import Sidebar from "./Sidebar";
import styles from "./AppShell.module.css";

export default function AppShell({ children }: { children: ReactNode }) {
  const [user, setUser] = useState<User | null>(null);
  const [sidebarOpen, setSidebarOpen] = useState(false);

  useEffect(() => {
    const load = () =>
      api
        .getCurrentUser()
        .then(setUser)
        .catch(() => setUser(null)); // navbar falls back to a generic user
    load();
    // The Settings page fires this event after saving, so the navbar refreshes
    window.addEventListener("meetnow:user-updated", load);
    return () => window.removeEventListener("meetnow:user-updated", load);
  }, []);

  return (
    <div className={styles.shell}>
      <Navbar
        userName={user?.full_name ?? "Guest User"}
        userEmail={user?.email ?? ""}
        onMenuClick={() => setSidebarOpen(true)}
        userAvatar={user?.avatar_url ?? null}
      />
      <div className={styles.body}>
        {/* usePathname() inside Sidebar needs a Suspense boundary (Next.js 16 Cache Components) */}
        <Suspense fallback={null}>
          <Sidebar open={sidebarOpen} onClose={() => setSidebarOpen(false)} />
        </Suspense>
        <main className={styles.content}>{children}</main>
      </div>
    </div>
  );
}
