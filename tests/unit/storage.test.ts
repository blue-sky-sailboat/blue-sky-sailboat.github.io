import { describe, it, expect } from "vitest";
import { initialState } from "@/lib/community";
import { restoreState } from "@/lib/storage";
import { orderComments } from "@/lib/content";
describe("saved prototype content", () => {
  it("restores accounts, posts and rooms after a reload", () => {
    const s = initialState();
    expect(restoreState(JSON.stringify(s))).toEqual(s);
  });
  it("adds defaults to older saved room records", () => {
    const s = initialState();
    const c = s.conversations[0] as unknown as Record<string, unknown>;
    delete c.banned;
    delete c.muted;
    expect(restoreState(JSON.stringify(s)).conversations[0].banned).toEqual([]);
  });
  it("rejects malformed storage so it can be recovered", () => {
    expect(() => restoreState('{"version":1,"posts":[{}]}')).toThrow();
    expect(() => restoreState("not JSON")).toThrow();
  });
  it("keeps a reply next to its parent when sorting recommendations", () => {
    const base = { author: "회원", role: "재학생", body: "댓글", date: "2026-10-17T00:00:00Z" };
    const result = orderComments(
      [
        { ...base, id: "a", recommendations: 1 },
        { ...base, id: "b", recommendations: 5 },
        { ...base, id: "reply", parentId: "a", recommendations: 10 },
      ],
      "recommended",
    );
    expect(result.map((c) => c.id)).toEqual(["b", "a", "reply"]);
  });
});
