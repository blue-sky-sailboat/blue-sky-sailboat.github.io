import { RoomEditor } from "@/features/messages";
export default async function Page({ params }: { params: Promise<{ id: string }> }) {
  return <RoomEditor id={(await params).id} />;
}
