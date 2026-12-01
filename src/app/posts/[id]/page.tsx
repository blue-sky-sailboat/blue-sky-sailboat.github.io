import { PostDetail } from "@/features/posts/post-detail";
export default async function Page({ params }: { params: Promise<{ id: string }> }) {
  return <PostDetail id={(await params).id} />;
}
