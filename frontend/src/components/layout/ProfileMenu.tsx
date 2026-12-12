"use client";

import { useEffect, useRef, useState } from "react";
import { LogOut, Settings, User as UserIcon } from "lucide-react";
import Link from "next/link";
import Avatar from "@/components/ui/Avatar";
import { useToast } from "@/components/ui/Toast";
import styles from "./ProfileMenu.module.css";

interface ProfileMenuProps {
  name: string;
  email: string;
  avatarUrl: string | null;
}

export default function ProfileMenu({ name, email, avatarUrl }: ProfileMenuProps) {
  const [open, setOpen] = useState(false);
  const wrapperRef = useRef<HTMLDivElement>(null);
  const toast = useToast();

  // Close the menu when clicking anywhere outside of it
  useEffect(() => {
    if (!open) return;
    const onClick = (e: MouseEvent) => {
      if (!wrapperRef.current?.contains(e.target as Node)) setOpen(false);
    };
    document.addEventListener("mousedown", onClick);
    return () => document.removeEventListener("mousedown", onClick);
  }, [open]);

  return (
    <div className={styles.wrapper} ref={wrapperRef}>
      <button
        className={styles.avatarButton}
        onClick={() => setOpen((v) => !v)}
        aria-label="Open profile menu"
        aria-expanded={open}
      >
        <Avatar name={name} src={avatarUrl} size={36} />
      </button>

      {open && (
        <div className={styles.menu} role="menu">
          <div className={styles.header}>
            <Avatar name={name} src={avatarUrl} size={44} />
            <div>
              <div className={styles.name}>{name}</div>
              <div className={styles.email}>{email}</div>
            </div>
          </div>
          <Link href="/settings" className={styles.item} onClick={() => setOpen(false)}>
            <UserIcon size={18} /> My profile
          </Link>
          <Link href="/settings" className={styles.item} onClick={() => setOpen(false)}>
            <Settings size={18} /> Settings
          </Link>
          <button
            className={styles.item}
            onClick={() => {
              setOpen(false);
              toast.info("Sign out is not needed: a default user is always signed in.");
            }}
          >
            <LogOut size={18} /> Sign out
          </button>
        </div>
      )}
    </div>
  );
}