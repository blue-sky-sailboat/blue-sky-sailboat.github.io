import { singleParam } from "@/lib/content";
import { MemberProfile } from "@/features/members";
export default async function Page({
  params,
  searchParams,
}: {
  params: Promise<{ id: string }>;
  searchParams: Promise<Record<string, string | string[] | undefined>>;
}) {
  return <MemberProfile id={(await params).id} postId={singleParam((await searchParams).post)} />;
}
