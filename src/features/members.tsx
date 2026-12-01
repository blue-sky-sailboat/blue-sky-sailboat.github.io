"use client";
import { useState, useCallback } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { useCommunity } from "@/components/community-provider";
import { Avatar, Feedback, Gate, TextDialog } from "@/components/prototype-ui";
import { EmptyState, PostRow } from "@/components/content";
import { roleName } from "@/lib/community";
import { shortDate } from "@/lib/content";
export function MemberProfile({ id, postId }: { id: string; postId?: string }) {
  const { state, actor, run } = useCommunity(),
    router = useRouter();
  const [dialog, setDialog] = useState(false),
    [report, setReport] = useState(false),
    [error, setError] = useState("");
  const close = useCallback(() => {
    setDialog(false);
    setReport(false);
  }, []);
  const member = state.accounts.find((a) => a.id === id);
  if (!member) return <EmptyState title="회원을 찾을 수 없어요" href="/" action="홈으로" />;
  const posts = state.posts.filter((p) => !p.hidden && p.authorId === id && !p.notice);
  const existing = state.conversations.find(
    (c) => c.kind === "direct" && c.members.includes(id) && c.members.includes(actor?.id ?? ""),
  );
  const mine = actor?.id === id,
    blocked = actor && state.blocks.some((b) => b.from === actor.id && b.to === id);
  return (
    <div className="narrow">
      <section className="panel form-paper">
        <div className="profile-top">
          <Avatar name={member.name} />
          <div>
            <p className="eyebrow">임시 {roleName(member.role)} 계정</p>
            <h1>{member.name}</h1>
          </div>
        </div>
        <p className="profile-bio">{member.bio || "아직 소개를 작성하지 않았어요."}</p>
        <p className="muted">관심 분야 · {member.interests || "아직 등록하지 않았어요"}</p>
        <div className="action-group" style={{ marginTop: 22 }}>
          {mine ? (
            <Link className="button secondary" href="/me?tab=settings">
              내 소개 수정
            </Link>
          ) : (
            <>
              <button
                className="button"
                onClick={() =>
                  actor
                    ? existing
                      ? router.push(`/messages/direct/${existing.id}`)
                      : setDialog(true)
                    : router.push(`/login?next=/members/${id}`)
                }
              >
                {existing ? "기존 대화 열기" : "쪽지 보내기"}
              </button>
              {actor && (
                <button
                  className="button secondary"
                  onClick={() => {
                    const r = run({ type: "block.toggle", targetId: id });
                    setError(r.error ?? "");
                  }}
                >
                  {blocked ? "차단 해제" : "차단"}
                </button>
              )}
              {actor && (
                <button
                  className="button secondary"
                  onClick={() => {
                    setReport(true);
                    setDialog(true);
                  }}
                >
                  회원 신고
                </button>
              )}
            </>
          )}
        </div>
        <Feedback error={error} />
      </section>
      <h2 style={{ fontSize: 18, fontWeight: 650, marginBlock: "25px 14px" }}>
        나눈 이야기 <span className="muted">{posts.length}</span>
      </h2>
      <div className="panel">
        {posts.length ? (
          posts.map((p) => <PostRow key={p.id} post={p} showBoard />)
        ) : (
          <EmptyState title="아직 작성한 글이 없어요" />
        )}
      </div>
      {dialog && (
        <TextDialog
          title={report ? `${member.name}님 신고` : `${member.name}님에게 대화 요청`}
          description={
            report
              ? "문제가 되는 행동과 관련 내용을 구체적으로 적어주세요."
              : "첫 메시지와 함께 요청을 보냅니다. 상대가 수락하면 대화를 이어갈 수 있어요."
          }
          submit={report ? "신고 접수" : "대화 요청 보내기"}
          onClose={close}
          onSubmit={(body) => {
            if (report)
              return run({ type: "case.create", kind: "report", memberId: id, body }).error;
            const r = run({ type: "direct.request", targetId: id, body, postId });
            if (r.ok) router.push(`/messages/direct/${r.id}`);
            return r.error;
          }}
        />
      )}
    </div>
  );
}
export function MyPage({ initialTab = "posts" }: { initialTab?: string }) {
  const { state, actor, run, reset, ready } = useCommunity();
  const [error, setError] = useState(""),
    [success, setSuccess] = useState(""),
    [resetDialog, setResetDialog] = useState(false);
  const close = useCallback(() => setResetDialog(false), []);
  if (!ready) return <EmptyState title="내 활동을 불러오는 중이에요" />;
  if (!actor) return <Gate next="/me" />;
  const tab = [
    "posts",
    "comments",
    "recommendations",
    "notifications",
    "requests",
    "settings",
  ].includes(initialTab)
    ? initialTab
    : "posts";
  const myPosts = state.posts.filter((p) => !p.hidden && p.authorId === actor.id && !p.notice),
    commented = state.posts.filter(
      (p) => !p.hidden && p.comments.some((c) => c.authorId === actor.id && !c.deleted),
    ),
    recommended = state.posts.filter(
      (p) => !p.hidden && state.recommendations[p.id]?.includes(actor.id),
    );
  const notices = state.notifications.filter((n) => n.accountId === actor.id).toReversed();
  const cases = state.cases.filter((c) => c.actorId === actor.id);
  const list = tab === "comments" ? commented : tab === "recommendations" ? recommended : myPosts;
  return (
    <>
      <div className="page-heading">
        <div>
          <p className="eyebrow">임시 {roleName(actor.role)} 계정</p>
          <h1>{actor.name}님의 공간</h1>
          <p>나눈 이야기와 새 소식, 대화 설정을 한곳에서 확인해요.</p>
        </div>
        <Link href={`/members/${actor.id}`} className="button secondary">
          내 공개 소개
        </Link>
      </div>
      <nav className="category-tabs" aria-label="내 활동">
        {[
          ["posts", "내 글"],
          ["comments", "내 댓글"],
          ["recommendations", "추천한 글"],
          ["notifications", "새 소식"],
          ["requests", "요청 처리"],
          ["settings", "설정"],
        ].map(([key, label]) => (
          <Link key={key} href={`/me?tab=${key}`} aria-current={tab === key ? "true" : undefined}>
            {label}
            {key === "notifications" && notices.some((n) => !n.read) && (
              <span className="count-badge" style={{ marginLeft: 6 }}>
                {notices.filter((n) => !n.read).length}
              </span>
            )}
          </Link>
        ))}
      </nav>
      <Feedback error={error} success={success} />
      {["posts", "comments", "recommendations"].includes(tab) && (
        <div className="panel">
          {list.length ? (
            list.map((p) => (
              <div key={p.id}>
                <PostRow post={p} showBoard />
                {tab === "comments" &&
                  p.comments
                    .filter((c) => c.authorId === actor.id && !c.deleted)
                    .map((c) => (
                      <p key={c.id} className="list-item muted">
                        내 댓글: {c.body}
                      </p>
                    ))}
              </div>
            ))
          ) : (
            <EmptyState
              title={
                tab === "posts"
                  ? "아직 작성한 글이 없어요"
                  : tab === "comments"
                    ? "아직 남긴 댓글이 없어요"
                    : "아직 추천한 글이 없어요"
              }
              description="게시판에서 이야기를 읽고 참여해보세요."
              href="/department"
              action="학과 게시판으로"
            />
          )}
        </div>
      )}
      {tab === "notifications" && (
        <>
          <div className="action-group" style={{ marginBottom: 14 }}>
            <button
              className="button secondary"
              onClick={() => run({ type: "notifications.read" })}
            >
              모두 읽음으로 표시
            </button>
            <Link className="text-link" href="/messages">
              메시지함으로 →
            </Link>
          </div>
          <div className="panel">
            {notices.length ? (
              notices.map((n) => (
                <Link
                  className="list-item"
                  style={{ display: "block", background: n.read ? "white" : "#f5f8ff" }}
                  key={n.id}
                  href={n.href}
                >
                  <h3>
                    {n.title}
                    {!n.read && (
                      <span className="count-badge" style={{ marginLeft: 8 }}>
                        새
                      </span>
                    )}
                  </h3>
                  <time>{shortDate(n.date)}</time>
                </Link>
              ))
            ) : (
              <EmptyState title="새 소식이 없어요" />
            )}
          </div>
        </>
      )}
      {tab === "requests" && (
        <div className="panel">
          {cases.length ? (
            cases.map((c) => (
              <article key={c.id} className="list-item">
                <span className="category">
                  {c.kind === "report" ? "신고" : "수정 요청"} ·{" "}
                  {c.status === "pending"
                    ? "확인 대기"
                    : c.status === "resolved"
                      ? "처리 완료"
                      : "조치 없음"}
                </span>
                <p>{c.body}</p>
                {c.resolution && <p>처리 내용: {c.resolution}</p>}
                <time>{shortDate(c.date)}</time>
                {c.postId && (
                  <Link
                    className="text-link"
                    style={{ marginLeft: 15 }}
                    href={`/posts/${c.postId}`}
                  >
                    관련 글
                  </Link>
                )}
              </article>
            ))
          ) : (
            <EmptyState title="보낸 요청이 없어요" />
          )}
        </div>
      )}
      {tab === "settings" && (
        <div className="narrow panel form-paper">
          <form
            onSubmit={(e) => {
              e.preventDefault();
              const f = new FormData(e.currentTarget),
                r = run({
                  type: "profile.save",
                  name: String(f.get("name")),
                  bio: String(f.get("bio")),
                  interests: String(f.get("interests")),
                  acceptMessages: f.has("acceptMessages"),
                });
              setError(r.error ?? "");
              setSuccess(r.ok ? "소개와 설정을 저장했어요." : "");
            }}
            key={actor.id}
          >
            <label className="field">
              <span>공개 이름</span>
              <input name="name" minLength={2} maxLength={20} required defaultValue={actor.name} />
            </label>
            <label className="field">
              <span>나를 소개하는 글</span>
              <textarea name="bio" maxLength={500} defaultValue={actor.bio} />
            </label>
            <label className="field">
              <span>관심 분야</span>
              <input name="interests" maxLength={100} defaultValue={actor.interests} />
            </label>
            <div className="check-group">
              <label>
                <input
                  type="checkbox"
                  name="acceptMessages"
                  defaultChecked={actor.acceptMessages}
                />
                새로운 쪽지 요청 받기
              </label>
            </div>
            <div className="form-actions">
              <button className="button">설정 저장</button>
            </div>
          </form>
          <section className="settings-section">
            <h2>차단한 회원</h2>
            {state.blocks
              .filter((b) => b.from === actor.id)
              .map((b) => (
                <div className="list-item action-group" key={b.to}>
                  <span>{state.accounts.find((a) => a.id === b.to)?.name}</span>
                  <button
                    className="text-link"
                    onClick={() => run({ type: "block.toggle", targetId: b.to })}
                  >
                    차단 해제
                  </button>
                </div>
              ))}
            {!state.blocks.some((b) => b.from === actor.id) && (
              <p className="muted">차단한 회원이 없어요.</p>
            )}
          </section>
          <section className="settings-section">
            <h2>체험판 자료 초기화</h2>
            <p className="muted">
              이 브라우저에서 만든 글과 대화 등 모든 계정의 체험 자료를 기본 예시로 되돌립니다.
            </p>
            <button
              className="button danger"
              style={{ marginTop: 14 }}
              onClick={() => setResetDialog(true)}
            >
              초기화
            </button>
          </section>
        </div>
      )}
      {resetDialog && (
        <TextDialog
          title="체험 자료 초기화"
          description="이 브라우저에 저장한 모든 체험 자료가 기본 예시로 바뀝니다. ‘초기화’를 입력해주세요."
          submit="초기화"
          onClose={close}
          onSubmit={(text) => {
            if (text !== "초기화") return "‘초기화’를 입력해주세요.";
            reset();
            setSuccess("기본 예시로 되돌렸어요.");
            return undefined;
          }}
        />
      )}
    </>
  );
}
