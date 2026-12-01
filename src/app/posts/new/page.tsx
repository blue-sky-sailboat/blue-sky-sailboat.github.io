import { PostEditor } from "@/features/posts/post-editor";
import { parseQuery } from "@/lib/content";
export default async function Page({
  searchParams,
}: {
  searchParams: Promise<Record<string, string | string[] | undefined>>;
}) {
  const q = parseQuery(await searchParams);
  return <PostEditor board={q.board} />;
}
