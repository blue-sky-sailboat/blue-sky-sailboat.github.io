import { test, expect } from "@playwright/test";
async function account(page: import("@playwright/test").Page, name: string) {
  await page.goto("/login");
  await page.getByRole("button", { name: new RegExp(name) }).click();
}
test("home is read-only and exposes five navigation tabs", async ({ page }) => {
  await page.goto("/");
  const nav = page.getByRole("navigation", { name: "주 메뉴" });
  for (const name of ["홈", "학과", "장학금", "대외활동", "대학원"])
    await expect(nav.getByRole("link", { name, exact: true })).toBeVisible();
  await expect(page.getByRole("link", { name: /글쓰기/ })).toHaveCount(0);
  await expect(page.getByRole("heading", { name: "추천글" })).toBeVisible();
  expect(await page.evaluate(() => document.documentElement.scrollWidth <= innerWidth)).toBe(true);
});
test("student writes a post that survives reload", async ({ page }) => {
  await account(page, "차근차근");
  await page.goto("/posts/new?board=department");
  await page.getByRole("textbox", { name: /제목/ }).fill("테스트로 나누는 우리 이야기");
  await page
    .getByRole("textbox", { name: /내용/ })
    .fill("직접 작성하고 새로고침해도 남아있는지 확인합니다.");
  await page.getByRole("button", { name: "글 등록", exact: true }).click();
  await expect(page.getByRole("heading", { name: "테스트로 나누는 우리 이야기" })).toBeVisible();
  await page.reload();
  await expect(page.getByRole("heading", { name: "테스트로 나누는 우리 이야기" })).toBeVisible();
});
test("alumni accepts a direct request and replies", async ({ page }) => {
  await account(page, "차근차근");
  await page.goto("/members/moa-senior");
  await page.getByRole("button", { name: "쪽지 보내기", exact: true }).click();
  await page.getByRole("dialog").getByRole("textbox").fill("선배님께 진로를 물어보고 싶어요");
  await page.getByRole("button", { name: "대화 요청 보내기" }).click();
  await expect(page).toHaveURL(/\/messages\/direct\/.+/);
  const path = new URL(page.url()).pathname;
  await account(page, "모아선배");
  await page.goto(path);
  await page.getByRole("button", { name: "수락", exact: true }).click();
  await page.getByRole("textbox", { name: "메시지 내용" }).fill("반가워요. 함께 이야기해요.");
  await page.getByRole("button", { name: "전송", exact: true }).click();
  await expect(page.getByRole("log").getByText("반가워요. 함께 이야기해요.")).toBeVisible();
});
test("scholarships filter and reset", async ({ page }) => {
  await page.goto("/scholarships");
  await page.getByLabel("대상 학년").selectOption("2");
  await page.getByLabel("학자금 지원 구간").selectOption("4");
  await page.getByRole("button", { name: "찾기", exact: true }).click();
  await expect(page).toHaveURL(/grade=2/);
  await expect(
    page.getByRole("link", { name: "가을학기 학업 지원 장학금 모집 안내", exact: true }),
  ).toBeVisible();
  await page.getByRole("link", { name: "조건 초기화", exact: true }).click();
  await expect(page).toHaveURL(/\/scholarships$/);
});
