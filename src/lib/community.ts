import { z } from "zod";
import { demoPosts } from "@/fixtures/posts";
import { boards } from "@/lib/boards";
import type { Account, CommunityState, Command } from "@/types/community";
const text = z
  .string()
  .trim()
  .min(1, "내용을 입력해주세요.")
  .max(10000, "10,000자 이내로 작성해주세요.");
const title = z
  .string()
  .trim()
  .min(2, "제목은 두 글자 이상 입력해주세요.")
  .max(100, "제목은 100자 이내로 입력해주세요.");
export const accounts: Account[] = [
  {
    id: "step-by-step",
    name: "차근차근",
    role: "student",
    bio: "전공 공부와 진로를 차근차근 준비하고 있어요.",
    interests: "데이터 분석, 취업 준비",
    acceptMessages: true,
  },
  {
    id: "moa-senior",
    name: "모아선배",
    role: "alumni",
    bio: "먼저 겪은 경험을 함께 나누고 싶어요.",
    interests: "SCM, 대학원",
    acceptMessages: true,
  },
  {
    id: "together",
    name: "함께하는분석",
    role: "student",
    bio: "함께 공부하고 프로젝트 할 동료를 찾아요.",
    interests: "SQL, 프로젝트",
    acceptMessages: true,
  },
  {
    id: "operator",
    name: "운영자",
    role: "operator",
    bio: "커뮤니티 이용을 돕습니다.",
    interests: "커뮤니티 운영",
    acceptMessages: true,
  },
];
export const roleName = (role: Account["role"]) =>
  role === "student" ? "재학생" : role === "alumni" ? "졸업생" : "운영자";
export function initialState(): CommunityState {
  return {
    version: 1,
    posts: structuredClone(demoPosts).map((p) => ({
      ...p,
      comments: p.comments.map((c) => ({
        ...c,
        authorId: accounts.find((a) => a.name === c.author)?.id,
        recommendations: 0,
      })),
    })),
    accounts: structuredClone(accounts),
    recommendations: {},
    blocks: [],
    cases: [],
    notifications: [],
    importRuns: [],
    conversations: [
      {
        id: "room-sql",
        kind: "room",
        title: "SQL 함께 공부해요",
        description: "매주 목표를 정하고 SQL 문제를 함께 풀어요.",
        ownerId: "together",
        members: ["together"],
        pending: [],
        invited: [],
        state: "accepted",
        messages: [
          {
            id: "welcome",
            senderId: "together",
            body: "이번 주에는 기본 SELECT 문부터 함께 정리해볼까요? 이 대화는 미리보기 예시입니다.",
            date: "2026-10-17T09:00:00+09:00",
          },
        ],
        topic: "activities",
        capacity: 6,
        visibility: "public",
        joinPolicy: "approval",
        postId: "sql-study",
        banned: [],
        muted: [],
        joinedAt: {},
        readAt: {},
      },
    ],
  };
}
export function execute(
  state: CommunityState,
  actorId: string | null,
  command: Command,
  meta: { id: string; now: string },
) {
  const s = structuredClone(state),
    actor = s.accounts.find((a) => a.id === actorId);
  if (!actor) throw new Error("임시계정을 먼저 선택해주세요.");
  let resultId = meta.id;
  const notify = (accountId: string, label: string, href: string) => {
    if (accountId !== actor.id)
      s.notifications.push({
        id: `${meta.id}-${s.notifications.length}`,
        accountId,
        title: label,
        href,
        date: meta.now,
        read: false,
      });
  };
  const blocked = (other: string) =>
    s.blocks.some(
      (b) => (b.from === actor.id && b.to === other) || (b.to === actor.id && b.from === other),
    );
  const post = (id: string) => {
    const p = s.posts.find((p) => p.id === id && !p.hidden);
    if (!p) throw new Error("글을 찾을 수 없어요.");
    return p;
  };
  const conversation = (id: string) => {
    const c = s.conversations.find((c) => c.id === id);
    if (!c) throw new Error("대화를 찾을 수 없어요.");
    return c;
  };
  const owner = (id: string) => {
    const c = conversation(id);
    if (c.kind !== "room" || c.ownerId !== actor.id) throw new Error("방장만 변경할 수 있어요.");
    return c;
  };
  const member = (id: string) => {
    const c = conversation(id);
    if (!c.members.includes(actor.id)) throw new Error("참여한 대화에서만 이용할 수 있어요.");
    return c;
  };
  switch (command.type) {
    case "post.save": {
      const input = { ...command.input },
        board = boards.find((b) => b.id === input.board);
      if (!board || !(board.categories as readonly string[]).includes(input.category))
        throw new Error("게시판과 글 분류를 선택해주세요.");
      const t = title.parse(input.title),
        body = text.parse(input.body);
      if (input.sourceUrl) {
        let url: URL;
        try {
          url = new URL(input.sourceUrl);
        } catch {
          throw new Error("원문 주소를 확인해주세요.");
        }
        if (!["https:", "http:"].includes(url.protocol))
          throw new Error("http 또는 https 원문 주소를 입력해주세요.");
        const duplicate = s.posts.find(
          (p) => p.id !== command.postId && !p.hidden && p.sourceUrl === url.href,
        );
        if (duplicate)
          throw new Error("같은 원문의 글이 이미 있어요. 아래 기존 글을 확인해주세요.");
        input.sourceUrl = url.href;
      }
      if (command.postId) {
        s.conversations
          .filter(
            (c) => c.ownerId === actor.id && c.postId === command.postId && c.id !== input.roomId,
          )
          .forEach((c) => {
            c.postId = undefined;
          });
      }
      if (input.roomId) {
        const room = owner(input.roomId);
        if (room.state === "closed") throw new Error("종료된 방은 연결할 수 없어요.");
        room.postId = command.postId ?? meta.id;
      }
      if (
        input.board === "scholarships" &&
        input.category === "장학 공고" &&
        (!input.grade?.length || !input.income?.length)
      )
        throw new Error("장학 공고는 대상 학년과 소득 조건을 입력해주세요.");
      if (input.deadline && !/^\d{4}-\d{2}-\d{2}$/.test(input.deadline))
        throw new Error("신청 마감일을 확인해주세요.");
      if (command.postId) {
        const p = post(command.postId);
        if (p.authorId !== actor.id || p.origin === "collected" || p.notice)
          throw new Error("직접 작성한 글만 수정할 수 있어요.");
        Object.assign(p, input, {
          title: t,
          body: body.split(/\n\s*\n/),
          excerpt: body.slice(0, 120),
        });
        resultId = p.id;
      } else
        s.posts.unshift({
          ...input,
          id: meta.id,
          title: t,
          body: body.split(/\n\s*\n/),
          excerpt: body.slice(0, 120),
          author: actor.name,
          authorId: actor.id,
          authorRole: roleName(actor.role),
          origin: "member",
          date: meta.now,
          recommendations: 0,
          comments: [],
        });
      break;
    }
    case "post.delete": {
      const p = post(command.postId);
      if (p.authorId !== actor.id) throw new Error("내 글만 삭제할 수 있어요.");
      p.hidden = true;
      break;
    }
    case "post.recommend": {
      const p = post(command.postId);
      if (p.authorId === actor.id || p.notice)
        throw new Error("자신의 글과 공지는 추천할 수 없어요.");
      const old = s.recommendations[p.id] ?? [],
        has = old.includes(actor.id);
      s.recommendations[p.id] = has ? old.filter((id) => id !== actor.id) : [...old, actor.id];
      p.recommendations += has ? -1 : 1;
      break;
    }
    case "comment.add": {
      const p = post(command.postId);
      if (p.notice) throw new Error("공지에는 댓글을 작성할 수 없어요.");
      if (command.parentId && !p.comments.some((c) => c.id === command.parentId))
        throw new Error("답글을 남길 댓글을 찾을 수 없어요.");
      p.comments.push({
        id: meta.id,
        author: actor.name,
        authorId: actor.id,
        role: roleName(actor.role),
        body: text.parse(command.body),
        date: meta.now,
        parentId: command.parentId,
        recommendations: 0,
      });
      if (p.authorId) notify(p.authorId, "내 글에 새 댓글이 달렸어요.", `/posts/${p.id}#comments`);
      break;
    }
    case "comment.delete": {
      const p = post(command.postId),
        c = p.comments.find((c) => c.id === command.commentId);
      if (!c || c.authorId !== actor.id) throw new Error("내 댓글만 삭제할 수 있어요.");
      c.body = "작성자가 삭제한 댓글입니다.";
      c.deleted = true;
      break;
    }
    case "comment.recommend": {
      const p = post(command.postId),
        c = p.comments.find((c) => c.id === command.commentId);
      if (!c || c.deleted || c.authorId === actor.id)
        throw new Error("이 댓글에는 추천할 수 없어요.");
      const key = `comment:${c.id}`,
        old = s.recommendations[key] ?? [],
        has = old.includes(actor.id);
      s.recommendations[key] = has ? old.filter((id) => id !== actor.id) : [...old, actor.id];
      c.recommendations = (c.recommendations ?? 0) + (has ? -1 : 1);
      break;
    }
    case "direct.request": {
      const target = s.accounts.find((a) => a.id === command.targetId);
      if (!target || target.id === actor.id) throw new Error("대화 상대를 확인해주세요.");
      if (blocked(target.id) || !target.acceptMessages)
        throw new Error("현재 이 회원에게 대화를 요청할 수 없어요.");
      const existing = s.conversations.find(
        (c) => c.kind === "direct" && c.members.includes(actor.id) && c.members.includes(target.id),
      );
      if (existing) {
        if (existing.state === "declined")
          throw new Error("거절된 대화에는 다시 요청할 수 없어요.");
        resultId = existing.id;
        break;
      }
      s.conversations.unshift({
        id: meta.id,
        kind: "direct",
        title: "개인 대화",
        ownerId: actor.id,
        requesterId: actor.id,
        members: [actor.id, target.id],
        pending: [],
        invited: [],
        state: "requested",
        messages: [
          {
            id: `${meta.id}-first`,
            senderId: actor.id,
            body: text.parse(command.body),
            date: meta.now,
          },
        ],
        capacity: 2,
        visibility: "invite",
        joinPolicy: "approval",
        postId: command.postId,
        banned: [],
        muted: [],
        joinedAt: {},
        readAt: { [actor.id]: meta.now },
      });
      notify(target.id, `${actor.name}님이 대화를 요청했어요.`, `/messages/direct/${meta.id}`);
      break;
    }
    case "direct.decide": {
      const c = member(command.conversationId);
      if (
        c.kind !== "direct" ||
        c.requesterId === actor.id ||
        c.state !== "requested" ||
        (command.accept && c.members.some(blocked))
      )
        throw new Error("처리할 대화 요청이 없어요.");
      c.state = command.accept ? "accepted" : "declined";
      if (c.requesterId)
        notify(
          c.requesterId,
          command.accept ? "대화 요청이 수락되었어요." : "대화 요청이 거절되었어요.",
          `/messages/direct/${c.id}`,
        );
      break;
    }
    case "message.send": {
      const c = member(command.conversationId);
      if (c.state !== "accepted") throw new Error("수락되고 열려 있는 대화에만 보낼 수 있어요.");
      if (c.kind === "direct" && c.members.some(blocked))
        throw new Error("차단 상태에서는 메시지를 보낼 수 없어요.");
      c.messages.push({
        id: meta.id,
        senderId: actor.id,
        body: text.parse(command.body),
        date: meta.now,
      });
      c.readAt[actor.id] = meta.now;
      break;
    }
    case "conversation.read": {
      member(command.conversationId).readAt[actor.id] = meta.now;
      break;
    }
    case "room.save": {
      const capacity = z
          .number()
          .int("정원은 정수로 입력해주세요.")
          .min(2, "정원은 2명 이상이어야 해요.")
          .max(100, "정원은 100명까지 설정할 수 있어요.")
          .parse(command.capacity),
        t = title.parse(command.title),
        body = text.parse(command.body);
      if (!boards.some((b) => b.id === command.topic)) throw new Error("방 주제를 선택해주세요.");
      if (command.conversationId) {
        const c = owner(command.conversationId);
        if (capacity < c.members.length)
          throw new Error("현재 참여자 수보다 정원을 줄일 수 없어요.");
        Object.assign(c, {
          title: t,
          description: body,
          capacity,
          visibility: command.visibility,
          joinPolicy: command.joinPolicy,
          topic: command.topic,
          postId: command.postId,
        });
        resultId = c.id;
      } else
        s.conversations.unshift({
          id: meta.id,
          kind: "room",
          title: t,
          description: body,
          ownerId: actor.id,
          members: [actor.id],
          pending: [],
          invited: [],
          state: "accepted",
          messages: [],
          capacity,
          visibility: command.visibility,
          joinPolicy: command.joinPolicy,
          topic: command.topic,
          postId: command.postId,
          banned: [],
          muted: [],
          joinedAt: {},
          readAt: {},
        });
      break;
    }
    case "room.join": {
      const c = conversation(command.conversationId);
      if (
        c.kind !== "room" ||
        c.state === "closed" ||
        (c.visibility === "invite" && !c.invited.includes(actor.id))
      )
        throw new Error("참여할 수 없는 방이에요.");
      if (c.members.includes(actor.id)) {
        resultId = c.id;
        break;
      }
      if (c.pending.includes(actor.id)) throw new Error("참여 요청을 기다리고 있어요.");
      if (blocked(c.ownerId)) throw new Error("차단 관계인 회원의 방에는 참여할 수 없어요.");
      if (c.banned.includes(actor.id)) throw new Error("이 방은 재참여가 제한되어 있어요.");
      if (c.members.length >= c.capacity) throw new Error("방의 정원이 찼어요.");
      if (c.joinPolicy === "approval" && !c.invited.includes(actor.id)) {
        c.pending.push(actor.id);
        notify(c.ownerId, `${actor.name}님이 방 참여를 요청했어요.`, `/rooms/${c.id}/settings`);
      } else {
        c.members.push(actor.id);
        c.joinedAt[actor.id] = meta.now;
        c.invited = c.invited.filter((id) => id !== actor.id);
      }
      resultId = c.id;
      break;
    }
    case "room.approve": {
      const c = owner(command.conversationId);
      if (c.state === "closed" || !c.pending.includes(command.targetId))
        throw new Error("처리할 참여 요청이 없어요.");
      if (command.accept && c.members.length >= c.capacity) throw new Error("방의 정원이 찼어요.");
      if (command.accept && blocked(command.targetId))
        throw new Error("차단 관계인 회원의 요청을 수락할 수 없어요.");
      c.pending = c.pending.filter((id) => id !== command.targetId);
      if (command.accept) {
        c.members.push(command.targetId);
        c.joinedAt[command.targetId] = meta.now;
      }
      notify(
        command.targetId,
        command.accept ? "채팅방 참여가 승인되었어요." : "채팅방 참여 요청이 거절되었어요.",
        `/rooms/${c.id}`,
      );
      break;
    }
    case "room.invite": {
      const c = owner(command.conversationId);
      if (
        c.state === "closed" ||
        blocked(command.targetId) ||
        c.members.includes(command.targetId) ||
        !s.accounts.some((a) => a.id === command.targetId)
      )
        throw new Error("이 회원은 초대할 수 없어요.");
      if (c.members.length >= c.capacity) throw new Error("방의 정원이 찼어요.");
      c.invited = [...new Set([...c.invited, command.targetId])];
      notify(command.targetId, `${c.title} 방에 초대되었어요.`, `/rooms/${c.id}`);
      break;
    }
    case "room.leave": {
      const c = member(command.conversationId);
      if (c.kind !== "room") throw new Error("채팅방에서만 나갈 수 있어요.");
      if (c.ownerId === actor.id && c.members.length > 1)
        throw new Error("다른 참여자에게 방장을 넘긴 뒤 나가주세요.");
      c.members = c.members.filter((id) => id !== actor.id);
      if (!c.members.length) c.state = "closed";
      break;
    }
    case "room.cancel": {
      const c = conversation(command.conversationId);
      c.pending = c.pending.filter((id) => id !== actor.id);
      break;
    }
    case "room.mute": {
      const c = member(command.conversationId);
      c.muted = c.muted.includes(actor.id)
        ? c.muted.filter((id) => id !== actor.id)
        : [...c.muted, actor.id];
      break;
    }
    case "room.remove": {
      const c = owner(command.conversationId);
      if (command.targetId === actor.id || !c.members.includes(command.targetId))
        throw new Error("내보낼 참여자를 확인해주세요.");
      c.members = c.members.filter((id) => id !== command.targetId);
      c.banned.push(command.targetId);
      notify(command.targetId, "채팅방 참여가 종료되었어요.", "/messages");
      break;
    }
    case "room.close":
      owner(command.conversationId).state = "closed";
      break;
    case "room.transfer": {
      const c = owner(command.conversationId);
      if (!c.members.includes(command.targetId) || command.targetId === actor.id)
        throw new Error("다른 참여자를 선택해주세요.");
      c.ownerId = command.targetId;
      break;
    }
    case "block.toggle": {
      if (command.targetId === actor.id) throw new Error("자신은 차단할 수 없어요.");
      const has = s.blocks.some((b) => b.from === actor.id && b.to === command.targetId);
      s.blocks = s.blocks.filter((b) => !(b.from === actor.id && b.to === command.targetId));
      if (!has) s.blocks.push({ from: actor.id, to: command.targetId });
      break;
    }
    case "profile.save":
      actor.name = z
        .string()
        .trim()
        .min(2, "이름은 두 글자 이상 입력해주세요.")
        .max(20, "이름은 20자 이내로 입력해주세요.")
        .parse(command.name);
      actor.bio = z.string().max(500).parse(command.bio);
      actor.interests = z.string().max(100).parse(command.interests);
      actor.acceptMessages = command.acceptMessages;
      s.posts.forEach((p) => {
        if (p.authorId === actor.id) p.author = actor.name;
        p.comments.forEach((c) => {
          if (c.authorId === actor.id) c.author = actor.name;
        });
      });
      break;
    case "case.create": {
      if (command.postId) {
        const p = post(command.postId);
        if (command.commentId && !p.comments.some((c) => c.id === command.commentId))
          throw new Error("댓글을 찾을 수 없어요.");
      }
      if (command.memberId && !s.accounts.some((a) => a.id === command.memberId))
        throw new Error("회원을 찾을 수 없어요.");
      if (command.conversationId) {
        const c = member(command.conversationId);
        if (!command.messageId || !c.messages.some((m) => m.id === command.messageId))
          throw new Error("신고할 메시지를 선택해주세요.");
      }
      if (!command.postId && !command.conversationId && !command.memberId)
        throw new Error("대상을 선택해주세요.");
      s.cases.unshift({
        ...command,
        id: meta.id,
        actorId: actor.id,
        body: text.parse(command.body),
        date: meta.now,
        status: "pending",
      });
      break;
    }
    case "case.resolve": {
      if (actor.role !== "operator") throw new Error("운영자 계정으로 확인해주세요.");
      const item = s.cases.find((c) => c.id === command.caseId);
      if (!item) throw new Error("요청을 찾을 수 없어요.");
      item.status = command.status;
      item.resolution = text.parse(command.resolution);
      if (item.postId && command.hidePost !== undefined) {
        const p = s.posts.find((p) => p.id === item.postId);
        if (p) p.hidden = command.hidePost;
      }
      notify(item.actorId, "제출한 요청의 처리 결과가 도착했어요.", "/me?tab=requests");
      break;
    }
    case "notice.save": {
      if (actor.role !== "operator") throw new Error("운영자 계정으로 확인해주세요.");
      if (command.postId) {
        const p = post(command.postId);
        if (!p.notice) throw new Error("공지를 선택해주세요.");
        p.title = title.parse(command.title);
        p.body = text.parse(command.body).split(/\n\s*\n/);
        p.excerpt = command.body.slice(0, 120);
        resultId = p.id;
        break;
      }
      s.posts.unshift({
        id: meta.id,
        board: "department",
        category: "이용 안내",
        title: title.parse(command.title),
        excerpt: command.body.slice(0, 120),
        body: text.parse(command.body).split(/\n\s*\n/),
        author: actor.name,
        authorId: actor.id,
        authorRole: "운영자",
        origin: "member",
        date: meta.now,
        recommendations: 0,
        comments: [],
        notice: true,
      });
      break;
    }
    case "notifications.read":
      s.notifications
        .filter((n) => n.accountId === actor.id)
        .forEach((n) => {
          n.read = true;
        });
      break;
    case "import.simulate": {
      if (actor.role !== "operator") throw new Error("운영자 계정으로 확인해주세요.");
      const old = s.posts.find((p) => p.id === "sample-import");
      if (old) old.date = meta.now;
      else
        s.posts.unshift({
          ...structuredClone(demoPosts.find((p) => p.id === "scholarship-local")!),
          id: "sample-import",
          title: "자동 수집 흐름을 확인하는 예시 공고",
          date: meta.now,
          recommendations: 0,
          comments: [],
        });
      s.importRuns.unshift({
        id: meta.id,
        date: meta.now,
        status: old
          ? "기존 예시 갱신 · 중복 생성 없음"
          : "예시 공고 1건 추가 · 외부 사이트 접근 없음",
      });
      break;
    }
  }
  return { state: s, id: resultId };
}
export function errorText(error: unknown) {
  return error instanceof z.ZodError
    ? error.issues[0].message
    : error instanceof Error
      ? error.message
      : "처리하지 못했어요. 입력을 확인해주세요.";
}
