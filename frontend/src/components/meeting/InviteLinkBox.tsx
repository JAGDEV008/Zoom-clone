"use client";

import { useEffect, useState } from "react";
import { Copy } from "lucide-react";
import Button from "@/components/ui/Button";
import { useToast } from "@/components/ui/Toast";
import { copyToClipboard } from "@/lib/clipboard";
import { buildInviteLink } from "@/lib/format";
import styles from "./InviteLinkBox.module.css";

export default function InviteLinkBox({ code }: { code: string }) {
  const toast = useToast();
  const [link, setLink] = useState("");

  // window.location is only available in the browser, so we build the link after mount
  useEffect(() => {
    setLink(buildInviteLink(code));
  }, [code]);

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