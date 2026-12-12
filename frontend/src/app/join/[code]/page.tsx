import { Suspense } from "react";
import AppShell from "@/components/layout/AppShell";
import JoinByLink from "@/components/meeting/JoinByLink";

async function JoinContent({ params }: { params: Promise<{ code: string }> }) {
  const { code } = await params;
  return <JoinByLink code={code} />;
}

export default function JoinPage({ params }: { params: Promise<{ code: string }> }) {
  return (
    <AppShell>
      <Suspense fallback={null}>
        <JoinContent params={params} />
      </Suspense>
    </AppShell>
  );
}