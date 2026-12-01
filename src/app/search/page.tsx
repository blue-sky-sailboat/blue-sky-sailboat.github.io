import { SearchPage } from "@/features/search";
import { parseQuery } from "@/lib/content";
export const metadata = { title: "전체 글 검색" };
export default async function Page({
  searchParams,
}: {
  searchParams: Promise<Record<string, string | string[] | undefined>>;
}) {
  return <SearchPage query={parseQuery(await searchParams)} />;
}
