import { AccountPage } from "@/components/prototype-ui";
import { safeNext } from "@/lib/content";
export const metadata = { title: "임시계정 선택" };
export default async function Page({ searchParams }: { searchParams: Promise<{ next?: string }> }) {
  const q = await searchParams;
  return <AccountPage next={safeNext(typeof q.next === "string" ? q.next : undefined)} />;
}
