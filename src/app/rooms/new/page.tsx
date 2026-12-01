import { singleParam, safeNext } from "@/lib/content";
import { RoomEditor } from "@/features/messages";
export default async function Page({
  searchParams,
}: {
  searchParams: Promise<Record<string, string | string[] | undefined>>;
}) {
  const q = await searchParams;
  return (
    <RoomEditor
      postId={singleParam(q.post)}
      topic={singleParam(q.topic)}
      returnTo={q.returnTo ? safeNext(singleParam(q.returnTo)) : undefined}
    />
  );
}
