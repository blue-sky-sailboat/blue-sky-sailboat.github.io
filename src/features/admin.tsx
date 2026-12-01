"use client";
import { useState, useCallback } from "react";
import Link from "next/link";
import { useCommunity } from "@/components/community-provider";
import { EmptyState } from "@/components/content";
import { Gate, Feedback, TextDialog } from "@/components/prototype-ui";
import { shortDate } from "@/lib/content";
export function Admin() {
  const { state, actor, run } = useCommunity();
  const [noticeId, setNoticeId] = useState("");
  const [tab, setTab] = useState("cases"),
    [error, setError] = useState(""),
    [success, setSuccess] = useState(""),
    [selection, setSelection] = useState<{
      id: string;
      status: "resolved" | "dismissed";
      hide?: boolean;
    } | null>(null);
  const close = useCallback(() => setSelection(null), []);
  if (!actor) return <Gate next="/admin" />;
  if (actor.role !== "operator")
    return (
      <EmptyState
        title="운영자 임시계정으로 확인해주세요"
        href="/login?next=/admin"
        action="계정 선택"
      />
    );
  return (
    <>
      <div className="page-heading">
        <div>
          <p className="eyebrow">필요한 문제만 확인하기</p>
          <h1>운영 확인</h1>
          <p>수정 요청과 신고를 나눠 확인하고 처리 내역을 남깁니다.</p>
        </div>
      </div>
      <nav className="category-tabs" aria-label="운영 종류">
        {[
          ["cases", "요청·신고"],
          ["notices", "공지 작성"],
          ["imports", "수집 흐름"],
        ].map(([id, label]) => (
          <button
            key={id}
            aria-current={tab === id ? "true" : undefined}
            onClick={() => setTab(id)}
          >
            {label}
          </button>
        ))}
      </nav>
      <Feedback error={error} success={success} />
      {tab === "cases" && (
        <div className="panel">
          {state.cases.length ? (
            state.cases.map((c) => (
              <article className="list-item" key={c.id}>
                <span className="category">
                  {c.kind === "report" ? "신고" : "정보 수정 요청"} ·{" "}
                  {c.status === "pending" ? "대기" : "처리됨"}
                </span>
                <p>{c.body}</p>
                {c.memberId && (
                  <Link className="text-link" href={`/members/${c.memberId}`}>
                    신고된 회원 소개
                  </Link>
                )}
                {c.commentId && (
                  <p className="notice-box">
                    신고된 댓글:{" "}
                    {
                      state.posts
                        .find((p) => p.id === c.postId)
                        ?.comments.find((comment) => comment.id === c.commentId)?.body
                    }
                  </p>
                )}
                {c.messageId && (
                  <div className="notice-box">
                    제출된 메시지:{" "}
                    {state.conversations
                      .find((conv) => conv.id === c.conversationId)
                      ?.messages.find((m) => m.id === c.messageId)?.body ?? "확인할 메시지 없음"}
                  </div>
                )}
                {c.resolution && <p>처리 결과: {c.resolution}</p>}
                <div className="action-group">
                  {c.postId && (
                    <Link className="text-link" href={`/posts/${c.postId}`}>
                      관련 글
                    </Link>
                  )}
                  <button
                    className="button secondary small"
                    onClick={() => setSelection({ id: c.id, status: "resolved" })}
                  >
                    처리 결과 남기기
                  </button>
                  <button
                    className="button secondary small"
                    onClick={() => setSelection({ id: c.id, status: "dismissed" })}
                  >
                    조치 없이 완료
                  </button>
                  {c.postId && (
                    <button
                      className="button secondary small"
                      onClick={() =>
                        setSelection({
                          id: c.id,
                          status: "resolved",
                          hide: !state.posts.find((p) => p.id === c.postId)?.hidden,
                        })
                      }
                    >
                      {state.posts.find((p) => p.id === c.postId)?.hidden
                        ? "글 복구"
                        : "글 임시 가림"}
                    </button>
                  )}
                </div>
              </article>
            ))
          ) : (
            <EmptyState
              title="확인할 요청이 없어요"
              description="신고나 수정 요청이 들어오면 여기에 표시됩니다."
            />
          )}
        </div>
      )}
      {tab === "notices" && (
        <div className="narrow panel form-paper">
          <label className="field">
            <span>기존 공지 수정</span>
            <select value={noticeId} onChange={(e) => setNoticeId(e.target.value)}>
              <option value="">새 공지 작성</option>
              {state.posts
                .filter((p) => p.notice && !p.hidden)
                .map((p) => (
                  <option key={p.id} value={p.id}>
                    {p.title}
                  </option>
                ))}
            </select>
          </label>
          <form
            key={noticeId}
            onSubmit={(e) => {
              e.preventDefault();
              const f = new FormData(e.currentTarget),
                r = run({
                  type: "notice.save",
                  postId: noticeId || undefined,
                  title: String(f.get("title")),
                  body: String(f.get("body")),
                });
              setError(r.error ?? "");
              if (r.ok) {
                setSuccess("공지를 저장했어요. 홈에서 확인할 수 있어요.");
                e.currentTarget.reset();
              }
            }}
          >
            <label className="field">
              <span>공지 제목</span>
              <input
                defaultValue={state.posts.find((p) => p.id === noticeId)?.title}
                name="title"
                required
                minLength={2}
                maxLength={100}
              />
            </label>
            <label className="field">
              <span>공지 내용</span>
              <textarea
                defaultValue={state.posts.find((p) => p.id === noticeId)?.body.join("\n\n")}
                name="body"
                required
                maxLength={10000}
              />
            </label>
            <button className="button">{noticeId ? "공지 수정 저장" : "공지 등록"}</button>
          </form>
        </div>
      )}
      {tab === "imports" && (
        <div className="panel form-paper">
          <h2 style={{ fontSize: 20, fontWeight: 650 }}>자동 수집 흐름 미리보기</h2>
          <p className="profile-bio">
            외부 사이트에 접속하지 않고 예시 자료로 수집 결과·중복 방지·갱신 흐름만 확인합니다. 실제
            수집 출처와 주기는 나중에 연결합니다.
          </p>
          <button
            className="button"
            onClick={() => {
              const r = run({ type: "import.simulate" });
              setError(r.error ?? "");
              setSuccess(r.ok ? "예시 수집을 실행했어요." : "");
            }}
          >
            예시 수집 실행
          </button>
          {state.importRuns.map((r) => (
            <div className="list-item" key={r.id}>
              <p>{r.status}</p>
              <time>{shortDate(r.date)}</time>
            </div>
          ))}
        </div>
      )}
      {selection && (
        <TextDialog
          title="처리 결과 기록"
          description="무엇을 확인했고 어떤 조치를 했는지 요청자에게 알려주세요."
          submit="처리 저장"
          onClose={close}
          onSubmit={(resolution) => {
            const r = run({
              type: "case.resolve",
              caseId: selection.id,
              status: selection.status,
              resolution,
              hidePost: selection.hide,
            });
            if (r.ok) setSuccess("처리 결과를 기록했어요.");
            return r.error;
          }}
        />
      )}
    </>
  );
}
