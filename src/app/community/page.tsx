import Link from "next/link";
export const metadata = { title: "커뮤니티 안내" };
export default function Page() {
  return (
    <article className="narrow panel article-paper">
      <p className="eyebrow">우리 학과가 함께 만드는 공간</p>
      <h1>산경모아 이용 안내</h1>
      <div className="article-body">
        <p>
          학과 생활, 장학금, 대외활동, 대학원 이야기를 모아 나누는 학생 커뮤니티입니다. 취업과 진로
          이야기는 학과 게시판에서 나눌 수 있어요.
        </p>
        <p>
          글과 댓글은 누구나 읽을 수 있고, 쓰기와 대화는 우리 학과 재학생과 졸업생이 참여하는
          방향으로 준비하고 있습니다.
        </p>
        <p>
          현재는 임시계정으로 기능과 화면을 검토하는 체험판입니다. 글·공고·추천 수는 예시이며, 직접
          작성한 자료는 이 브라우저에만 저장됩니다. 실제 회원 인증·보안·여러 기기 간 공유와 자동
          수집은 추후 연결합니다.
        </p>
        <p>
          상대방의 경험을 존중해주세요. 바뀐 정보는 수정 요청으로, 부적절한 내용은 신고로
          알려주세요. 추천 수는 유용하다는 반응이며 정보의 사실 확인을 대신하지 않습니다.
        </p>
      </div>
      <div className="action-group">
        <Link href="/login" className="button">
          임시계정 선택
        </Link>
        <Link href="/" className="button secondary">
          홈으로
        </Link>
      </div>
    </article>
  );
}
