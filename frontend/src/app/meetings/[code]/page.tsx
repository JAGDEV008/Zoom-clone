import { Suspense } from "react";
import AppShell from "@/components/layout/AppShell";
import MeetingDetails from "@/components/meeting/MeetingDetails";

async function DetailsContent({ params }: { params: Promise<{ code: string }> }) {
  const { code } = await params;
  return <MeetingDetails code={code} />;
}

export default function MeetingDetailsPage({
  params,
}: {
  params: Promise<{ code: string }>;
}) {
  return (
    <AppShell>
      <Suspense fallback={null}>
        <DetailsContent params={params} />
      </Suspense>
    </AppShell>
  );
}