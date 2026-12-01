import { describe, it, expect } from "vitest";
import { demoPosts } from "@/fixtures/posts";
import { filterPosts, paginate, queryHref, parseQuery, safeNext, shortDate } from "@/lib/content";
import { fieldsFor, toConditions } from "@/lib/post-fields";
describe("finding public information", () => {
  it("excludes notices and hidden posts", () => {
    expect(filterPosts(demoPosts, {}).some((p) => p.notice)).toBe(false);
    expect(
      filterPosts(
        demoPosts.map((p) => ({ ...p, hidden: true })),
        {},
      ),
    ).toHaveLength(0);
  });
  it("filters scholarship grade, income and recruitment status together", () => {
    const r = filterPosts(demoPosts, { grade: "2", income: "4", status: "open" }, "scholarships");
    expect(r.map((p) => p.id)).toEqual(
      expect.arrayContaining(["scholarship-local", "scholarship-future"]),
    );
  });
  it("includes unrestricted income opportunities without claiming eligibility", () => {
    expect(filterPosts(demoPosts, { income: "10" }, "scholarships").map((p) => p.id)).toContain(
      "scholarship-future",
    );
  });
  it("finds text across title and body", () => {
    expect(filterPosts(demoPosts, { q: "SCM" }).some((p) => p.id === "intern-experience")).toBe(
      true,
    );
  });
  it("handles missing results and invalid pages", () => {
    expect(filterPosts(demoPosts, { q: "일치하지않는문구123" })).toHaveLength(0);
    expect(paginate([1, 2], "999").page).toBe(1);
    expect(paginate([1, 2], "-5").page).toBe(1);
    expect(paginate([], "NaN").page).toBe(1);
  });
  it("preserves filters while resetting pagination", () => {
    expect(queryHref("/scholarships", { grade: "2", page: "3" }, { income: "4" })).toBe(
      "/scholarships?grade=2&income=4",
    );
  });
  it("normalizes repeated query parameters", () => {
    expect(parseQuery({ q: ["SCM", "other"], grade: "2" })).toEqual({ q: "SCM", grade: "2" });
  });
  it("sorts mixed timezone timestamps chronologically", () => {
    const p = demoPosts.find((p) => !p.notice)!;
    const r = filterPosts(
      [
        { ...p, id: "earlier", date: "2026-10-17T09:30:00+09:00" },
        { ...p, id: "later", date: "2026-10-17T02:00:00Z" },
      ],
      {},
    );
    expect(r[0].id).toBe("later");
  });
  it("separates forms for scholarships, careers, activities and graduate preparation", () => {
    expect(
      fieldsFor("department", "취업·진로", "채용·인턴 공고").some((f) => f.key === "work"),
    ).toBe(true);
    expect(fieldsFor("activities", "활동 공고").some((f) => f.key === "participation")).toBe(true);
    expect(fieldsFor("graduate", "진학 고민").some((f) => f.key === "stage")).toBe(true);
    expect(toConditions({ course: "석사" }, fieldsFor("graduate", "모집 정보"))).toEqual([
      { label: "모집·관심 과정", value: "석사" },
    ]);
  });
  it("shows Korea dates correctly across midnight", () => {
    expect(shortDate("2026-10-17T16:00:00Z")).toBe("2026.10.18");
    expect(shortDate("2026-10-22")).toBe("2026.10.22");
  });
  it("only returns local continuation paths", () => {
    expect(safeNext("//example.org")).toBe("/");
    expect(safeNext("/\\example.org")).toBe("/");
    expect(safeNext("/department?category=취업·진로")).toContain("/department");
  });
});
