import { describe, it, expect } from "vitest";
import { createElement } from "react";
import { renderToStaticMarkup } from "react-dom/server";
import { readFileSync } from "node:fs";
import Home from "@/app/page";
import { CommunityProvider } from "@/components/community-provider";
import { BoardPage } from "@/components/board-page";
const render = (element: React.ReactElement) =>
  renderToStaticMarkup(createElement(CommunityProvider, null, element));
const css = readFileSync(new URL("../../src/app/globals.css", import.meta.url), "utf-8");
function luminance(hex: string) {
  const nums = hex
    .replace("#", "")
    .match(/../g)!
    .map((v) => parseInt(v, 16) / 255)
    .map((c) => (c <= 0.04045 ? c / 12.92 : ((c + 0.055) / 1.055) ** 2.4));
  return nums[0] * 0.2126 + nums[1] * 0.7152 + nums[2] * 0.0722;
}
function contrast(a: string, b: string) {
  const x = luminance(a),
    y = luminance(b);
  return (Math.max(x, y) + 0.05) / (Math.min(x, y) + 0.05);
}
describe("readability and public page structure", () => {
  it("renders the agreed home sections without any writing entry", () => {
    const html = render(createElement(Home));
    for (const text of ["공지사항", "추천글", "게시판별 글 모아보기"]) expect(html).toContain(text);
    expect(html).not.toContain("/posts/new");
    expect(html).not.toContain("글쓰기");
    for (const path of ["/department", "/scholarships", "/activities", "/graduate"])
      expect(html).toContain(`href="${path}"`);
  });
  it("renders a useful empty board state while preserving search conditions", () => {
    const html = render(
      createElement(BoardPage, { id: "department", query: { q: "일치하지않는검색어123" } }),
    );
    expect(html).toContain("조건에 맞는 글이 없어요");
    expect(html).toContain("일치하지않는검색어123");
    expect(html).toContain("조건 초기화");
  });
  it("keeps body, muted text and blue actions above the normal text contrast target", () => {
    for (const color of ["#16191f", "#626b79", "#2457e6"]) {
      expect(css).toContain(color);
      expect(contrast(color, "#ffffff")).toBeGreaterThanOrEqual(4.5);
    }
    expect(contrast("#5d4d20", "#fffaf0")).toBeGreaterThanOrEqual(4.5);
  });
  it("provides mobile reflow, keyboard focus and readable metadata", () => {
    expect(css).toMatch(/@media\s*\(max-width:\s*760px\)/);
    expect(css).toContain(":focus-visible");
    expect(css).toMatch(/\.board-grid\s*{\s*grid-template-columns:\s*1fr/);
    expect(css).not.toMatch(/font-size:\s*(10|11|12)px/);
  });
});
