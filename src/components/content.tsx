import Link from "next/link";
import { Icon, type IconName } from "./icon";
import type { Post, Query } from "@/types/content";
import { boardName } from "@/lib/boards";
import { queryHref, shortDate } from "@/lib/content";
export function SectionTitle({
  title,
  icon,
  description,
  href,
}: {
  title: string;
  icon: IconName;
  description?: string;
  href?: string;
}) {
  return (
    <div className="section-title">
      <h2>
        <Icon name={icon} />
        {title}
      </h2>
      {href ? (
        <Link href={href} className="text-link">
          더 보기
          <Icon name="arrow" size={15} />
        </Link>
      ) : description ? (
        <span>{description}</span>
      ) : null}
    </div>
  );
}
export function Origin({ post }: { post: Post }) {
  return (
    <span className="origin">{post.origin === "collected" ? "자동 수집 예시" : "회원 작성"}</span>
  );
}
export function Engagement({ post }: { post: Post }) {
  return (
    <span className="engagement">
      <span aria-label={`추천 ${post.recommendations}개`}>
        <Icon name="up" size={14} />
        {post.recommendations}
      </span>
      <span aria-label={`댓글 ${post.comments.filter((c) => !c.deleted).length}개`}>
        <Icon name="comment" size={14} />
        {post.comments.filter((c) => !c.deleted).length}
      </span>
    </span>
  );
}
export function Status({ post }: { post: Post }) {
  if (!post.status) return null;
  return (
    <span className={`status ${post.status}`}>
      {post.status === "open" ? "모집 중" : post.status === "closed" ? "마감" : "확인 필요"}
    </span>
  );
}
export function PostRow({
  post,
  compact = false,
  showBoard = false,
}: {
  post: Post;
  compact?: boolean;
  showBoard?: boolean;
}) {
  return (
    <article className={`post-row ${compact ? "compact" : ""}`}>
      <div className="post-main">
        <div className="post-labels">
          <span className="category">{showBoard ? boardName(post.board) : post.category}</span>
          {!compact && (
            <>
              <Status post={post} />
              <Origin post={post} />
            </>
          )}
        </div>
        <Link href={`/posts/${post.id}`} className="post-title">
          {post.title}
        </Link>
        {!compact && (
          <>
            <p className="post-excerpt">{post.excerpt}</p>
            {post.conditions && (
              <p className="condition-preview">
                {post.conditions
                  .slice(0, 2)
                  .map((item) => `${item.label}: ${item.value}`)
                  .join(" · ")}
              </p>
            )}
          </>
        )}
        <div className="post-meta">
          <span>{post.author}</span>
          <span>{shortDate(post.date)}</span>
          {post.deadline && <span>마감 {shortDate(post.deadline)}</span>}
        </div>
      </div>
      <Engagement post={post} />
    </article>
  );
}
export function EmptyState({
  title = "아직 등록된 글이 없어요",
  description = "새로운 소식이 올라오면 이곳에서 볼 수 있어요.",
  href,
  action,
}: {
  title?: string;
  description?: string;
  href?: string;
  action?: string;
}) {
  return (
    <div className="empty-state">
      <Icon name="book" size={30} />
      <h2>{title}</h2>
      <p>{description}</p>
      {href && (
        <Link className="button secondary" href={href}>
          {action ?? "전체 글 보기"}
        </Link>
      )}
    </div>
  );
}
export function Pagination({
  path,
  query,
  page,
  totalPages,
}: {
  path: string;
  query: Query;
  page: number;
  totalPages: number;
}) {
  if (totalPages < 2) return null;
  return (
    <nav aria-label="목록 페이지" className="pagination">
      {page > 1 && (
        <Link href={queryHref(path, query, { page: String(page - 1) })} aria-label="이전 페이지">
          <Icon name="back" />
        </Link>
      )}
      {Array.from({ length: totalPages }, (_, i) => i + 1).map((number) => (
        <Link
          key={number}
          href={queryHref(path, query, { page: String(number) })}
          aria-current={page === number ? "page" : undefined}
        >
          {number}
        </Link>
      ))}
      {page < totalPages && (
        <Link href={queryHref(path, query, { page: String(page + 1) })} aria-label="다음 페이지">
          <Icon name="next" />
        </Link>
      )}
    </nav>
  );
}
