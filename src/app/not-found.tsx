import { EmptyState } from "@/components/content";
export default function NotFound() {
  return (
    <EmptyState
      title="페이지를 찾을 수 없어요"
      description="주소를 다시 확인하거나 홈으로 이동해주세요."
      href="/"
      action="홈으로"
    />
  );
}
