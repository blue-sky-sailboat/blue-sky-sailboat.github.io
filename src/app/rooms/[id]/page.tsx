import { Messages } from "@/features/messages";
export default async function Page({ params }: { params: Promise<{ id: string }> }) {
  return <Messages key={(await params).id} kind="room" id={(await params).id} />;
}
