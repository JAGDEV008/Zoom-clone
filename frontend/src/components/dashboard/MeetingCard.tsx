"use client";

import Link from "next/link";
import { Clock, Copy, Hash } from "lucide-react";
import Button from "@/components/ui/Button";
import { useToast } from "@/components/ui/Toast";
import { copyToClipboard } from "@/lib/clipboard";
import { buildInviteLink, formatDateTime, formatMeetingCode } from "@/lib/format";
import type { Meeting } from "@/types/meeting";
import styles from "./MeetingCard.module.css";
import StartMeetingButton from "@/components/meeting/StartMeetingButton";

const STATUS_LABEL: Record<Meeting["status"], string> = {
  scheduled: "Scheduled",
  live: "Live now",
  ended: "Ended",
  cancelled: "Cancelled",
};

export default function MeetingCard({ meeting }: { meeting: Meeting }) {
  const toast = useToast();

  // Upcoming meetings show their planned time, past ones show when they started
  const when = meeting.scheduled_start ?? meeting.started_at ?? meeting.created_at;
  const canJoin = meeting.status === "scheduled" || meeting.status === "live";

  async function handleCopy() {
    const ok = await copyToClipboard(buildInviteLink(meeting.meeting_code));
    if (ok) toast.success("Invitation link copied to clipboard");
    else toast.error("Could not copy the link. Please copy it manually.");
  }

  return (
    <article className={styles.card}>
      <div className={styles.info}>
        <div className={styles.titleRow}>
          <Link href={`/meetings/${meeting.meeting_code}`} className={styles.title}>
            {meeting.title}
          </Link>
          <span className={`${styles.badge} ${styles[meeting.status]}`}>
            {STATUS_LABEL[meeting.status]}
          </span>
        </div>
        <div className={styles.meta}>
          <span>
            <Clock size={14} /> {formatDateTime(when)} · {meeting.duration_minutes} min
          </span>
          <span>
            <Hash size={14} /> {formatMeetingCode(meeting.meeting_code)}
          </span>
        </div>
      </div>

      <div className={styles.actions}>

        {canJoin && (
          <StartMeetingButton
            code={meeting.meeting_code}
            label={meeting.status === "live" ? "Rejoin" : "Start"}
          />
        )}  

        {canJoin && (
          <Button
            variant="secondary"
            icon={<Copy size={16} />}
            onClick={handleCopy}
            aria-label={`Copy invitation link for ${meeting.title}`}
          >
            Invite
          </Button>
        )}
        <Link href={`/meetings/${meeting.meeting_code}`}>
          <Button variant="ghost">Details</Button>
        </Link>
      </div>
    </article>
  );
}