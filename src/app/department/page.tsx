import { BoardPage } from "@/components/board-page";
import { parseQuery } from "@/lib/content";
export const metadata = { title: "학과" };
export default async function Page({
  searchParams,
}: {
  searchParams: Promise<Record<string, string | string[] | undefined>>;
}) {
  return <BoardPage id="department" query={parseQuery(await searchParams)} />;
}
