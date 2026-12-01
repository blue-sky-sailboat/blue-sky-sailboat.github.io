import { BoardPage } from "@/components/board-page";
import { parseQuery } from "@/lib/content";
export const metadata = { title: "장학금" };
export default async function Page({
  searchParams,
}: {
  searchParams: Promise<Record<string, string | string[] | undefined>>;
}) {
  return <BoardPage id="scholarships" query={parseQuery(await searchParams)} />;
}
