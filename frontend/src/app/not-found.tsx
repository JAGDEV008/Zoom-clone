import Link from "next/link";
import { SearchX } from "lucide-react";
import AppShell from "@/components/layout/AppShell";
import Button from "@/components/ui/Button";
import EmptyState from "@/components/ui/EmptyState";

export default function NotFound() {
  return (
    <AppShell>
      <EmptyState
        icon={<SearchX size={26} />}
        title="Page not found"
        description="The page you are looking for does not exist or was moved."
        action={
          <Link href="/">
            <Button>Back to home</Button>
          </Link>
        }
      />
    </AppShell>
  );
}