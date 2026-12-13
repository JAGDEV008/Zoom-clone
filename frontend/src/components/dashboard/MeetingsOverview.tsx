"use client";

import { useCallback, useEffect, useState } from "react";
import { CalendarDays, History } from "lucide-react";
import { api } from "@/lib/api";
import type { Meeting } from "@/types/meeting";
import MeetingSection from "./MeetingSection";
import styles from "./MeetingsOverview.module.css";

type Tab = "upcoming" | "recent";

export default function MeetingsOverview() {
  const [tab, setTab] = useState<Tab>("upcoming");
  const [upcoming, setUpcoming] = useState<Meeting[] | null>(null);
  const [recent, setRecent] = useState<Meeting[] | null>(null);
  const [error, setError] = useState<string | null>(null);

  const load = useCallback(async () => {
    setError(null);
    setUpcoming(null);
    setRecent(null);
    try {
      const [up, rec] = await Promise.all([
        api.getUpcomingMeetings(),
        api.getRecentMeetings(),
      ]);
      setUpcoming(up);
      setRecent(rec);
    } catch (err) {
      setError(err instanceof Error ? err.message : "Something went wrong.");
    }
  }, []);

  useEffect(() => {
    let active = true;
    Promise.all([api.getUpcomingMeetings(), api.getRecentMeetings()])
      .then(([up, rec]) => {
        if (!active) return;
        setUpcoming(up);
        setRecent(rec);
      })
      .catch((err) => {
        if (!active) return;
        setError(err instanceof Error ? err.message : "Something went wrong.");
      });
    return () => {
      active = false;
    };
  }, []);

  return (
    <div className={styles.page}>
      <h1 className={styles.title}>Meetings</h1>

      <div className={styles.tabs} role="tablist">
        <button
          role="tab"
          aria-selected={tab === "upcoming"}
          className={`${styles.tab} ${tab === "upcoming" ? styles.active : ""}`}
          onClick={() => setTab("upcoming")}
        >
          Upcoming{upcoming ? ` (${upcoming.length})` : ""}
        </button>
        <button
          role="tab"
          aria-selected={tab === "recent"}
          className={`${styles.tab} ${tab === "recent" ? styles.active : ""}`}
          onClick={() => setTab("recent")}
        >
          Recent{recent ? ` (${recent.length})` : ""}
        </button>
      </div>

      {tab === "upcoming" ? (
        <MeetingSection
          title="Upcoming meetings"
          meetings={upcoming}
          error={error}
          onRetry={load}
          emptyIcon={<CalendarDays size={26} />}
          emptyTitle="No upcoming meetings"
          emptyDescription="Use Schedule on the Home page to plan one."
        />
      ) : (
        <MeetingSection
          title="Recent meetings"
          meetings={recent}
          error={error}
          onRetry={load}
          emptyIcon={<History size={26} />}
          emptyTitle="No recent meetings"
          emptyDescription="Meetings you start or join will appear here."
        />
      )}
    </div>
  );
}