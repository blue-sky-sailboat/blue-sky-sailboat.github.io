"use client";
export default function ErrorPage({ reset }: { error: Error; reset: () => void }) {
  return (
    <div className="panel empty-state">
      <h2>화면을 불러오지 못했어요</h2>
      <p>잠시 후 다시 시도해주세요. 저장한 체험 자료는 브라우저에 남아 있습니다.</p>
      <button className="button" onClick={reset}>
        다시 시도
      </button>
    </div>
  );
}
