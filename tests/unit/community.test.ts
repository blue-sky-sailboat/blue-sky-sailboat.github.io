import { describe, it, expect, beforeEach } from "vitest";
import { execute, initialState } from "@/lib/community";
import type { Command, CommunityState, PostInput } from "@/types/community";
let state: CommunityState,
  n = 0;
function act(actor: string | null, c: Command) {
  const result = execute(state, actor, c, {
    id: `test-${++n}`,
    now: `2026-10-17T12:00:${String(n).padStart(2, "0")}Z`,
  });
  state = result.state;
  return result.id;
}
const student = "step-by-step",
  alumni = "moa-senior",
  third = "together",
  operator = "operator";
const postInput: PostInput = {
  board: "department",
  category: "자유 이야기",
  title: "새로운 이야기",
  body: "함께 나눌 이야기입니다.",
};
beforeEach(() => {
  state = initialState();
  n = 0;
});
describe("public posting and recommendations", () => {
  it("keeps the original state unchanged", () => {
    const before = JSON.stringify(state);
    execute(
      state,
      student,
      { type: "post.save", input: postInput },
      { id: "new", now: "2026-10-17T12:00:00Z" },
    );
    expect(JSON.stringify(state)).toBe(before);
  });
  it("requires a temporary account for participation", () => {
    expect(() => act(null, { type: "post.save", input: postInput })).toThrow("임시계정");
  });
  it("creates, edits and soft deletes one's own post", () => {
    const id = act(student, { type: "post.save", input: postInput });
    act(student, {
      type: "post.save",
      postId: id,
      input: { ...postInput, title: "수정한 이야기" },
    });
    expect(state.posts[0].title).toBe("수정한 이야기");
    act(student, { type: "post.delete", postId: id });
    expect(state.posts[0].hidden).toBe(true);
  });
  it("keeps another author's post unchanged", () => {
    expect(() =>
      act(student, { type: "post.save", postId: "intern-experience", input: postInput }),
    ).toThrow("직접 작성");
  });
  it("requires scholarship grade and income", () => {
    expect(() =>
      act(student, {
        type: "post.save",
        input: { ...postInput, board: "scholarships", category: "장학 공고" },
      }),
    ).toThrow("대상 학년");
    const id = act(student, {
      type: "post.save",
      input: {
        ...postInput,
        board: "scholarships",
        category: "장학 공고",
        grade: ["2"],
        income: ["none"],
      },
    });
    expect(state.posts.find((p) => p.id === id)?.grade).toEqual(["2"]);
  });
  it("rejects empty or overlong bodies", () => {
    expect(() => act(student, { type: "post.save", input: { ...postInput, body: " " } })).toThrow();
    expect(() =>
      act(student, { type: "post.save", input: { ...postInput, body: "x".repeat(10001) } }),
    ).toThrow();
  });
  it("toggles a recommendation and prevents self recommendation", () => {
    const p = state.posts.find((p) => p.id === "intern-experience")!,
      before = p.recommendations;
    act(student, { type: "post.recommend", postId: p.id });
    expect(state.posts.find((x) => x.id === p.id)?.recommendations).toBe(before + 1);
    act(student, { type: "post.recommend", postId: p.id });
    expect(state.posts.find((x) => x.id === p.id)?.recommendations).toBe(before);
    expect(() => act(alumni, { type: "post.recommend", postId: p.id })).toThrow("자신의 글");
  });
  it("adds public comments, replies and notifications", () => {
    const id = act(student, {
      type: "comment.add",
      postId: "intern-experience",
      body: "질문이에요",
    });
    act(alumni, {
      type: "comment.add",
      postId: "intern-experience",
      body: "답변이에요",
      parentId: id,
    });
    expect(state.posts.find((p) => p.id === "intern-experience")?.comments.at(-1)?.parentId).toBe(
      id,
    );
    expect(state.notifications.some((n) => n.accountId === alumni)).toBe(true);
  });
  it("supports comment recommendation cancellation and deletion", () => {
    const id = act(student, {
      type: "comment.add",
      postId: "intern-experience",
      body: "공개 댓글",
    });
    act(alumni, { type: "comment.recommend", postId: "intern-experience", commentId: id });
    act(alumni, { type: "comment.recommend", postId: "intern-experience", commentId: id });
    expect(
      state.posts.find((p) => p.id === "intern-experience")?.comments.at(-1)?.recommendations,
    ).toBe(0);
    act(student, { type: "comment.delete", postId: "intern-experience", commentId: id });
    expect(state.posts.find((p) => p.id === "intern-experience")?.comments.at(-1)?.deleted).toBe(
      true,
    );
  });
  it("rejects repeated original links without mutating the command input", () => {
    const input = { ...postInput, sourceUrl: "https://example.org/post" };
    act(student, { type: "post.save", input });
    expect(input.sourceUrl).toBe("https://example.org/post");
    expect(() => act(alumni, { type: "post.save", input })).toThrow("같은 원문");
  });
  it("preserves discussion when imported information is refreshed", () => {
    act(operator, { type: "import.simulate" });
    act(student, { type: "comment.add", postId: "sample-import", body: "질문" });
    act(operator, { type: "import.simulate" });
    expect(state.posts.filter((p) => p.id === "sample-import")).toHaveLength(1);
    expect(state.posts.find((p) => p.id === "sample-import")?.comments).toHaveLength(1);
  });
});
describe("direct messaging", () => {
  it("requests, accepts and exchanges replies between student and alumni", () => {
    const id = act(student, {
      type: "direct.request",
      targetId: alumni,
      body: "진로를 질문하고 싶어요",
    });
    expect(() =>
      act(student, { type: "message.send", conversationId: id, body: "두 번째" }),
    ).toThrow("수락");
    act(alumni, { type: "direct.decide", conversationId: id, accept: true });
    act(alumni, { type: "message.send", conversationId: id, body: "반가워요" });
    act(student, { type: "message.send", conversationId: id, body: "감사합니다" });
    expect(state.conversations.find((c) => c.id === id)?.messages).toHaveLength(3);
  });
  it("opens the same conversation for the reverse pair", () => {
    const id = act(student, { type: "direct.request", targetId: alumni, body: "첫 요청" });
    expect(act(alumni, { type: "direct.request", targetId: student, body: "같은 대화" })).toBe(id);
    expect(state.conversations.filter((c) => c.kind === "direct")).toHaveLength(1);
  });
  it("handles rejection without repeated requests", () => {
    const id = act(student, { type: "direct.request", targetId: alumni, body: "첫 요청" });
    act(alumni, { type: "direct.decide", conversationId: id, accept: false });
    expect(() => act(student, { type: "direct.request", targetId: alumni, body: "반복" })).toThrow(
      "거절",
    );
  });
  it("respects message settings and blocking", () => {
    act(alumni, {
      type: "profile.save",
      name: "모아선배",
      bio: "소개",
      interests: "진로",
      acceptMessages: false,
    });
    expect(() => act(student, { type: "direct.request", targetId: alumni, body: "요청" })).toThrow(
      "요청할 수 없어요",
    );
    act(alumni, {
      type: "profile.save",
      name: "모아선배",
      bio: "소개",
      interests: "진로",
      acceptMessages: true,
    });
    const id = act(student, { type: "direct.request", targetId: alumni, body: "요청" });
    act(alumni, { type: "direct.decide", conversationId: id, accept: true });
    act(student, { type: "block.toggle", targetId: alumni });
    expect(() => act(alumni, { type: "message.send", conversationId: id, body: "전송" })).toThrow(
      "차단",
    );
    act(student, { type: "block.toggle", targetId: alumni });
    act(alumni, { type: "message.send", conversationId: id, body: "차단 해제 후" });
  });
  it("records only a chosen message in a report", () => {
    const id = act(student, { type: "direct.request", targetId: alumni, body: "신고할 예시" });
    const messageId = state.conversations.find((c) => c.id === id)!.messages[0].id;
    act(alumni, {
      type: "case.create",
      kind: "report",
      conversationId: id,
      messageId,
      body: "확인해주세요",
    });
    expect(state.cases[0].messageId).toBe(messageId);
    expect(() =>
      act(third, { type: "message.send", conversationId: id, body: "참여하지 않은 대화" }),
    ).toThrow("참여한 대화");
  });
});
describe("room lifecycle", () => {
  const create = () =>
    act(student, {
      type: "room.save",
      title: "면접 준비 모임",
      body: "매주 같이 준비해요",
      capacity: 2,
      topic: "department",
      visibility: "public",
      joinPolicy: "approval",
    });
  it("requests approval, approves and enforces capacity", () => {
    const id = create();
    act(alumni, { type: "room.join", conversationId: id });
    expect(state.conversations.find((c) => c.id === id)?.pending).toContain(alumni);
    act(student, { type: "room.approve", conversationId: id, targetId: alumni, accept: true });
    expect(() => act(third, { type: "room.join", conversationId: id })).toThrow("정원");
  });
  it("supports cancelling a pending join request", () => {
    const id = create();
    act(alumni, { type: "room.join", conversationId: id });
    act(alumni, { type: "room.cancel", conversationId: id });
    expect(state.conversations.find((c) => c.id === id)?.pending).not.toContain(alumni);
  });
  it("lets invited users accept invite-only rooms", () => {
    const id = act(student, {
      type: "room.save",
      title: "초대 방",
      body: "초대만 받아요",
      capacity: 3,
      topic: "department",
      visibility: "invite",
      joinPolicy: "approval",
    });
    expect(() => act(alumni, { type: "room.join", conversationId: id })).toThrow("참여할 수 없는");
    act(student, { type: "room.invite", conversationId: id, targetId: alumni });
    act(alumni, { type: "room.join", conversationId: id });
    expect(state.conversations.find((c) => c.id === id)?.members).toContain(alumni);
  });
  it("records the point of joining for history visibility", () => {
    const id = create();
    act(alumni, { type: "room.join", conversationId: id });
    act(student, { type: "room.approve", conversationId: id, targetId: alumni, accept: true });
    expect(state.conversations.find((c) => c.id === id)?.joinedAt[alumni]).toBeTruthy();
  });
  it("requires transfer before the owner leaves", () => {
    const id = create();
    act(alumni, { type: "room.join", conversationId: id });
    act(student, { type: "room.approve", conversationId: id, targetId: alumni, accept: true });
    expect(() => act(student, { type: "room.leave", conversationId: id })).toThrow("방장을 넘긴");
    act(student, { type: "room.transfer", conversationId: id, targetId: alumni });
    act(student, { type: "room.leave", conversationId: id });
    expect(state.conversations.find((c) => c.id === id)?.ownerId).toBe(alumni);
  });
  it("removes a participant and prevents re-entry", () => {
    const id = create();
    act(alumni, { type: "room.join", conversationId: id });
    act(student, { type: "room.approve", conversationId: id, targetId: alumni, accept: true });
    act(student, { type: "room.remove", conversationId: id, targetId: alumni });
    expect(() => act(alumni, { type: "room.join", conversationId: id })).toThrow("재참여");
  });
  it("ends a room without discarding its history", () => {
    const id = create();
    act(student, { type: "message.send", conversationId: id, body: "첫 대화" });
    act(student, { type: "room.close", conversationId: id });
    expect(() =>
      act(student, { type: "message.send", conversationId: id, body: "종료 후" }),
    ).toThrow("열려 있는");
    expect(state.conversations.find((c) => c.id === id)?.messages).toHaveLength(1);
  });
  it("toggles unread-count display for a room", () => {
    const id = create();
    act(student, { type: "room.mute", conversationId: id });
    expect(state.conversations.find((c) => c.id === id)?.muted).toContain(student);
    act(student, { type: "room.mute", conversationId: id });
    expect(state.conversations.find((c) => c.id === id)?.muted).not.toContain(student);
  });
  it("links an owned room to a new post", () => {
    const room = create();
    const id = act(student, { type: "post.save", input: { ...postInput, roomId: room } });
    expect(state.conversations.find((c) => c.id === room)?.postId).toBe(id);
  });
});
describe("operator and personal activity", () => {
  it("keeps correction requests separate from reports and notifies outcomes", () => {
    const id = act(student, {
      type: "case.create",
      kind: "correction",
      postId: "scholarship-local",
      body: "마감일을 확인해주세요",
    });
    expect(state.cases[0].kind).toBe("correction");
    act(operator, {
      type: "case.resolve",
      caseId: id,
      status: "resolved",
      resolution: "내용을 확인했어요",
      hidePost: true,
    });
    expect(state.posts.find((p) => p.id === "scholarship-local")?.hidden).toBe(true);
    act(operator, {
      type: "case.resolve",
      caseId: id,
      status: "resolved",
      resolution: "복구했어요",
      hidePost: false,
    });
    expect(state.posts.find((p) => p.id === "scholarship-local")?.hidden).toBe(false);
    expect(state.notifications.some((n) => n.accountId === student)).toBe(true);
  });
  it("does not hide a post merely because it is reported", () => {
    act(student, {
      type: "case.create",
      kind: "report",
      postId: "scholarship-local",
      body: "확인 요청",
    });
    expect(state.posts.find((p) => p.id === "scholarship-local")?.hidden).not.toBe(true);
  });
  it("edits a notice from the operator view", () => {
    act(operator, {
      type: "notice.save",
      postId: "notice-welcome",
      title: "수정한 공지사항",
      body: "바뀐 내용을 안내해요",
    });
    expect(state.posts.find((p) => p.id === "notice-welcome")?.body).toEqual([
      "바뀐 내용을 안내해요",
    ]);
  });
  it("updates a public name consistently across authored content", () => {
    act(student, {
      type: "profile.save",
      name: "새로운이름",
      bio: "소개",
      interests: "전공",
      acceptMessages: true,
    });
    expect(state.posts.find((p) => p.id === "course-guide")?.author).toBe("새로운이름");
  });
  it("supports member and comment reports separately", () => {
    act(student, { type: "case.create", kind: "report", memberId: alumni, body: "회원 신고" });
    act(student, {
      type: "case.create",
      kind: "report",
      postId: "intern-experience",
      commentId: "c1",
      body: "댓글 신고",
    });
    expect(state.cases[0].commentId).toBe("c1");
    expect(state.cases[1].memberId).toBe(alumni);
  });
  it("creates site notices from the operator view", () => {
    const id = act(operator, {
      type: "notice.save",
      title: "새 공지사항",
      body: "이용을 안내해요",
    });
    expect(state.posts.find((p) => p.id === id)?.notice).toBe(true);
    expect(() => act(student, { type: "notice.save", title: "공지", body: "내용" })).toThrow(
      "운영자",
    );
  });
});
