import { PostEditor } from "@/features/posts/post-editor";
export default async function Page({ params }: { params: Promise<{ id: string }> }) {
  return <PostEditor postId={(await params).id} />;
}
