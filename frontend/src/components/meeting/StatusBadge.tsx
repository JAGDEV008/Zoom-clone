import type { MeetingStatus } from "@/types/meeting";
import styles from "./StatusBadge.module.css";

const LABEL: Record<MeetingStatus, string> = {
  scheduled: "Scheduled",
  live: "Live now",
  ended: "Ended",
  cancelled: "Cancelled",
};

export default function StatusBadge({ status }: { status: MeetingStatus }) {
  return <span className={`${styles.badge} ${styles[status]}`}>{LABEL[status]}</span>;
}