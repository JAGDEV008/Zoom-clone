import type { ReactNode } from "react";
import { CalendarPlus, Plus, Video } from "lucide-react";
import styles from "./ActionTiles.module.css";

interface ActionTilesProps {
  onNewMeeting: () => void;
  onJoin: () => void;
  onSchedule: () => void;
  creating: boolean;
}

interface TileProps {
  icon: ReactNode;
  label: string;
  hint: string;
  color: "orange" | "blue";
  onClick: () => void;
  disabled?: boolean;
}

function Tile({ icon, label, hint, color, onClick, disabled }: TileProps) {
  return (
    <button className={styles.tile} onClick={onClick} disabled={disabled}>
      <span className={`${styles.icon} ${styles[color]}`}>{icon}</span>
      <span className={styles.label}>{label}</span>
      <span className={styles.hint}>{hint}</span>
    </button>
  );
}

export default function ActionTiles({
  onNewMeeting,
  onJoin,
  onSchedule,
  creating,
}: ActionTilesProps) {
  return (
    <div className={styles.grid}>
      <Tile
        icon={<Video size={28} />}
        label={creating ? "Starting..." : "New Meeting"}
        hint="Start an instant meeting"
        color="orange"
        onClick={onNewMeeting}
        disabled={creating}
      />
      <Tile
        icon={<Plus size={28} />}
        label="Join"
        hint="With a Meeting ID or link"
        color="blue"
        onClick={onJoin}
      />
      <Tile
        icon={<CalendarPlus size={28} />}
        label="Schedule"
        hint="Plan a meeting for later"
        color="blue"
        onClick={onSchedule}
      />
    </div>
  );
}