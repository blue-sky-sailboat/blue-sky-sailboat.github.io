import type { Post, BoardId } from "./content";
export type Account = {
  id: string;
  name: string;
  role: "student" | "alumni" | "operator";
  bio: string;
  interests: string;
  acceptMessages: boolean;
};
export type Message = { id: string; senderId: string; body: string; date: string };
export type Conversation = {
  id: string;
  kind: "direct" | "room";
  title: string;
  description?: string;
  ownerId: string;
  members: string[];
  pending: string[];
  invited: string[];
  requesterId?: string;
  state: "requested" | "accepted" | "declined" | "closed";
  messages: Message[];
  topic?: BoardId;
  capacity: number;
  visibility: "public" | "invite";
  joinPolicy: "open" | "approval";
  postId?: string;
  banned: string[];
  muted: string[];
  joinedAt: Record<string, string>;
  readAt: Record<string, string>;
};
export type Case = {
  id: string;
  kind: "report" | "correction";
  postId?: string;
  commentId?: string;
  memberId?: string;
  conversationId?: string;
  messageId?: string;
  body: string;
  actorId: string;
  status: "pending" | "resolved" | "dismissed";
  date: string;
  resolution?: string;
};
export type Activity = {
  id: string;
  accountId: string;
  title: string;
  href: string;
  date: string;
  read: boolean;
};
export type CommunityState = {
  version: 1;
  posts: Post[];
  accounts: Account[];
  recommendations: Record<string, string[]>;
  conversations: Conversation[];
  blocks: { from: string; to: string }[];
  cases: Case[];
  notifications: Activity[];
  importRuns: { id: string; date: string; status: string }[];
};
export type PostInput = {
  board: BoardId;
  category: string;
  title: string;
  body: string;
  postType?: string;
  sourceUrl?: string;
  details?: Record<string, string>;
  relatedIds?: string[];
  roomId?: string;
  grade?: string[];
  income?: string[];
  status?: "open" | "closed" | "unknown";
  deadline?: string;
  conditions?: { label: string; value: string }[];
};
export type Command =
  | { type: "post.save"; postId?: string; input: PostInput }
  | { type: "post.delete" | "post.recommend"; postId: string }
  | { type: "comment.add"; postId: string; body: string; parentId?: string }
  | { type: "comment.delete" | "comment.recommend"; postId: string; commentId: string }
  | { type: "direct.request"; targetId: string; body: string; postId?: string }
  | { type: "direct.decide"; conversationId: string; accept: boolean }
  | { type: "message.send"; conversationId: string; body: string }
  | {
      type:
        | "conversation.read"
        | "room.join"
        | "room.leave"
        | "room.close"
        | "room.cancel"
        | "room.mute";
      conversationId: string;
    }
  | {
      type: "room.save";
      conversationId?: string;
      title: string;
      body: string;
      capacity: number;
      visibility: "public" | "invite";
      joinPolicy: "open" | "approval";
      topic: BoardId;
      postId?: string;
    }
  | { type: "room.approve"; conversationId: string; targetId: string; accept: boolean }
  | {
      type: "room.invite" | "room.transfer" | "room.remove";
      conversationId: string;
      targetId: string;
    }
  | { type: "block.toggle"; targetId: string }
  | { type: "profile.save"; name: string; bio: string; interests: string; acceptMessages: boolean }
  | {
      type: "case.create";
      kind: "report" | "correction";
      body: string;
      postId?: string;
      commentId?: string;
      memberId?: string;
      conversationId?: string;
      messageId?: string;
    }
  | {
      type: "case.resolve";
      caseId: string;
      status: "resolved" | "dismissed";
      resolution: string;
      hidePost?: boolean;
    }
  | { type: "notice.save"; postId?: string; title: string; body: string }
  | { type: "notifications.read" | "import.simulate" };
