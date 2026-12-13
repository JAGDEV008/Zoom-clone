"use client";

import { useCallback, useEffect, useState } from "react";
import Link from "next/link";
import { ArrowLeft, SearchX } from "lucide-react";
import Button from "@/components/ui/Button";
import EmptyState from "@/components/ui/EmptyState";
import Spinner from "@/components/ui/Spinner";
import { api } from "@/lib/api";
import { formatDateTime, formatMeetingCode } from "@/lib/format";
import type { Meeting } from "@/types/meeting";
import InviteLinkBox from "./InviteLinkBox";
import StatusBadge from "./StatusBadge";
import styles from "./MeetingDetails.module.css";
import StartMeetingButton from "./StartMeetingButton";

export default function MeetingDetails({ code }: { code: string }) {
  const [meeting, setMeeting] = useState<Meeting | null>(null);
  const [error, setError] = useState<string | null>(null);

  const load = useCallback(async () => {
    setError(null);
    try {
      setMeeting(await api.getMeeting(code));
    } catch (err) {
      setError(err instanceof Error ? err.message : "Something went wrong.");
    }
  }, [code]);

  useEffect(() => {
    let active = true;
    api
      .getMeeting(code)
      .then((m) => {
        if (!active) return;
        setMeeting(m);
        setError(null);
      })
      .catch((err) => {
        if (!active) return;
        setError(err instanceof Error ? err.message : "Something went wrong.");
      });
    return () => {
      active = false;
    };
  }, [code]);

  if (error) {
    return (
      <EmptyState
        icon={<SearchX size={26} />}
        title="Could not load this meeting"
        description={error}
        action={
          <Button variant="secondary" onClick={load}>
            Try again
          </Button>
        }
      />
    );
  }

  if (!meeting) {
    return (
      <div className={styles.loading}>
        <Spinner size={32} />
      </div>
    );
  }

  const canJoin = meeting.status === "scheduled" || meeting.status === "live";
  const when = meeting.scheduled_start ?? meeting.started_at ?? meeting.created_at;

  const rows: [string, string][] = [
    ["Meeting ID", formatMeetingCode(meeting.meeting_code)],
    ["Host", meeting.host_name],
    [meeting.scheduled_start ? "Scheduled for" : "Started at", formatDateTime(when)],
    ["Duration", `${meeting.duration_minutes} minutes`],
    ["Type", meeting.meeting_type === "instant" ? "Instant meeting" : "Scheduled meeting"],
  ];
  if (meeting.ended_at) rows.push(["Ended at", formatDateTime(meeting.ended_at)]);

  return (
    <div className={styles.page}>
      <Link href="/" className={styles.back}>
        <ArrowLeft size={16} /> Back to home
      </Link>

      <div className={styles.card}>
        <div className={styles.header}>
          <h1 className={styles.title}>{meeting.title}</h1>
          <StatusBadge status={meeting.status} />
        </div>

        {meeting.description && <p className={styles.description}>{meeting.description}</p>}

        <dl className={styles.grid}>
          {rows.map(([label, value]) => (
            <div key={label} className={styles.row}>
              <dt>{label}</dt>
              <dd>{value}</dd>
            </div>
          ))}
        </dl>

        {canJoin && (
          <div className={styles.section}>
            <h2>Invitation link</h2>
            <InviteLinkBox code={meeting.meeting_code} />
            <div className={styles.actions}>
              <StartMeetingButton
                code={meeting.meeting_code}
                label={meeting.status === "live" ? "Rejoin meeting" : "Start meeting"}
              />
            </div>
          </div>
        )}
      </div>
    </div>
  );
}