"use client";
import { useState, useCallback, useEffect } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { useCommunity } from "@/components/community-provider";
import { Feedback, TextDialog, Avatar } from "@/components/prototype-ui";
import { EmptyState, Origin, Status, PostRow } from "@/components/content";
import { Icon } from "@/components/icon";
import { boardName } from "@/lib/boards";
import { shortDate, orderComments } from "@/lib/content";
export function PostDetail({ id }: { id: string }) {
  const { state, actor, run, ready } = useCommunity(),
    router = useRouter();
  const [body, setBody] = useState(""),
    [reply, setReply] = useState<string | undefined>(),
    [error, setError] = useState(""),
    [success, setSuccess] = useState(""),
    [dialog, setDialog] = useState<"report" | "correction" | "delete" | null>(null);
  const close = useCallback(() => setDialog(null), []);
  const [commentSort, setCommentSort] = useState("oldest");
  const [reportComment, setReportComment] = useState<string | undefined>();
  useEffect(() => {
    setBody("");
    setReply(undefined);
    setDialog(null);
    setReportComment(undefined);
    setError("");
    setSuccess("");
  }, [actor?.id, id]);
  const post = state.posts.find((p) => p.id === id && !p.hidden);
  if (!ready && !post) return <EmptyState title="글을 불러오는 중이에요" />;
  if (!post)
    return (
      <EmptyState
        title="글을 찾을 수 없어요"
        description="삭제되거나 잠시 가려진 글일 수 있어요."
        href="/"
        action="홈으로 이동"
      />
    );
  const author = state.accounts.find((a) => a.id === post.authorId),
    mine = actor && post.authorId === actor.id,
    liked = actor && state.recommendations[id]?.includes(actor.id);
  const participation = () => router.push(`/login?next=${encodeURIComponent(`/posts/${id}`)}`);
  const related = state.posts
    .filter(
      (p) =>
        p.id !== id &&
        !p.notice &&
        !p.hidden &&
        (post.relatedIds?.includes(p.id) || p.board === post.board),
    )
    .sort(
      (a, b) =>
        Number(post.relatedIds?.includes(b.id) ?? false) -
        Number(post.relatedIds?.includes(a.id) ?? false),
    )
    .slice(0, 4);
  const attachedRooms = state.conversations.filter(
    (c) =>
      c.kind === "room" &&
      c.postId === id &&
      (c.visibility === "public" || c.members.includes(actor?.id ?? "")),
  );
  return (
    <>
      <div className="breadcrumb">
        <Link href="/">홈</Link>
        <Icon name="next" size={13} />
        <Link href={`/${post.board}`}>{boardName(post.board)}</Link>
        <Icon name="next" size={13} />
        <span>{post.category}</span>
      </div>
      <div className="article-layout">
        <div>
          <article className="panel article-paper">
            <div className="post-labels">
              <span className="category">{post.category}</span>
              <Status post={post} />
              <Origin post={post} />
            </div>
            <h1>{post.title}</h1>
            <div className="article-info">
              {author ? (
                <Link className="author-link" href={`/members/${author.id}`}>
                  <Avatar name={author.name} />
                  {author.name}
                  <span className="muted">{post.authorRole}</span>
                </Link>
              ) : (
                <span>
                  {post.author} · {post.authorRole}
                </span>
              )}
              <time dateTime={post.date}>{shortDate(post.date)}</time>
            </div>
            {post.conditions?.length ? (
              <dl className="condition-table">
                {post.conditions.map((c, i) => (
                  <div key={i}>
                    <dt>{c.label}</dt>
                    <dd>{c.value}</dd>
                  </div>
                ))}
              </dl>
            ) : null}
            {post.origin === "collected" && (
              <div className="notice-box">
                <Icon name="info" />
                <span>
                  자동 수집 글의 화면 예시입니다. 실제 원문과 수집 시스템은 아직 연결되지 않았어요.
                  이 예시로 실제 신청할 수는 없습니다.
                </span>
              </div>
            )}
            <div className="article-body">
              {post.body.map((p, i) => (
                <p key={i}>{p}</p>
              ))}
            </div>
            {post.sourceUrl && (
              <div className="notice-box">
                <Icon name="arrow" />
                <a
                  className="text-link"
                  href={post.sourceUrl}
                  target="_blank"
                  rel="noopener noreferrer"
                >
                  원문·신청 공고 확인 ↗
                </a>
              </div>
            )}
            {!post.notice && (
              <div className="article-actions">
                <button
                  className={`button ${liked ? "" : "secondary"}`}
                  disabled={Boolean(mine)}
                  onClick={() => {
                    if (!actor) {
                      participation();
                      return;
                    }
                    const result = run({ type: "post.recommend", postId: id });
                    setError(result.error ?? "");
                  }}
                  aria-pressed={Boolean(liked)}
                  title={mine ? "자신의 글에는 추천할 수 없어요" : undefined}
                >
                  <Icon name="up" />
                  {liked ? "추천 취소" : "추천"} {post.recommendations}
                </button>
                {mine && <span className="muted">내 글에는 추천할 수 없어요.</span>}
                <div className="action-group">
                  <button
                    className="text-link"
                    onClick={() => (actor ? setDialog("correction") : participation())}
                  >
                    수정 요청
                  </button>
                  <button
                    className="text-link"
                    onClick={() => {
                      setReportComment(undefined);
                      actor ? setDialog("report") : participation();
                    }}
                  >
                    신고
                  </button>
                  {mine && (
                    <>
                      <Link className="text-link" href={`/posts/${id}/edit`}>
                        수정
                      </Link>
                      <button className="text-link" onClick={() => setDialog("delete")}>
                        삭제
                      </button>
                    </>
                  )}
                </div>
              </div>
            )}
            <Feedback error={error} success={success} />
          </article>
          {!post.notice && (
            <section id="comments" className="panel comments-panel">
              <h2>
                댓글 <span className="muted">{post.comments.filter((c) => !c.deleted).length}</span>
              </h2>
              <label className="sort-label">
                댓글 정렬
                <select value={commentSort} onChange={(e) => setCommentSort(e.target.value)}>
                  <option value="oldest">작성순</option>
                  <option value="recommended">추천순</option>
                </select>
              </label>
              {post.comments.length ? (
                orderComments(post.comments, commentSort).map((c) => (
                  <article key={c.id} className={`comment ${c.parentId ? "reply" : ""}`}>
                    <div className="comment-header">
                      {c.authorId ? (
                        <Link className="author-link" href={`/members/${c.authorId}`}>
                          {state.accounts.find((a) => a.id === c.authorId)?.name ?? c.author}
                        </Link>
                      ) : (
                        <strong>{c.author}</strong>
                      )}
                      <span>{c.role}</span>
                      <time dateTime={c.date}>{shortDate(c.date)}</time>
                    </div>
                    <p>{c.body}</p>
                    {!c.deleted && (
                      <div className="inline-tools">
                        <button
                          onClick={() => {
                            if (!actor) return participation();
                            setReply(c.id);
                            document.getElementById("comment-body")?.focus();
                          }}
                        >
                          답글
                        </button>
                        <button
                          disabled={c.authorId === actor?.id}
                          onClick={() => {
                            if (!actor) return participation();
                            const r = run({
                              type: "comment.recommend",
                              postId: id,
                              commentId: c.id,
                            });
                            setError(r.error ?? "");
                          }}
                        >
                          {actor && state.recommendations[`comment:${c.id}`]?.includes(actor.id)
                            ? "추천 취소"
                            : "추천"}{" "}
                          {c.recommendations ?? 0}
                        </button>
                        <button
                          onClick={() => {
                            if (!actor) return participation();
                            setReportComment(c.id);
                            setDialog("report");
                          }}
                        >
                          신고
                        </button>
                        {c.authorId === actor?.id && (
                          <button
                            onClick={() =>
                              run({ type: "comment.delete", postId: id, commentId: c.id })
                            }
                          >
                            삭제
                          </button>
                        )}
                      </div>
                    )}
                  </article>
                ))
              ) : (
                <p className="muted">첫 이야기를 남겨주세요.</p>
              )}
              {actor ? (
                <form
                  className="comment-form"
                  onSubmit={(e) => {
                    e.preventDefault();
                    const r = run({ type: "comment.add", postId: id, body, parentId: reply });
                    setError(r.error ?? "");
                    if (r.ok) {
                      setBody("");
                      setReply(undefined);
                      setSuccess("댓글을 남겼어요.");
                    }
                  }}
                >
                  {reply && (
                    <div className="action-group">
                      <span className="muted">선택한 댓글에 답글 남기기</span>
                      <button
                        type="button"
                        className="text-link"
                        onClick={() => setReply(undefined)}
                      >
                        취소
                      </button>
                    </div>
                  )}
                  <label htmlFor="comment-body" className="muted">
                    모두에게 공개되는 댓글
                  </label>
                  <textarea
                    id="comment-body"
                    value={body}
                    onChange={(e) => setBody(e.target.value)}
                    placeholder="경험이나 궁금한 점을 편하게 나눠주세요."
                    required
                    maxLength={10000}
                  />
                  <button className="button" type="submit">
                    댓글 등록
                  </button>
                </form>
              ) : (
                <div className="login-prompt">
                  <span>댓글을 읽는 건 누구나, 함께 쓰는 건 우리 학과 회원과.</span>
                  <Link className="button secondary" href={`/login?next=/posts/${id}`}>
                    임시계정 선택
                  </Link>
                </div>
              )}
            </section>
          )}
          <div style={{ marginTop: 22 }}>
            <Link className="text-link" href={`/${post.board}`}>
              <Icon name="back" size={15} />
              {boardName(post.board)} 목록으로
            </Link>
          </div>
        </div>
        <aside className="article-sidebar">
          {author && (
            <div className="side-card">
              <h2>이야기를 나눈 학우</h2>
              <Link className="author-link" href={`/members/${author.id}`}>
                <Avatar name={author.name} />
                {author.name}
              </Link>
              <p>{author.bio}</p>
              <Link className="button secondary" href={`/members/${author.id}?post=${id}`}>
                {mine ? "내 소개 보기" : "소개 보기·쪽지 보내기"}
              </Link>
            </div>
          )}
          <div className="side-card">
            <h2>같은 게시판의 다른 글</h2>
            {related.map((p) => (
              <Link className="related-link" key={p.id} href={`/posts/${p.id}`}>
                {p.title}
              </Link>
            ))}
          </div>
          {attachedRooms.length > 0 && (
            <div className="side-card">
              <h2>함께 이야기하는 방</h2>
              {attachedRooms.map((c) => (
                <Link className="related-link" key={c.id} href={`/rooms/${c.id}`}>
                  {c.title} →
                </Link>
              ))}
            </div>
          )}
          {actor && !post.notice && (
            <div className="side-card">
              <h2>함께 준비하고 싶다면</h2>
              <p>이 글을 주제로 스터디나 모임을 만들어보세요.</p>
              <Link className="button secondary" href={`/rooms/new?post=${id}&topic=${post.board}`}>
                채팅방 만들기
              </Link>
            </div>
          )}
        </aside>
      </div>
      {dialog && (
        <TextDialog
          title={
            dialog === "delete"
              ? "글 삭제하기"
              : dialog === "report"
                ? reportComment
                  ? "댓글 신고"
                  : "게시글 신고"
                : "정보 수정 요청"
          }
          description={
            dialog === "delete"
              ? "삭제하면 목록에서 글이 가려집니다. 확인을 위해 ‘삭제’를 입력해주세요."
              : dialog === "correction"
                ? "바뀐 조건이나 잘못된 내용을 알려주세요. 신고와 별도로 확인합니다."
                : "문제가 되는 내용을 구체적으로 알려주세요. 신고 수만으로 글을 영구 삭제하지 않습니다."
          }
          submit={dialog === "delete" ? "삭제" : "요청 보내기"}
          onClose={close}
          onSubmit={(text) => {
            if (dialog === "delete") {
              if (text !== "삭제") return "‘삭제’를 입력해주세요.";
              const r = run({ type: "post.delete", postId: id });
              if (r.ok) router.push(`/${post.board}`);
              return r.error;
            }
            const r = run({
              type: "case.create",
              kind: dialog,
              postId: id,
              commentId: dialog === "report" ? reportComment : undefined,
              body: text,
            });
            if (r.ok) setSuccess("요청을 접수했어요. 내 활동에서 결과를 확인할 수 있어요.");
            return r.error;
          }}
        />
      )}
    </>
  );
}
