"use client";

import { useCallback, useEffect, useMemo, useRef, useState, useSyncExternalStore } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import {
  Hash,
  LogOut,
  MicOff,
  PhoneOff,
  SearchX,
  User,
  UserMinus,
  Users,
  Video,
  VideoOff,
} from "lucide-react";
import Button from "@/components/ui/Button";
import EmptyState from "@/components/ui/EmptyState";
import Modal from "@/components/ui/Modal";
import Spinner from "@/components/ui/Spinner";
import { useToast } from "@/components/ui/Toast";
import { api } from "@/lib/api";
import { formatMeetingCode } from "@/lib/format";
import {
  clearSession,
  parseSession,
  readRawSession,
  SESSION_EVENT,
} from "@/lib/session";
import type { Meeting, Participant } from "@/types/meeting";
import InviteLinkBox from "./InviteLinkBox";
import StatusBadge from "./StatusBadge";
import styles from "./MeetingRoom.module.css";

const REFRESH_MS = 5000;

function subscribeSession(callback: () => void) {
  window.addEventListener(SESSION_EVENT, callback);
  window.addEventListener("storage", callback);
  return () => {
    window.removeEventListener(SESSION_EVENT, callback);
    window.removeEventListener("storage", callback);
  };
}

export default function MeetingRoom({ code }: { code: string }) {
  const router = useRouter();
  const toast = useToast();

  // undefined = still hydrating on server, null = no session found
  const rawSession = useSyncExternalStore(
    subscribeSession,
    () => readRawSession(code),
    () => undefined
  );
  const session = useMemo(
    () => (rawSession === undefined ? undefined : parseSession(rawSession)),
    [rawSession]
  );

  const [meeting, setMeeting] = useState<Meeting | null>(null);
  const [participants, setParticipants] = useState<Participant[]>([]);
  const [error, setError] = useState<string | null>(null);
  const [leaving, setLeaving] = useState(false);
  const [endOpen, setEndOpen] = useState(false);
  const [ending, setEnding] = useState(false);
  const [muting, setMuting] = useState(false);
  const [removeTarget, setRemoveTarget] = useState<Participant | null>(null);
  const [removing, setRemoving] = useState(false);
  const exitedRef = useRef(false);

  // 1. Redirect if no session exists for this meeting in this tab
  useEffect(() => {
    if (session === null && !exitedRef.current) router.replace(`/join/${code}`);
  }, [session, code, router]);

  // 2. Load meeting + participants, and keep refreshing
  const refresh = useCallback(async () => {
    try {
      const [m, p] = await Promise.all([api.getMeeting(code), api.getParticipants(code)]);
      setMeeting(m);
      setParticipants(p);
      setError(null);
    } catch (err) {
      setError(err instanceof Error ? err.message : "Something went wrong.");
    }
  }, [code]);

  useEffect(() => {
    if (!session) return;
    let active = true;
    const sync = () => {
      Promise.all([api.getMeeting(code), api.getParticipants(code)])
        .then(([m, p]) => {
          if (!active) return;
          setMeeting(m);
          setParticipants(p);
          setError(null);
        })
        .catch((err) => {
          if (!active) return;
          setError(err instanceof Error ? err.message : "Something went wrong.");
        });
    };
    sync();
    const timer = setInterval(sync, REFRESH_MS);
    return () => {
      active = false;
      clearInterval(timer);
    };
  }, [session, code]);

  // 3. If the host removed me, I am no longer in the participant list
  useEffect(() => {
    if (!session || !meeting || exitedRef.current) return;
    if (meeting.status === "ended" || meeting.status === "cancelled") return;
    const stillInside = participants.some((p) => p.id === session.participantId);
    if (!stillInside) {
      exitedRef.current = true;
      clearSession(code);
      toast.error("You were removed from the meeting by the host.");
      router.push("/");
    }
  }, [participants, meeting, session, code, router, toast]);

  async function handleLeave() {
    if (!session) return;
    setLeaving(true);
    try {
      await api.leaveMeeting(code, session.participantId);
      exitedRef.current = true;
      clearSession(code);
      toast.info("You left the meeting");
      router.push("/");
    } catch (err) {
      toast.error(err instanceof Error ? err.message : "Could not leave the meeting.");
      setLeaving(false);
    }
  }

  async function handleEnd() {
    if (!session) return;
    setEnding(true);
    try {
      await api.endMeeting(code, session.participantId);
      exitedRef.current = true;
      clearSession(code);
      toast.success("Meeting ended for everyone");
      router.push("/");
    } catch (err) {
      toast.error(err instanceof Error ? err.message : "Could not end the meeting.");
      setEnding(false);
      setEndOpen(false);
    }
  }

  async function handleMuteAll() {
    if (!session) return;
    setMuting(true);
    try {
      setParticipants(await api.muteAll(code, session.participantId));
      toast.success("All participants muted");
    } catch (err) {
      toast.error(err instanceof Error ? err.message : "Could not mute participants.");
    } finally {
      setMuting(false);
    }
  }

  async function handleRemove() {
    if (!session || !removeTarget) return;
    setRemoving(true);
    try {
      await api.removeParticipant(code, removeTarget.id, session.participantId);
      toast.success(`${removeTarget.display_name} was removed`);
      setRemoveTarget(null);
      await refresh();
    } catch (err) {
      toast.error(err instanceof Error ? err.message : "Could not remove the participant.");
    } finally {
      setRemoving(false);
    }
  }

  // ----- loading / error screens -----
  if (session === undefined || session === null || (!meeting && !error)) {
    return (
      <div className={styles.center}>
        <Spinner size={36} />
      </div>
    );
  }

  if (!meeting) {
    return (
      <div className={styles.center}>
        <EmptyState
          icon={<SearchX size={26} />}
          title="Cannot open this meeting"
          description={error ?? "Meeting not found."}
          action={
            <Link href="/">
              <Button variant="secondary">Back to home</Button>
            </Link>
          }
        />
      </div>
    );
  }

  const me = participants.find((p) => p.id === session.participantId);
  const isHost = me?.role === "host";
  const ended = meeting.status === "ended" || meeting.status === "cancelled";
  const hasGuests = participants.some((p) => p.role !== "host");

  return (
    <div className={styles.page}>
      <header className={styles.topbar}>
        <Link href="/" className={styles.logo}>
          <span className={styles.logoIcon}>
            <Video size={16} />
          </span>
          MeetNow
        </Link>
        <div className={styles.topTitle}>
          <span className={styles.meetingTitle}>{meeting.title}</span>
          <StatusBadge status={meeting.status} />
        </div>
        <div className={styles.topActions}>
          {!ended && isHost && (
            <Button variant="secondary" onClick={() => setEndOpen(true)}>
              End for all
            </Button>
          )}
          {!ended && (
            <Button
              variant="danger"
              icon={<LogOut size={16} />}
              loading={leaving}
              onClick={handleLeave}
            >
              Leave
            </Button>
          )}
        </div>
      </header>

      {error && <div className={styles.warning}>Connection problem: {error} Retrying...</div>}
      {ended && (
        <div className={styles.ended}>
          This meeting has {meeting.status}.{" "}
          <Link
            href="/"
            onClick={() => {
              exitedRef.current = true;
              clearSession(code);
            }}
          >
            Back to home
          </Link>
        </div>
      )}

      <main className={styles.main}>
        <section className={styles.left}>
          <div className={styles.stage}>
            <VideoOff size={40} />
            <h2>Live audio and video are not part of this version</h2>
            <p>
              This room manages the meeting, its participants and invitations. Real-time video
              needs WebRTC infrastructure, which is documented as a future improvement.
            </p>
          </div>

          <div className={styles.details}>
            <div className={styles.detail}>
              <span className={styles.detailLabel}>
                <Hash size={14} /> Meeting ID
              </span>
              <strong>{formatMeetingCode(meeting.meeting_code)}</strong>
            </div>
            <div className={styles.detail}>
              <span className={styles.detailLabel}>
                <User size={14} /> You are
              </span>
              <strong>
                {session.displayName}
                {isHost && " (Host)"}
              </strong>
            </div>
            <div className={styles.detail}>
              <span className={styles.detailLabel}>Host</span>
              <strong>{meeting.host_name}</strong>
            </div>
          </div>

          {!ended && (
            <div className={styles.invite}>
              <h3>Invite others</h3>
              <InviteLinkBox code={meeting.meeting_code} />
            </div>
          )}
        </section>

        <aside className={styles.panel}>
          <div className={styles.panelHeader}>
            <h3 className={styles.panelTitle}>
              <Users size={18} /> Participants ({participants.length})
            </h3>
            {isHost && !ended && (
              <Button
                variant="secondary"
                icon={<MicOff size={14} />}
                loading={muting}
                disabled={!hasGuests}
                onClick={handleMuteAll}
              >
                Mute all
              </Button>
            )}
          </div>

          {participants.length === 0 ? (
            <p className={styles.muted}>
              {ended ? "Everyone has left." : "No one is in the meeting right now."}
            </p>
          ) : (
            <ul className={styles.list}>
              {participants.map((p) => (
                <li key={p.id} className={styles.person}>
                  <span className={styles.avatar}>{p.display_name[0]?.toUpperCase()}</span>
                  <span className={styles.personName}>
                    {p.display_name}
                    {p.id === session.participantId && " (You)"}
                  </span>
                  {p.is_muted && (
                    <span className={styles.mutedIcon} title="Muted by host">
                      <MicOff size={16} />
                    </span>
                  )}
                  {p.role === "host" && <span className={styles.hostTag}>Host</span>}
                  {isHost && !ended && p.role !== "host" && (
                    <button
                      className={styles.removeButton}
                      onClick={() => setRemoveTarget(p)}
                      aria-label={`Remove ${p.display_name}`}
                      title="Remove from meeting"
                    >
                      <UserMinus size={16} />
                    </button>
                  )}
                </li>
              ))}
            </ul>
          )}
        </aside>
      </main>

      <Modal open={endOpen} title="End meeting for everyone?" onClose={() => setEndOpen(false)}>
        <p className={styles.muted}>
          Everyone will be removed and nobody will be able to join again.
        </p>
        <div className={styles.modalActions}>
          <Button variant="secondary" onClick={() => setEndOpen(false)}>
            Cancel
          </Button>
          <Button variant="danger" icon={<PhoneOff size={16} />} loading={ending} onClick={handleEnd}>
            End meeting
          </Button>
        </div>
      </Modal>

      <Modal
        open={removeTarget !== null}
        title="Remove participant?"
        onClose={() => setRemoveTarget(null)}
      >
        <p className={styles.muted}>
          {removeTarget?.display_name} will be removed from this meeting.
        </p>
        <div className={styles.modalActions}>
          <Button variant="secondary" onClick={() => setRemoveTarget(null)}>
            Cancel
          </Button>
          <Button variant="danger" loading={removing} onClick={handleRemove}>
            Remove
          </Button>
        </div>
      </Modal>
    </div>
  );
}