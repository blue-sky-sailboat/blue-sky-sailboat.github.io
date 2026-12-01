const base = process.env.PREVIEW_URL || "http://127.0.0.1:4173";
const routes = [
  "/",
  "/department",
  "/scholarships",
  "/activities",
  "/graduate",
  "/posts/intern-experience",
  "/posts/scholarship-local",
  "/posts/new?board=department",
  "/posts/course-guide/edit",
  "/search?q=SCM",
  "/members/moa-senior",
  "/messages",
  "/messages/direct/missing",
  "/rooms",
  "/rooms/new",
  "/rooms/room-sql",
  "/rooms/room-sql/settings",
  "/login",
  "/signup",
  "/verify",
  "/me",
  "/admin",
  "/community",
];
let checked = 0;
for (let i = 0; i < routes.length; i += 4) {
  await Promise.all(
    routes.slice(i, i + 4).map(async (path) => {
      const response = await fetch(new URL(path, base), { signal: AbortSignal.timeout(45000) });
      const html = await response.text();
      if (response.status !== 200) throw new Error(`${path}: HTTP ${response.status}`);
      if (!html.includes("임시계정 체험판")) throw new Error(`${path}: missing prototype label`);
      if (path === "/" && html.includes('href="/posts/new'))
        throw new Error("Home must not expose writing");
      if (html.includes("Internal Server Error")) throw new Error(`${path}: server error markup`);
      checked++;
    }),
  );
}
console.log(
  `PASS: ${checked} route responses and shared prototype labels. Browser interaction is not covered.`,
);
