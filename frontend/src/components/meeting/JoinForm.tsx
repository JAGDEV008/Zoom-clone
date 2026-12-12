"use client";

import { useState, type FormEvent } from "react";
import { useRouter } from "next/navigation";
import Button from "@/components/ui/Button";
import FormField from "@/components/ui/FormField";
import { useToast } from "@/components/ui/Toast";
import { api } from "@/lib/api";
import { saveSession } from "@/lib/session";
import { extractMeetingCode } from "@/lib/validators";
import styles from "./Form.module.css";

interface JoinFormProps {
  code?: string; // set when the meeting is already known (invitation link page)
  onCancel?: () => void;
}

export default function JoinForm({ code: fixedCode, onCancel }: JoinFormProps) {
  const router = useRouter();
  const toast = useToast();

  const [meetingInput, setMeetingInput] = useState("");
  const [name, setName] = useState("");
  const [meetingError, setMeetingError] = useState<string>();
  const [nameError, setNameError] = useState<string>();
  const [serverError, setServerError] = useState<string | null>(null);
  const [submitting, setSubmitting] = useState(false);

  async function handleSubmit(e: FormEvent) {
    e.preventDefault();
    setServerError(null);

    const code = fixedCode ?? extractMeetingCode(meetingInput);

    let invalid = false;
    if (!code) {
      setMeetingError(
        meetingInput.trim()
          ? "Enter a valid 10-digit Meeting ID or an invitation link"
          : "Meeting ID or link is required"
      );
      invalid = true;
    } else {
      setMeetingError(undefined);
    }
    if (!name.trim()) {
      setNameError("Display name is required");
      invalid = true;
    } else {
      setNameError(undefined);
    }
    if (invalid || !code) return;

    setSubmitting(true);
    try {
      // The backend checks that the meeting exists and can still be joined
      const { meeting, participant } = await api.joinMeeting(code, name.trim());
      saveSession(meeting.meeting_code, {
        participantId: participant.id,
        displayName: participant.display_name,
      });
      toast.success(`Joined "${meeting.title}"`);
      router.push(`/room/${meeting.meeting_code}`);
    } catch (err) {
      setServerError(err instanceof Error ? err.message : "Could not join the meeting.");
      setSubmitting(false);
    }
  }

  return (
    <form className={styles.form} onSubmit={handleSubmit} noValidate>
      {serverError && <div className={styles.alert}>{serverError}</div>}

      {!fixedCode && (
        <FormField
          label="Meeting ID or invitation link"
          htmlFor="meeting-input"
          error={meetingError}
          hint="Example: 482-915-0376"
        >
          <input
            id="meeting-input"
            className="control"
            value={meetingInput}
            onChange={(e) => setMeetingInput(e.target.value)}
            aria-invalid={!!meetingError}
            autoFocus
          />
        </FormField>
      )}

      <FormField label="Your name" htmlFor="display-name" error={nameError}>
        <input
          id="display-name"
          className="control"
          value={name}
          maxLength={100}
          onChange={(e) => setName(e.target.value)}
          aria-invalid={!!nameError}
          autoFocus={!!fixedCode}
        />
      </FormField>

      <div className={styles.actions}>
        {onCancel && (
          <Button type="button" variant="secondary" onClick={onCancel}>
            Cancel
          </Button>
        )}
        <Button type="submit" loading={submitting}>
          Join meeting
        </Button>
      </div>
    </form>
  );
}