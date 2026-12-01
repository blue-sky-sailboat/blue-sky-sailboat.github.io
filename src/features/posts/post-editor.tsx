"use client";
import { useEffect, useState } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { useCommunity } from "@/components/community-provider";
import { Gate, Feedback } from "@/components/prototype-ui";
import { EmptyState } from "@/components/content";
import { fieldsFor, toConditions } from "@/lib/post-fields";
import { boards, getBoard } from "@/lib/boards";
import type { BoardId, Post } from "@/types/content";
import type { PostInput } from "@/types/community";
export function PostEditor({ postId, board = "department" }: { postId?: string; board?: string }) {
  const { actor, state, ready } = useCommunity();
  if (!ready) return <EmptyState title="작성 화면을 준비하고 있어요" />;
  if (!actor) return <Gate next={postId ? `/posts/${postId}/edit` : `/posts/new?board=${board}`} />;
  const post = postId ? state.posts.find((p) => p.id === postId && !p.hidden) : undefined;
  if (postId && (!post || post.authorId !== actor.id || post.notice || post.origin === "collected"))
    return <EmptyState title="직접 작성한 글만 수정할 수 있어요" href="/me" action="내 활동으로" />;
  return (
    <Editor
      key={`${actor.id}-${postId ?? board}`}
      post={post}
      initialBoard={getBoard(board)?.id ?? "department"}
    />
  );
}
function Editor({ post, initialBoard }: { post?: Post; initialBoard: BoardId }) {
  const { actor, run, state } = useCommunity(),
    router = useRouter();
  const key = `moa-draft:${actor!.id}:${post?.id ?? initialBoard}`;
  const [form, setForm] = useState<PostInput>({
    board: post?.board ?? initialBoard,
    category: post?.category ?? getBoard(initialBoard)!.categories[0],
    title: post?.title ?? "",
    body: post?.body.join("\n\n") ?? "",
    grade: post?.grade ?? [],
    income: post?.income ?? [],
    status: post?.status ?? "unknown",
    deadline: post?.deadline ?? "",
    conditions: post?.conditions ?? [],
    details: post?.details ?? {},
    postType: post?.postType ?? "자유글",
    sourceUrl: post?.sourceUrl ?? "",
    relatedIds: post?.relatedIds ?? [],
    roomId: post
      ? (state.conversations.find((c) => c.postId === post.id && c.ownerId === actor!.id)?.id ?? "")
      : "",
  });
  const [error, setError] = useState(""),
    [saved, setSaved] = useState(""),
    [preview, setPreview] = useState(false),
    [loaded, setLoaded] = useState(false);
  useEffect(() => {
    try {
      const raw = localStorage.getItem(key);
      if (raw) {
        setForm(JSON.parse(raw));
        setSaved("이전에 작성하던 내용을 불러왔어요.");
      }
    } catch {
      setError("임시저장 내용을 불러오지 못했어요.");
    }
    setLoaded(true);
  }, [key]);
  useEffect(() => {
    if (!loaded) return;
    try {
      localStorage.setItem(key, JSON.stringify(form));
    } catch {
      setError("임시저장을 하지 못했어요. 이 화면을 닫기 전에 내용을 복사해주세요.");
    }
  }, [form, key, loaded]);
  const update = (next: Partial<PostInput>) => setForm((f) => ({ ...f, ...next }));
  const board = getBoard(form.board)!;
  const structured =
    form.category === "장학 공고" ||
    form.category === "활동 공고" ||
    form.category === "모집 정보" ||
    form.category === "팀원 모집" ||
    form.postType === "채용·인턴 공고" ||
    form.postType === "스터디 모집";
  const detailFields = fieldsFor(form.board, form.category, form.postType);
  const toggle = (field: "grade" | "income", v: string) =>
    update({
      [field]: form[field]?.includes(v)
        ? form[field]!.filter((x) => x !== v)
        : [...(form[field] ?? []), v],
    });
  return (
    <div className="narrow">
      <div className="page-heading">
        <div>
          <p className="eyebrow">우리의 경험과 정보를 나눠요</p>
          <h1>{post ? "글 수정" : "새 글 쓰기"}</h1>
          <p>작성 중인 내용은 이 브라우저에 임시저장됩니다.</p>
        </div>
      </div>
      <form
        className="panel form-paper"
        onSubmit={(e) => {
          e.preventDefault();
          const conditions = [
            ...(form.board === "scholarships" && structured
              ? [
                  {
                    label: "대상 학년",
                    value: form.grade?.length
                      ? form.grade.map((x) => `${x}학년`).join(", ")
                      : "공고 확인",
                  },
                  {
                    label: "소득 조건",
                    value: form.income?.includes("none")
                      ? "제한 없음"
                      : form.income?.length
                        ? form.income.map((x) => `${x}구간`).join(", ")
                        : "공고 확인",
                  },
                ]
              : []),
            ...toConditions(form.details, detailFields),
            ...(structured && form.deadline ? [{ label: "신청 마감", value: form.deadline }] : []),
          ];
          const r = run({
            type: "post.save",
            postId: post?.id,
            input: {
              ...form,
              conditions,
              status: structured ? form.status : undefined,
              deadline: structured ? form.deadline : undefined,
            },
          });
          setError(r.error ?? "");
          if (r.ok) {
            try {
              localStorage.removeItem(key);
            } catch {}
            router.push(`/posts/${r.id}`);
          }
        }}
      >
        <div className="field-row">
          <label className="field">
            <span>게시판</span>
            <select
              value={form.board}
              onChange={(e) => {
                const b = getBoard(e.target.value)!;
                update({ board: b.id, category: b.categories[0] });
              }}
            >
              {boards.map((b) => (
                <option key={b.id} value={b.id}>
                  {b.name}
                </option>
              ))}
            </select>
          </label>
          <label className="field">
            <span>글 분류</span>
            <select value={form.category} onChange={(e) => update({ category: e.target.value })}>
              {board.categories.map((c) => (
                <option key={c}>{c}</option>
              ))}
            </select>
          </label>
        </div>
        {form.board === "department" && form.category === "취업·진로" && (
          <label className="field">
            <span>이야기 종류</span>
            <select value={form.postType} onChange={(e) => update({ postType: e.target.value })}>
              {["자유글", "질문", "경험", "채용·인턴 공고", "스터디 모집"].map((v) => (
                <option key={v}>{v}</option>
              ))}
            </select>
          </label>
        )}
        <label className="field">
          <span>
            제목 <small>필수 · 최대 100자</small>
          </span>
          <input
            required
            minLength={2}
            maxLength={100}
            value={form.title}
            onChange={(e) => update({ title: e.target.value })}
            placeholder="무엇을 나누고 싶나요?"
          />
        </label>
        {structured && (
          <div className="settings-section">
            <h2>공고의 주요 조건</h2>
            {form.board === "scholarships" && (
              <>
                <fieldset className="field">
                  <legend>대상 학년 · 필수</legend>
                  <div className="check-group">
                    {["1", "2", "3", "4"].map((v) => (
                      <label key={v}>
                        <input
                          type="checkbox"
                          checked={form.grade?.includes(v)}
                          onChange={() => toggle("grade", v)}
                        />
                        {v}학년
                      </label>
                    ))}
                  </div>
                </fieldset>
                <fieldset className="field">
                  <legend>학자금 지원 구간 · 필수</legend>
                  <div className="check-group">
                    {["0", "1", "2", "3", "4", "5", "6", "7", "8", "9", "10", "none"].map((v) => (
                      <label key={v}>
                        <input
                          type="checkbox"
                          checked={form.income?.includes(v)}
                          onChange={() =>
                            v === "none"
                              ? update({ income: form.income?.includes(v) ? [] : [v] })
                              : update({
                                  income: form.income?.includes(v)
                                    ? form.income.filter((x) => x !== v)
                                    : [...(form.income ?? []).filter((x) => x !== "none"), v],
                                })
                          }
                        />
                        {v === "none" ? "제한 없음" : v === "0" ? "기초·차상위" : `${v}구간`}
                      </label>
                    ))}
                  </div>
                </fieldset>
              </>
            )}
            <div className="field-row">
              <label className="field">
                <span>모집 상태</span>
                <select
                  value={form.status}
                  onChange={(e) => update({ status: e.target.value as PostInput["status"] })}
                >
                  <option value="unknown">확인 필요</option>
                  <option value="open">모집 중</option>
                  <option value="closed">마감</option>
                </select>
              </label>
              <label className="field">
                <span>
                  신청 마감일 <small>선택</small>
                </span>
                <input
                  type="date"
                  value={form.deadline}
                  onChange={(e) => update({ deadline: e.target.value })}
                />
              </label>
            </div>
          </div>
        )}
        {detailFields.length > 0 && (
          <div className="settings-section">
            <h2>
              이 글에 필요한 정보 <small className="muted">선택 항목</small>
            </h2>
            <div className="field-row">
              {detailFields.map((f) => (
                <label className="field" key={f.key}>
                  <span>{f.label}</span>
                  {f.options ? (
                    <select
                      value={form.details?.[f.key] ?? ""}
                      onChange={(e) =>
                        update({ details: { ...form.details, [f.key]: e.target.value } })
                      }
                    >
                      <option value="">선택하지 않음</option>
                      {f.options.map((v) => (
                        <option key={v}>{v}</option>
                      ))}
                    </select>
                  ) : (
                    <input
                      maxLength={300}
                      value={form.details?.[f.key] ?? ""}
                      onChange={(e) =>
                        update({ details: { ...form.details, [f.key]: e.target.value } })
                      }
                    />
                  )}
                </label>
              ))}
            </div>
          </div>
        )}
        <label className="field">
          <span>
            원문·신청 주소 <small>선택</small>
          </span>
          <input
            type="url"
            value={form.sourceUrl}
            onChange={(e) => update({ sourceUrl: e.target.value })}
            placeholder="https://"
          />
          {state.posts
            .filter(
              (p) =>
                p.id !== post?.id && !p.hidden && p.sourceUrl === form.sourceUrl && form.sourceUrl,
            )
            .map((p) => (
              <Link className="text-link" key={p.id} href={`/posts/${p.id}`}>
                같은 원문의 기존 글: {p.title}
              </Link>
            ))}
        </label>
        <label className="field">
          <span>
            관련 게시글 <small>선택</small>
          </span>
          <select
            value={form.relatedIds?.[0] ?? ""}
            onChange={(e) => update({ relatedIds: e.target.value ? [e.target.value] : [] })}
          >
            <option value="">연결하지 않음</option>
            {state.posts
              .filter((p) => !p.notice && !p.hidden && p.id !== post?.id)
              .map((p) => (
                <option key={p.id} value={p.id}>
                  {p.title}
                </option>
              ))}
          </select>
        </label>
        <label className="field">
          <span>
            내가 관리하는 채팅방 <small>선택</small>
          </span>
          <select value={form.roomId ?? ""} onChange={(e) => update({ roomId: e.target.value })}>
            <option value="">연결하지 않음</option>
            {state.conversations
              .filter((c) => c.kind === "room" && c.ownerId === actor!.id && c.state !== "closed")
              .map((c) => (
                <option key={c.id} value={c.id}>
                  {c.title}
                </option>
              ))}
          </select>
          <Link
            className="text-link"
            href={`/rooms/new?topic=${form.board}&returnTo=${encodeURIComponent(post ? `/posts/${post.id}/edit` : `/posts/new?board=${initialBoard}`)}`}
          >
            새 방 만들고 돌아오기 →
          </Link>
        </label>
        <label className="field">
          <span>
            내용 <small>필수 · 최대 10,000자</small>
          </span>
          <textarea
            style={{ minHeight: 320 }}
            required
            maxLength={10000}
            value={form.body}
            onChange={(e) => update({ body: e.target.value })}
            placeholder={
              structured
                ? "지원 내용, 신청 방법, 원문 주소와 확인할 조건을 적어주세요."
                : "경험, 궁금한 점, 나누고 싶은 이야기를 적어주세요."
            }
          />
          <small>
            {form.body.length.toLocaleString()} / 10,000자 · 모든 글과 댓글은 공개됩니다.
          </small>
        </label>
        <Feedback error={error} success={saved} />
        {preview && (
          <section className="notice-box" style={{ display: "block" }}>
            <h2 style={{ fontSize: 20, fontWeight: 700 }}>{form.title || "제목 미리보기"}</h2>
            <div className="article-body">{form.body || "작성한 내용이 여기에 보입니다."}</div>
          </section>
        )}
        <div className="form-actions">
          <Link className="button secondary" href={`/${form.board}`}>
            나중에 작성
          </Link>
          <button type="button" className="button secondary" onClick={() => setPreview(!preview)}>
            {preview ? "미리보기 닫기" : "미리보기"}
          </button>
          <button className="button" type="submit">
            {post ? "수정 저장" : "글 등록"}
          </button>
        </div>
      </form>
    </div>
  );
}
