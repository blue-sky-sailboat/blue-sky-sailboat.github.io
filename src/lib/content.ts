import type { Post, Query } from "@/types/content";
export const PAGE_SIZE = 6;
export function filterPosts(posts: Post[], query: Query, board?: string) {
  const needle = (query.q ?? "").normalize("NFKC").trim().toLocaleLowerCase("ko");
  return posts
    .filter((post) => !post.notice && !post.hidden)
    .filter((post) => !board || post.board === board)
    .filter((post) => !query.board || post.board === query.board)
    .filter((post) => !query.category || post.category === query.category)
    .filter(
      (post) =>
        !needle ||
        `${post.title} ${post.excerpt} ${post.body.join(" ")}`
          .normalize("NFKC")
          .toLocaleLowerCase("ko")
          .includes(needle),
    )
    .filter((post) => !query.grade || post.grade?.includes(query.grade))
    .filter(
      (post) =>
        !query.income || post.income?.includes(query.income) || post.income?.includes("none"),
    )
    .filter((post) => !query.status || post.status === query.status)
    .filter((post) => !query.origin || post.origin === query.origin)
    .filter((post) => !query.postType || post.postType === query.postType)
    .filter((post) =>
      ["field", "course", "stage", "activityType", "participation"].every(
        (key) => !query[key as keyof Query] || post.details?.[key] === query[key as keyof Query],
      ),
    )
    .sort((a, b) => {
      if (query.sort === "recommended")
        return b.recommendations - a.recommendations || Date.parse(b.date) - Date.parse(a.date);
      if (query.sort === "comments")
        return (
          b.comments.filter((c) => !c.deleted).length -
            a.comments.filter((c) => !c.deleted).length || Date.parse(b.date) - Date.parse(a.date)
        );
      if (query.sort === "deadline")
        return (a.deadline ?? "9999").localeCompare(b.deadline ?? "9999");
      return Date.parse(b.date) - Date.parse(a.date);
    });
}
export function paginate<T>(items: T[], requested?: string) {
  const totalPages = Math.max(1, Math.ceil(items.length / PAGE_SIZE));
  const value = Number(requested);
  const page = Number.isFinite(value) ? Math.max(1, Math.min(totalPages, Math.floor(value))) : 1;
  return { items: items.slice((page - 1) * PAGE_SIZE, page * PAGE_SIZE), page, totalPages };
}
export function queryHref(path: string, query: Query, changes: Query) {
  const next = { ...query, page: undefined, ...changes };
  const params = new URLSearchParams();
  Object.entries(next).forEach(([key, value]) => {
    if (value) params.set(key, value);
  });
  return `${path}${params.size ? `?${params}` : ""}`;
}
export function shortDate(date: string) {
  const value = new Date(date);
  if (Number.isNaN(value.getTime())) return "날짜 확인 필요";
  const parts = new Intl.DateTimeFormat("en", {
    year: "numeric",
    month: "2-digit",
    day: "2-digit",
    timeZone: "Asia/Seoul",
  }).formatToParts(value);
  const part = (type: string) => parts.find((p) => p.type === type)?.value ?? "";
  return `${part("year")}.${part("month")}.${part("day")}`;
}
export function safeNext(value?: unknown) {
  if (
    typeof value !== "string" ||
    !value ||
    !value.startsWith("/") ||
    value.startsWith("//") ||
    /[\\\u0000-\u0020]/.test(value)
  )
    return "/";
  return value;
}

export function parseQuery(raw: Record<string, string | string[] | undefined>): Query {
  const q: Query = {};
  const keys = [
    "q",
    "category",
    "grade",
    "income",
    "status",
    "sort",
    "page",
    "board",
    "origin",
    "field",
    "course",
    "stage",
    "activityType",
    "participation",
    "postType",
  ] as const;
  for (const key of keys) {
    const v = raw[key];
    const first = Array.isArray(v) ? v[0] : v;
    if (typeof first === "string" && first) q[key] = first.slice(0, key === "q" ? 100 : 60);
  }
  return q;
}

export function orderComments(comments: Post["comments"], sort: string) {
  const children = new Map<string, Post["comments"]>();
  const ids = new Set(comments.map((c) => c.id));
  for (const c of comments) {
    const key = c.parentId && ids.has(c.parentId) ? c.parentId : "root";
    children.set(key, [...(children.get(key) ?? []), c]);
  }
  const result: Post["comments"] = [],
    seen = new Set<string>();
  const walk = (key: string) => {
    const items = [...(children.get(key) ?? [])].sort((a, b) =>
      sort === "recommended"
        ? (b.recommendations ?? 0) - (a.recommendations ?? 0) ||
          Date.parse(a.date) - Date.parse(b.date)
        : Date.parse(a.date) - Date.parse(b.date),
    );
    for (const c of items) {
      if (seen.has(c.id)) continue;
      seen.add(c.id);
      result.push(c);
      walk(c.id);
    }
  };
  walk("root");
  return result;
}

export function singleParam(value: string | string[] | undefined) {
  return Array.isArray(value) ? value[0] : value;
}
