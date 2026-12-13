"use client";

import { useSyncExternalStore } from "react";
import { Copy } from "lucide-react";
import Button from "@/components/ui/Button";
import { useToast } from "@/components/ui/Toast";
import { copyToClipboard } from "@/lib/clipboard";
import { buildInviteLink } from "@/lib/format";
import styles from "./InviteLinkBox.module.css";

const subscribeNoop = () => () => {};

export default function InviteLinkBox({ code }: { code: string }) {
  const toast = useToast();
  const origin = useSyncExternalStore(
    subscribeNoop,
    () => window.location.origin,
    () => ""
  );
  const link = origin ? `${origin}/join/${code}` : "";

  async function handleCopy() {
    const ok = await copyToClipboard(link || buildInviteLink(code));
    if (ok) toast.success("Invitation link copied to clipboard");
    else toast.error("Could not copy the link. Please copy it manually.");
  }

  return (
    <div className={styles.box}>
      <input
        className={styles.link}
        value={link}
        readOnly
        aria-label="Invitation link"
        onFocus={(e) => e.currentTarget.select()}
      />
      <Button variant="secondary" icon={<Copy size={16} />} onClick={handleCopy}>
        Copy
      </Button>
    </div>
  );
}
