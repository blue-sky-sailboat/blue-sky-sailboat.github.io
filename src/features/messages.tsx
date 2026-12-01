"use client";
import { useState, useEffect, useCallback, useRef } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { useCommunity } from "@/components/community-provider";
import { Gate, Feedback, TextDialog, CopyLinkButton } from "@/components/prototype-ui";
import { EmptyState } from "@/components/content";
import { Icon } from "@/components/icon";
import { shortDate, safeNext } from "@/lib/content";
import { boards, boardName } from "@/lib/boards";
import type { BoardId } from "@/types/content";
import type { Conversation } from "@/types/community";
export function Messages({ id, kind = "direct" }: { id?: string; kind?: "direct" | "room" }) {
  const { state, actor, run, ready } = useCommunity();
  const router = useRouter();
  const [text, setText] = useState(""),
    [error, setError] = useState(""),
    [report, setReport] = useState<string | null>(null),
    [tab, setTab] = useState("all");
  const scrollRef = useRef<HTMLDivElement>(null);
  const close = useCallback(() => setReport(null), []);
  useEffect(() => {
    setText("");
    setError("");
    setReport(null);
  }, [actor?.id, id]);
  const c = state.conversations.find((c) => c.id === id && c.kind === kind),
    isMember = actor && c?.members.includes(actor.id),
    last = c?.messages.at(-1)?.id;
  useEffect(() => {
    if (ready && actor && c?.members.includes(actor.id))
      run({ type: "conversation.read", conversationId: c.id });
  }, [id, actor?.id, last, ready, run]);
  useEffect(() => {
    scrollRef.current?.scrollTo({ top: scrollRef.current.scrollHeight });
  }, [last, id, actor?.id]);
  if (!ready) return <EmptyState title="대화를 불러오는 중이에요" />;
  if (!actor)
    return (
      <Gate
        title="임시계정으로 대화를 확인해보세요"
        next={id ? (kind === "room" ? `/rooms/${id}` : `/messages/direct/${id}`) : "/messages"}
      />
    );
  const name = (who: string) => state.accounts.find((a) => a.id === who)?.name ?? "알 수 없는 회원";
  const label = (conv: Conversation) =>
    conv.kind === "room" ? conv.title : name(conv.members.find((m) => m !== actor.id) ?? "");
  const unread = (conv: Conversation) =>
    conv.muted.includes(actor.id)
      ? 0
      : conv.messages.filter(
          (m) =>
            m.senderId !== actor.id &&
            Date.parse(m.date) > Date.parse(conv.readAt[actor.id] ?? "1970-01-01") &&
            Date.parse(m.date) >= Date.parse(conv.joinedAt[actor.id] ?? "1970-01-01"),
        ).length;
  const mine = state.conversations.filter((c) => c.members.includes(actor.id));
  const filtered = mine
    .filter(
      (c) =>
        tab === "all" ||
        (tab === "direct" && c.kind === "direct" && c.state !== "requested") ||
        (tab === "room" && c.kind === "room") ||
        (tab === "requests" && c.kind === "direct" && c.state === "requested"),
    )
    .sort(
      (a, b) =>
        Date.parse(b.messages.at(-1)?.date ?? "1970-01-01") -
        Date.parse(a.messages.at(-1)?.date ?? "1970-01-01"),
    );
  if (id && !c)
    return <EmptyState title="대화를 찾을 수 없어요" href="/messages" action="메시지함으로" />;
  if (c && kind === "room" && !isMember) {
    const invited = c.invited.includes(actor.id),
      pending = c.pending.includes(actor.id),
      visible = c.visibility === "public" || invited || pending;
    if (!visible)
      return (
        <EmptyState
          title="초대받은 회원만 볼 수 있는 방이에요"
          href="/rooms"
          action="다른 방 찾기"
        />
      );
    return (
      <div className="narrow">
        <div className="panel form-paper">
          <p className="eyebrow">{c.topic ? boardName(c.topic) : "채팅방"}</p>
          <h1>{c.title}</h1>
          <p className="profile-bio">{c.description}</p>
          <p className="muted">
            {c.members.length}/{c.capacity}명 ·{" "}
            {c.joinPolicy === "approval" ? "방장 승인 후 참여" : "바로 참여"}
          </p>
          <div className="notice-box">
            <Icon name="info" />
            <span>
              {invited
                ? "이 방에 초대되었어요. 수락하면 참여할 수 있어요."
                : pending
                  ? "방장이 참여 요청을 확인하고 있어요."
                  : "방에 참여하면 참여 이후의 대화를 볼 수 있어요."}
            </span>
          </div>
          <Feedback error={error} />
          <div className="action-group">
            <button
              className="button"
              disabled={pending || c.state === "closed" || c.members.length >= c.capacity}
              onClick={() => {
                const r = run({ type: "room.join", conversationId: c.id });
                setError(r.error ?? "");
              }}
            >
              {c.state === "closed"
                ? "종료된 방"
                : pending
                  ? "승인 대기 중"
                  : c.members.length >= c.capacity
                    ? "정원 마감"
                    : invited
                      ? "초대 수락"
                      : "참여 요청"}
            </button>
            {pending && (
              <button
                className="button secondary"
                onClick={() => {
                  const r = run({ type: "room.cancel", conversationId: c.id });
                  setError(r.error ?? "");
                }}
              >
                참여 요청 취소
              </button>
            )}
            <Link className="button secondary" href="/rooms">
              다른 방 찾기
            </Link>
          </div>
        </div>
      </div>
    );
  }
  if (c && !isMember)
    return (
      <EmptyState title="참여한 대화만 확인할 수 있어요" href="/messages" action="메시지함으로" />
    );
  const other = c?.kind === "direct" ? c.members.find((m) => m !== actor.id) : undefined,
    blocked =
      other &&
      state.blocks.some(
        (b) => (b.from === actor.id && b.to === other) || (b.to === actor.id && b.from === other),
      );
  const send = () => {
    if (!c) return;
    const result = run({ type: "message.send", conversationId: c.id, body: text });
    setError(result.error ?? "");
    if (result.ok) setText("");
  };
  const messages =
    c?.messages.filter(
      (m) =>
        c.kind === "direct" ||
        Date.parse(m.date) >= Date.parse(c.joinedAt[actor.id] ?? "1970-01-01"),
    ) ?? [];
  return (
    <>
      <div className="page-heading">
        <div>
          <p className="eyebrow">함께 나누는 이야기</p>
          <h1>{c ? "대화" : "메시지함"}</h1>
          <p>임시계정을 바꿔 상대의 화면에서 수락하고 답장해볼 수 있어요.</p>
        </div>
        <Link href="/rooms" className="button secondary">
          <Icon name="users" size={17} />
          채팅방 찾기
        </Link>
      </div>
      {!id && (
        <nav className="category-tabs" aria-label="대화 종류">
          {[
            ["all", "전체"],
            ["direct", "개인 대화"],
            ["room", "채팅방"],
            ["requests", "대화 요청"],
          ].map(([key, label]) => (
            <button
              key={key}
              aria-current={tab === key ? "true" : undefined}
              onClick={() => setTab(key)}
            >
              {label}
            </button>
          ))}
        </nav>
      )}
      <div className={`message-layout ${c ? "has-chat" : ""}`}>
        <aside className="conversation-sidebar">
          <h2>
            내 대화 <span className="muted">{filtered.length}</span>
          </h2>
          {filtered.length ? (
            filtered.map((conv) => (
              <Link
                className={`conversation-link ${conv.id === id ? "active" : ""}`}
                key={conv.id}
                href={conv.kind === "room" ? `/rooms/${conv.id}` : `/messages/direct/${conv.id}`}
              >
                <strong>
                  {label(conv)}{" "}
                  {unread(conv) > 0 && <span className="count-badge">{unread(conv)}</span>}
                </strong>
                <time className="muted">
                  {shortDate(conv.messages.at(-1)?.date ?? new Date().toISOString())}
                </time>
                <p>
                  {conv.state === "requested"
                    ? conv.requesterId === actor.id
                      ? "보낸 요청 · 수락 대기"
                      : "새로운 대화 요청"
                    : conv.state === "declined"
                      ? "거절된 대화"
                      : conv.state === "closed"
                        ? "종료된 방"
                        : (conv.messages
                            .filter(
                              (m) =>
                                Date.parse(m.date) >=
                                Date.parse(conv.joinedAt[actor.id] ?? "1970-01-01"),
                            )
                            .at(-1)?.body ?? "대화를 시작해보세요")}
                </p>
              </Link>
            ))
          ) : (
            <p className="small-empty">
              아직 대화가 없어요. 글 작성자의 소개에서 쪽지를 요청하거나 채팅방에 참여해보세요.
            </p>
          )}
        </aside>
        {c ? (
          <section className="chat-pane">
            <div className="chat-header">
              <div>
                <Link className="text-link hide-desktop" href="/messages">
                  <Icon name="back" size={14} />
                  메시지함
                </Link>
                <h1>{label(c)}</h1>
                <p>
                  {c.kind === "room"
                    ? `${c.members.length}/${c.capacity}명 · 참여 이후 대화`
                    : "1대1 대화 · 참여자만 확인"}
                </p>
              </div>
              <div className="action-group">
                {c.kind === "room" && c.ownerId === actor.id && (
                  <Link className="text-link" href={`/rooms/${c.id}/settings`}>
                    방 설정
                  </Link>
                )}
                {other && (
                  <Link className="text-link" href={`/members/${other}`}>
                    상대 소개·차단
                  </Link>
                )}
              </div>
            </div>
            {c.kind === "room" && c.description && (
              <div className="request-bar">
                <p>{c.description}</p>
              </div>
            )}
            {c.postId && (
              <div className="request-bar">
                <Link className="text-link" href={`/posts/${c.postId}`}>
                  연결된 게시글 보기 →
                </Link>
              </div>
            )}
            {c.state === "requested" && (
              <div className="request-bar">
                <p>
                  {c.requesterId === actor.id
                    ? "상대가 대화 요청을 수락하면 메시지를 보낼 수 있어요."
                    : "대화 요청이 도착했어요. 내용을 확인한 뒤 수락하거나 거절해주세요."}
                </p>
                {c.requesterId !== actor.id && (
                  <div className="action-group">
                    <button
                      className="button small"
                      onClick={() => {
                        const r = run({
                          type: "direct.decide",
                          conversationId: c.id,
                          accept: true,
                        });
                        setError(r.error ?? "");
                      }}
                    >
                      수락
                    </button>
                    <button
                      className="button secondary small"
                      onClick={() => {
                        const r = run({
                          type: "direct.decide",
                          conversationId: c.id,
                          accept: false,
                        });
                        setError(r.error ?? "");
                      }}
                    >
                      거절
                    </button>
                  </div>
                )}
              </div>
            )}
            <div
              className="chat-messages"
              ref={scrollRef}
              role="log"
              aria-label="대화 기록"
              aria-live="polite"
            >
              {messages.length ? (
                messages.map((m) => (
                  <article
                    key={m.id}
                    className={`chat-message ${m.senderId === actor.id ? "mine" : ""}`}
                  >
                    <span>{name(m.senderId)}</span>
                    <p>{m.body}</p>
                    <time dateTime={m.date}>
                      {shortDate(m.date)}{" "}
                      {new Date(m.date).toLocaleTimeString("ko-KR", {
                        hour: "2-digit",
                        minute: "2-digit",
                        timeZone: "Asia/Seoul",
                      })}
                    </time>
                    {m.senderId !== actor.id && (
                      <button
                        className="text-link"
                        style={{ fontSize: 11, marginLeft: 10 }}
                        onClick={() => setReport(m.id)}
                      >
                        신고
                      </button>
                    )}
                  </article>
                ))
              ) : (
                <p className="muted">새로운 이야기를 시작해보세요.</p>
              )}
            </div>
            {c.state === "accepted" && !blocked ? (
              <form
                className="chat-composer"
                onSubmit={(e) => {
                  e.preventDefault();
                  send();
                }}
              >
                <textarea
                  aria-label="메시지 내용"
                  value={text}
                  maxLength={10000}
                  required
                  placeholder="메시지 입력 · Shift+Enter로 줄바꿈"
                  onChange={(e) => setText(e.target.value)}
                  onKeyDown={(e) => {
                    if (e.key === "Enter" && !e.shiftKey && !e.nativeEvent.isComposing) {
                      e.preventDefault();
                      send();
                    }
                  }}
                />
                <button className="button" disabled={!text.trim()}>
                  전송
                </button>
              </form>
            ) : (
              <div className="request-bar">
                {blocked
                  ? "차단 상태에서는 메시지를 보낼 수 없어요."
                  : c.state === "declined"
                    ? "상대가 대화 요청을 거절했어요."
                    : c.state === "closed"
                      ? "종료된 방입니다. 이전 대화만 읽을 수 있어요."
                      : "수락을 기다리고 있어요."}
              </div>
            )}
            <Feedback error={error} />
            {c.kind === "room" && (
              <div className="list-item">
                <h3>참여자</h3>
                <div className="member-list" style={{ marginBlock: 12 }}>
                  {c.members.map((m) => (
                    <Link key={m} href={`/members/${m}`}>
                      {name(m)}
                      {c.ownerId === m ? " · 방장" : ""}
                    </Link>
                  ))}
                </div>
                <button
                  className="text-link"
                  onClick={() => run({ type: "room.mute", conversationId: c.id })}
                >
                  {c.muted.includes(actor.id) ? "읽지 않은 수 표시 켜기" : "읽지 않은 수 표시 끄기"}
                </button>
                <button
                  className="text-link"
                  onClick={() => {
                    const r = run({ type: "room.leave", conversationId: c.id });
                    setError(r.error ?? "");
                    if (r.ok) router.push("/messages");
                  }}
                >
                  방 나가기
                </button>
              </div>
            )}
          </section>
        ) : (
          <div className="empty-state">
            <Icon name="messages" size={32} />
            <h2>이야기를 이어가세요</h2>
            <p>
              왼쪽 목록에서 대화를 선택하거나
              <br />
              함께 공부할 채팅방을 찾아보세요.
            </p>
            <Link className="button" href="/rooms">
              채팅방 둘러보기
            </Link>
          </div>
        )}
      </div>
      {report && c && (
        <TextDialog
          title="메시지 신고"
          description={`선택한 메시지만 운영자에게 제출합니다: ${c.messages.find((m) => m.id === report)?.body}`}
          onClose={close}
          onSubmit={(body) =>
            run({
              type: "case.create",
              kind: "report",
              conversationId: c.id,
              messageId: report,
              body,
            }).error
          }
        />
      )}
    </>
  );
}
export function Rooms() {
  const { state, actor } = useCommunity();
  const [q, setQ] = useState(""),
    [topic, setTopic] = useState("");
  const rooms = state.conversations.filter(
    (c) =>
      c.kind === "room" &&
      c.visibility === "public" &&
      (!topic || c.topic === topic) &&
      `${c.title} ${c.description}`.toLowerCase().includes(q.toLowerCase()),
  );
  if (!actor) return <Gate next="/rooms" />;
  return (
    <>
      <div className="page-heading">
        <div>
          <p className="eyebrow">같은 관심사로 모이는 곳</p>
          <h1>채팅방 찾기</h1>
          <p>함께 공부하고 준비할 동료를 찾아보세요.</p>
        </div>
        <Link className="button" href="/rooms/new">
          새 방 만들기
        </Link>
      </div>
      <div className="filter-panel">
        <input
          aria-label="채팅방 검색"
          placeholder="이름과 소개로 찾기"
          value={q}
          onChange={(e) => setQ(e.target.value)}
        />
        <select aria-label="채팅방 주제" value={topic} onChange={(e) => setTopic(e.target.value)}>
          <option value="">모든 주제</option>
          {boards.map((b) => (
            <option key={b.id} value={b.id}>
              {b.name}
            </option>
          ))}
        </select>
      </div>
      <div className="list-summary">찾은 방 {rooms.length}개</div>
      {rooms.length ? (
        <div className="room-grid">
          {rooms.map((c) => (
            <article className="room-card panel" key={c.id}>
              <span className="category">{c.topic ? boardName(c.topic) : "모임"}</span>
              <h2>{c.title}</h2>
              <p>{c.description}</p>
              <p>
                {c.members.length}/{c.capacity}명 ·{" "}
                {c.state === "closed"
                  ? "종료"
                  : c.joinPolicy === "approval"
                    ? "승인 후 참여"
                    : "바로 참여"}
              </p>
              <Link className="button secondary" href={`/rooms/${c.id}`}>
                {c.members.includes(actor?.id ?? "")
                  ? "대화 열기"
                  : c.invited.includes(actor?.id ?? "")
                    ? "초대 확인"
                    : "방 살펴보기"}
              </Link>
            </article>
          ))}
        </div>
      ) : (
        <EmptyState
          title="찾는 방이 없어요"
          description="검색 조건을 바꾸거나 새 방을 만들어보세요."
        />
      )}
    </>
  );
}
export function RoomEditor({
  id,
  topic = "activities",
  postId,
  returnTo,
}: {
  id?: string;
  topic?: string;
  postId?: string;
  returnTo?: string;
}) {
  const { actor, state, ready } = useCommunity();
  if (!ready) return <EmptyState title="방 설정을 불러오는 중이에요" />;
  if (!actor) return <Gate next={id ? `/rooms/${id}/settings` : "/rooms/new"} />;
  const c = state.conversations.find((c) => c.id === id);
  if (id && (!c || c.ownerId !== actor.id))
    return (
      <EmptyState title="방장만 설정을 변경할 수 있어요" href="/messages" action="메시지함으로" />
    );
  return (
    <RoomForm
      key={`${actor.id}-${id ?? "new"}`}
      c={c}
      topic={topic}
      postId={postId}
      returnTo={returnTo}
    />
  );
}
function RoomForm({
  c,
  topic,
  postId,
  returnTo,
}: {
  c?: Conversation;
  topic: string;
  postId?: string;
  returnTo?: string;
}) {
  const { actor, state, run } = useCommunity(),
    router = useRouter();
  const [error, setError] = useState(""),
    [success, setSuccess] = useState(""),
    [target, setTarget] = useState("");
  return (
    <div className="narrow">
      <div className="page-heading">
        <div>
          <p className="eyebrow">함께 나눌 공간 만들기</p>
          <h1>{c ? "채팅방 설정" : "새 채팅방"}</h1>
          <p>목적과 참여 방법을 알기 쉽게 알려주세요.</p>
        </div>
      </div>
      <div className="panel form-paper">
        <form
          onSubmit={(e) => {
            e.preventDefault();
            const f = new FormData(e.currentTarget);
            const r = run({
              type: "room.save",
              conversationId: c?.id,
              title: String(f.get("title")),
              body: String(f.get("body")),
              capacity: Number(f.get("capacity")),
              visibility: f.get("visibility") as "public" | "invite",
              joinPolicy: f.get("joinPolicy") as "open" | "approval",
              topic: f.get("topic") as BoardId,
              postId: String(f.get("postId") ?? "") || undefined,
            });
            setError(r.error ?? "");
            if (r.ok) router.push(returnTo ? safeNext(returnTo) : `/rooms/${r.id}`);
          }}
        >
          <label className="field">
            <span>방 이름 · 필수</span>
            <input name="title" required minLength={2} maxLength={100} defaultValue={c?.title} />
          </label>
          <label className="field">
            <span>방 소개 · 필수</span>
            <textarea name="body" required maxLength={10000} defaultValue={c?.description} />
          </label>
          <div className="field-row">
            <label className="field">
              <span>주제</span>
              <select name="topic" defaultValue={c?.topic ?? topic}>
                {boards.map((b) => (
                  <option key={b.id} value={b.id}>
                    {b.name}
                  </option>
                ))}
              </select>
            </label>
            <label className="field">
              <span>정원 · 2~100명</span>
              <input
                name="capacity"
                type="number"
                min={2}
                max={100}
                required
                defaultValue={c?.capacity ?? 6}
              />
            </label>
          </div>
          <div className="field-row">
            <label className="field">
              <span>방 공개 범위</span>
              <select name="visibility" defaultValue={c?.visibility ?? "public"}>
                <option value="public">방 찾기에서 소개 공개</option>
                <option value="invite">초대받은 회원만</option>
              </select>
            </label>
            <label className="field">
              <span>참여 방법</span>
              <select name="joinPolicy" defaultValue={c?.joinPolicy ?? "approval"}>
                <option value="approval">방장 승인 후 참여</option>
                <option value="open">바로 참여</option>
              </select>
            </label>
          </div>
          <label className="field">
            <span>
              관련 게시글 <small>선택</small>
            </span>
            <select name="postId" defaultValue={c?.postId ?? postId ?? ""}>
              <option value="">연결하지 않음</option>
              {state.posts
                .filter((p) => !p.notice && !p.hidden)
                .map((p) => (
                  <option key={p.id} value={p.id}>
                    {p.title}
                  </option>
                ))}
            </select>
          </label>
          <p className="muted">
            방 소개를 공개해도 대화 내용은 참여자에게만 표시합니다. 새 참여자는 참여 이후 대화를
            확인합니다.
          </p>
          <Feedback error={error} success={success} />
          <div className="form-actions">
            <Link className="button secondary" href={c ? `/rooms/${c.id}` : "/rooms"}>
              취소
            </Link>
            <button className="button">{c ? "설정 저장" : "방 만들기"}</button>
          </div>
        </form>
        {c && (
          <>
            <section className="settings-section">
              <h2>참여 요청 {c.pending.length}건</h2>
              {c.pending.length ? (
                c.pending.map((member) => (
                  <div className="list-item" key={member}>
                    <p>{state.accounts.find((a) => a.id === member)?.name}</p>
                    <div className="action-group">
                      {[true, false].map((accept) => (
                        <button
                          className="button secondary small"
                          key={String(accept)}
                          onClick={() => {
                            const r = run({
                              type: "room.approve",
                              conversationId: c.id,
                              targetId: member,
                              accept,
                            });
                            setError(r.error ?? "");
                            setSuccess(r.ok ? "참여 요청을 처리했어요." : "");
                          }}
                        >
                          {accept ? "승인" : "거절"}
                        </button>
                      ))}
                    </div>
                  </div>
                ))
              ) : (
                <p className="muted">대기 중인 요청이 없어요.</p>
              )}
            </section>
            <section className="settings-section">
              <h2>회원 초대</h2>
              <CopyLinkButton path={`/rooms/${c.id}`} />
              <p className="muted" style={{ marginBlock: 12 }}>
                초대 전용 방은 아래에서 회원을 초대한 뒤 주소를 보내주세요.
              </p>
              <div className="action-group">
                <select
                  aria-label="초대할 회원"
                  value={target}
                  onChange={(e) => setTarget(e.target.value)}
                >
                  <option value="">회원을 선택해주세요</option>
                  {state.accounts
                    .filter((a) => !c.members.includes(a.id))
                    .map((a) => (
                      <option key={a.id} value={a.id}>
                        {a.name}
                      </option>
                    ))}
                </select>
                <button
                  className="button secondary"
                  disabled={!target}
                  onClick={() => {
                    const r = run({ type: "room.invite", conversationId: c.id, targetId: target });
                    setError(r.error ?? "");
                    setSuccess(r.ok ? "초대했어요. 상대의 내 활동에서 확인할 수 있어요." : "");
                  }}
                >
                  초대하기
                </button>
              </div>
            </section>
            <section className="settings-section">
              <h2>참여자 관리</h2>
              {c.members.map((member) => (
                <div className="list-item" key={member}>
                  <p>
                    {state.accounts.find((a) => a.id === member)?.name}
                    {member === actor!.id ? " · 나" : ""}
                  </p>
                  {member !== actor!.id && (
                    <button
                      className="button secondary small"
                      onClick={() => {
                        const r = run({
                          type: "room.transfer",
                          conversationId: c.id,
                          targetId: member,
                        });
                        setError(r.error ?? "");
                        if (r.ok) router.push(`/rooms/${c.id}`);
                      }}
                    >
                      방장 넘기기
                    </button>
                  )}
                  {member !== actor!.id && (
                    <button
                      className="button secondary small"
                      onClick={() => {
                        const r = run({
                          type: "room.remove",
                          conversationId: c.id,
                          targetId: member,
                        });
                        setError(r.error ?? "");
                        setSuccess(r.ok ? "참여자를 내보내고 재참여를 제한했어요." : "");
                      }}
                    >
                      내보내기
                    </button>
                  )}
                </div>
              ))}
            </section>
            <section className="settings-section">
              <h2>방 종료</h2>
              <p className="muted">
                종료하면 새 참여와 메시지 전송을 멈추고, 기존 참여자는 이전 대화를 읽을 수 있어요.
              </p>
              <button
                className="button danger"
                style={{ marginTop: 15 }}
                disabled={c.state === "closed"}
                onClick={() => {
                  const r = run({ type: "room.close", conversationId: c.id });
                  setError(r.error ?? "");
                  setSuccess(r.ok ? "방을 종료했어요." : "");
                }}
              >
                {c.state === "closed" ? "종료된 방" : "방 종료하기"}
              </button>
            </section>
            <Feedback error={error} success={success} />
          </>
        )}
      </div>
    </div>
  );
}
