import { Suspense } from "react";
import MeetingRoom from "@/components/meeting/MeetingRoom";

async function RoomContent({ params }: { params: Promise<{ code: string }> }) {
  const { code } = await params;
  return <MeetingRoom code={code} />;
}

export default function RoomPage({ params }: { params: Promise<{ code: string }> }) {
  return (
    <Suspense fallback={null}>
      <RoomContent params={params} />
    </Suspense>
  );
}