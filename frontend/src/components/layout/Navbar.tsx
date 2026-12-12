"use client";

import Link from "next/link";
import { Menu, Settings, Video } from "lucide-react";
import ProfileMenu from "./ProfileMenu";
import styles from "./Navbar.module.css";

interface NavbarProps {
  userName: string;
  userEmail: string;
  onMenuClick: () => void;
  userAvatar: string | null;
}

export default function Navbar({ userName, userEmail, userAvatar, onMenuClick }: NavbarProps) {
  return (
    <header className={styles.navbar}>
      <div className={styles.left}>
        <button
          className={styles.menuButton}
          onClick={onMenuClick}
          aria-label="Open navigation menu"
        >
          <Menu size={22} />
        </button>
        <Link href="/" className={styles.logo}>
          <span className={styles.logoIcon}>
            <Video size={18} />
          </span>
          MeetNow
        </Link>
      </div>

      <div className={styles.right}>
        <Link href="/settings" className={styles.iconButton} aria-label="Settings">
          <Settings size={20} />
        </Link>
        <ProfileMenu name={userName} email={userEmail} avatarUrl={userAvatar} />
      </div>
    </header>
  );
}