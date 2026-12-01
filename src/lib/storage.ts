import { z } from "zod";
import { initialState } from "./community";
import type { CommunityState } from "@/types/community";
const string = z.string();
const comment = z
  .object({ id: string, author: string, role: string, body: string, date: string })
  .passthrough();
const post = z
  .object({
    id: string,
    board: z.enum(["department", "scholarships", "activities", "graduate"]),
    category: string,
    title: string,
    excerpt: string,
    body: z.array(string),
    author: string,
    authorRole: string,
    origin: z.enum(["member", "collected"]),
    date: string,
    recommendations: z.number(),
    comments: z.array(comment),
  })
  .passthrough();
const message = z
  .object({ id: string, senderId: string, body: string, date: string })
  .passthrough();
const conversation = z
  .object({
    id: string,
    kind: z.enum(["direct", "room"]),
    title: string,
    ownerId: string,
    members: z.array(string),
    pending: z.array(string),
    invited: z.array(string).default([]),
    banned: z.array(string).default([]),
    muted: z.array(string).default([]),
    joinedAt: z.record(string, string).default({}),
    readAt: z.record(string, string).default({}),
    state: z.enum(["requested", "accepted", "declined", "closed"]),
    messages: z.array(message),
    capacity: z.number(),
    visibility: z.enum(["public", "invite"]),
    joinPolicy: z.enum(["open", "approval"]),
  })
  .passthrough();
const schema = z.object({
  version: z.literal(1),
  posts: z.array(post),
  accounts: z.array(
    z.object({
      id: string,
      name: string,
      role: z.enum(["student", "alumni", "operator"]),
      bio: string,
      interests: string,
      acceptMessages: z.boolean(),
    }),
  ),
  recommendations: z.record(string, z.array(string)),
  conversations: z.array(conversation),
  blocks: z.array(z.object({ from: string, to: string })),
  cases: z.array(
    z
      .object({
        id: string,
        kind: z.enum(["report", "correction"]),
        body: string,
        actorId: string,
        status: z.enum(["pending", "resolved", "dismissed"]),
        date: string,
      })
      .passthrough(),
  ),
  notifications: z.array(
    z.object({
      id: string,
      accountId: string,
      title: string,
      href: string,
      date: string,
      read: z.boolean(),
    }),
  ),
  importRuns: z.array(z.object({ id: string, date: string, status: string })),
});
export function restoreState(raw: string): CommunityState {
  const parsed = schema.parse(JSON.parse(raw));
  return { ...initialState(), ...parsed } as CommunityState;
}
