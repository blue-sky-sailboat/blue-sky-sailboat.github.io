import { BoardPage } from "@/components/board-page";
import { parseQuery } from "@/lib/content";
export const metadata = { title: "대학원" };
export default async function Page({
  searchParams,
}: {
  searchParams: Promise<Record<string, string | string[] | undefined>>;
}) {
  return <BoardPage id="graduate" query={parseQuery(await searchParams)} />;
}
