"use client";

import { useState } from "react";
import { useRouter } from "next/navigation";
import Button from "@/components/ui/Button";
import { useToast } from "@/components/ui/Toast";
import { api } from "@/lib/api";
import { saveSession } from "@/lib/session";

export default function StartMeetingButton({ code, label }: { code: string; label: string }) {
  const router = useRouter();
  const toast = useToast();
  const [loading, setLoading] = useState(false);

  async function handleClick() {
    setLoading(true);
    try {
      const { meeting, participant } = await api.startMeeting(code);
      saveSession(meeting.meeting_code, {
        participantId: participant.id,
        displayName: participant.display_name,
      });
      router.push(`/room/${meeting.meeting_code}`);
    } catch (err) {
      toast.error(err instanceof Error ? err.message : "Could not start the meeting.");
      setLoading(false);
    }
  }

  return (
    <Button loading={loading} onClick={handleClick}>
      {label}
    </Button>
  );
}