import type { ReactNode } from "react";
import Button from "@/components/ui/Button";
import EmptyState from "@/components/ui/EmptyState";
import Spinner from "@/components/ui/Spinner";
import type { Meeting } from "@/types/meeting";
import MeetingCard from "./MeetingCard";
import styles from "./MeetingSection.module.css";

interface MeetingSectionProps {
  title: string;
  meetings: Meeting[] | null; // null = still loading
  error: string | null;
  onRetry: () => void;
  emptyIcon: ReactNode;
  emptyTitle: string;
  emptyDescription: string;
}

export default function MeetingSection({
  title,
  meetings,
  error,
  onRetry,
  emptyIcon,
  emptyTitle,
  emptyDescription,
}: MeetingSectionProps) {
  let content: ReactNode;

  if (error) {
    content = (
      <EmptyState
        icon={<span>!</span>}
        title="Could not load meetings"
        description={error}
        action={
          <Button variant="secondary" onClick={onRetry}>
            Try again
          </Button>
        }
      />
    );
  } else if (meetings === null) {
    content = (
      <div className={styles.loading}>
        <Spinner size={28} />
      </div>
    );
  } else if (meetings.length === 0) {
    content = (
      <EmptyState icon={emptyIcon} title={emptyTitle} description={emptyDescription} />
    );
  } else {
    content = (
      <div className={styles.list}>
        {meetings.map((m) => (
          <MeetingCard key={m.meeting_code} meeting={m} />
        ))}
      </div>
    );
  }

  return (
    <section className={styles.section}>
      <h2 className={styles.heading}>{title}</h2>
      {content}
    </section>
  );
}