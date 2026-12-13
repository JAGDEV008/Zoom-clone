"use client";

import { useCallback, useEffect, useState } from "react";
import { useRouter } from "next/navigation";
import { CalendarDays, History } from "lucide-react";
import JoinForm from "@/components/meeting/JoinForm";
import ScheduleForm from "@/components/meeting/ScheduleForm";
import Modal from "@/components/ui/Modal";
import { useToast } from "@/components/ui/Toast";
import { api } from "@/lib/api";
import { saveSession } from "@/lib/session";
import type { Meeting } from "@/types/meeting";
import ActionTiles from "./ActionTiles";
import MeetingSection from "./MeetingSection";
import styles from "./Dashboard.module.css";

export default function Dashboard() {
  const router = useRouter();
  const toast = useToast();

  const [upcoming, setUpcoming] = useState<Meeting[] | null>(null);
  const [recent, setRecent] = useState<Meeting[] | null>(null);
  const [error, setError] = useState<string | null>(null);
  const [creating, setCreating] = useState(false);
  const [joinOpen, setJoinOpen] = useState(false);
  const [scheduleOpen, setScheduleOpen] = useState(false);

  const loadMeetings = useCallback(async () => {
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

  async function handleNewMeeting() {
    setCreating(true);
    try {
      const { meeting, participant } = await api.createInstantMeeting();
      saveSession(meeting.meeting_code, {
        participantId: participant.id,
        displayName: participant.display_name,
      });
      toast.success("Meeting created");
      router.push(`/room/${meeting.meeting_code}`);
    } catch (err) {
      toast.error(err instanceof Error ? err.message : "Could not create the meeting.");
      setCreating(false);
    }
  }

  function handleScheduled() {
    setScheduleOpen(false);
    loadMeetings(); // refresh so the new meeting appears in Upcoming
  }

  return (
    <div className={styles.page}>
      <h1 className={styles.title}>Home</h1>

      <ActionTiles
        onNewMeeting={handleNewMeeting}
        onJoin={() => setJoinOpen(true)}
        onSchedule={() => setScheduleOpen(true)}
        creating={creating}
      />

      <div className={styles.lists}>
        <MeetingSection
          title="Upcoming meetings"
          meetings={upcoming}
          error={error}
          onRetry={loadMeetings}
          emptyIcon={<CalendarDays size={26} />}
          emptyTitle="No upcoming meetings"
          emptyDescription="Schedule a meeting and it will show up here."
        />
        <MeetingSection
          title="Recent meetings"
          meetings={recent}
          error={error}
          onRetry={loadMeetings}
          emptyIcon={<History size={26} />}
          emptyTitle="No recent meetings"
          emptyDescription="Meetings you start or join will appear here."
        />
      </div>

      <Modal open={joinOpen} title="Join a meeting" onClose={() => setJoinOpen(false)}>
        <JoinForm onCancel={() => setJoinOpen(false)} />
      </Modal>

      <Modal open={scheduleOpen} title="Schedule a meeting" onClose={() => setScheduleOpen(false)}>
        <ScheduleForm onSuccess={handleScheduled} onCancel={() => setScheduleOpen(false)} />
      </Modal>
    </div>
  );
}