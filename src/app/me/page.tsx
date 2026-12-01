import { MyPage } from "@/features/members";
export const metadata = { title: "내 활동·설정" };
export default async function Page({ searchParams }: { searchParams: Promise<{ tab?: string }> }) {
  return <MyPage initialTab={(await searchParams).tab} />;
}
