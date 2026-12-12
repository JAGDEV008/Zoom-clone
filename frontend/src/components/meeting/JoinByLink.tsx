"use client";

import { useEffect, useState } from "react";
import Link from "next/link";
import { SearchX, Video } from "lucide-react";
import Button from "@/components/ui/Button";
import EmptyState from "@/components/ui/EmptyState";
import Spinner from "@/components/ui/Spinner";
import { api } from "@/lib/api";
import { formatMeetingCode } from "@/lib/format";
import JoinForm from "./JoinForm";
import styles from "./JoinByLink.module.css";

type ViewState =
  | { status: "loading" }
  | { status: "ready"; title: string }
  | { status: "blocked"; message: string };

export default function JoinByLink({ code }: { code: string }) {
  const [view, setView] = useState<ViewState>({ status: "loading" });

  useEffect(() => {
    let cancelled = false;
    api
      .validateMeeting(code)
      .then((result) => {
        if (cancelled) return;
        if (result.joinable) setView({ status: "ready", title: result.title });
        else setView({ status: "blocked", message: `This meeting has ${result.status}.` });
      })
      .catch((err: Error) => {
        if (!cancelled) setView({ status: "blocked", message: err.message });
      });
    return () => {
      cancelled = true; // ignore the result if the user already left the page
    };
  }, [code]);

  if (view.status === "loading") {
    return (
      <div className={styles.center}>
        <Spinner size={32} />
      </div>
    );
  }

  if (view.status === "blocked") {
    return (
      <div className={styles.card}>
        <EmptyState
          icon={<SearchX size={26} />}
          title="Cannot join this meeting"
          description={view.message}
          action={
            <Link href="/">
              <Button variant="secondary">Back to home</Button>
            </Link>
          }
        />
      </div>
    );
  }

  return (
    <div className={styles.card}>
      <div className={styles.header}>
        <span className={styles.icon}>
          <Video size={24} />
        </span>
        <h1 className={styles.title}>{view.title}</h1>
        <p className={styles.code}>Meeting ID: {formatMeetingCode(code.replace(/\D/g, ""))}</p>
      </div>
      <JoinForm code={code} />
    </div>
  );
}