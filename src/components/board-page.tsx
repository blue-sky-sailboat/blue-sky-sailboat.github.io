"use client";
import Link from "next/link";
import { fieldsFor } from "@/lib/post-fields";
import { getBoard } from "@/lib/boards";
import { useCommunity } from "./community-provider";
import { filterPosts, paginate, queryHref } from "@/lib/content";
import { EmptyState, Pagination, PostRow } from "./content";
import { Icon } from "./icon";
import type { Query } from "@/types/content";
export function BoardPage({ id, query }: { id: string; query: Query }) {
  const { state } = useCommunity();
  const board = getBoard(id)!;
  const path = `/${board.id}`;
  const filtered = filterPosts(
    state.posts.filter((post) => !post.hidden),
    query,
    id,
  );
  const result = paginate(filtered, query.page);
  const hasFilters = Boolean(
    query.q ||
    query.category ||
    query.grade ||
    query.income ||
    query.status ||
    query.origin ||
    query.field ||
    query.course ||
    query.stage ||
    query.activityType ||
    query.participation ||
    query.postType,
  );
  return (
    <div className="board-page">
      <div className="page-heading">
        <div>
          <p className="eyebrow">우리의 정보가 모이는 곳</p>
          <h1>{board.name}</h1>
          <p>{board.description}</p>
        </div>
        <Link className="button" href={`/posts/new?board=${id}`}>
          <Icon name="write" size={17} />
          글쓰기
        </Link>
      </div>
      <nav className="category-tabs" aria-label="글 분류">
        {["", ...board.categories].map((category) => (
          <Link
            key={category}
            href={queryHref(path, query, { category })}
            aria-current={(query.category ?? "") === category ? "true" : undefined}
          >
            {category || "전체"}
          </Link>
        ))}
      </nav>
      <form key={JSON.stringify(query)} className="filter-panel" action={path} method="get">
        {query.category && <input type="hidden" name="category" value={query.category} />}
        <div className="search-field">
          <Icon name="search" size={18} />
          <input
            name="q"
            defaultValue={query.q}
            aria-label={`${board.name} 글 검색`}
            placeholder="제목과 내용으로 검색"
            maxLength={100}
          />
        </div>
        {id === "scholarships" && (
          <>
            <select aria-label="대상 학년" name="grade" defaultValue={query.grade ?? ""}>
              <option value="">모든 학년</option>
              {[1, 2, 3, 4].map((grade) => (
                <option value={grade} key={grade}>
                  {grade}학년
                </option>
              ))}
            </select>
            <select aria-label="학자금 지원 구간" name="income" defaultValue={query.income ?? ""}>
              <option value="">모든 소득 조건</option>
              {Array.from({ length: 11 }, (_, i) => (
                <option value={i} key={i}>
                  {i === 0 ? "기초·차상위" : `${i}구간`}
                </option>
              ))}
              <option value="none">소득 제한 없음</option>
            </select>
          </>
        )}
        {id !== "department" && (
          <select aria-label="모집 상태" name="status" defaultValue={query.status ?? ""}>
            <option value="">모든 모집 상태</option>
            <option value="open">모집 중</option>
            <option value="closed">마감</option>
            <option value="unknown">확인 필요</option>
          </select>
        )}
        <select name="origin" aria-label="글 출처" defaultValue={query.origin ?? ""}>
          <option value="">모든 출처</option>
          <option value="member">회원 작성</option>
          <option value="collected">자동 수집 예시</option>
        </select>
        {fieldsFor(
          board.id,
          board.id === "activities"
            ? "활동 공고"
            : board.id === "graduate"
              ? "모집 정보"
              : board.id === "department"
                ? "취업·진로"
                : "장학 공고",
        )
          .filter((f) => f.options)
          .map((f) => (
            <select
              key={f.key}
              name={f.key}
              aria-label={f.label}
              defaultValue={query[f.key as keyof Query] ?? ""}
            >
              <option value="">모든 {f.label}</option>
              {f.options!.map((v) => (
                <option key={v}>{v}</option>
              ))}
            </select>
          ))}
        {id === "department" && (
          <select name="postType" aria-label="취업 글 종류" defaultValue={query.postType ?? ""}>
            <option value="">모든 글 종류</option>
            {["질문", "경험", "채용·인턴 공고", "스터디 모집"].map((v) => (
              <option key={v}>{v}</option>
            ))}
          </select>
        )}
        <button type="submit" className="button secondary">
          찾기
        </button>
        <label className="sort-label">
          정렬
          <select
            name="sort"
            onChange={(e) => e.currentTarget.form?.requestSubmit()}
            defaultValue={query.sort ?? "latest"}
          >
            <option value="latest">최신순</option>
            <option value="recommended">추천순</option>
            <option value="comments">댓글 많은 순</option>
            {id !== "department" && <option value="deadline">마감일순</option>}
          </select>
        </label>
      </form>
      <div className="list-summary">
        <span>
          전체 <strong>{filtered.length}</strong>개의 글
        </span>
        {hasFilters && (
          <Link href={path} className="text-link">
            <Icon name="close" size={14} />
            조건 초기화
          </Link>
        )}
        <span className="list-summary-note">회원의 이야기와 수집한 정보를 함께 볼 수 있어요</span>
      </div>
      <div className="panel post-list">
        {result.items.length ? (
          result.items.map((post) => <PostRow key={post.id} post={post} />)
        ) : (
          <EmptyState
            title={hasFilters ? "조건에 맞는 글이 없어요" : undefined}
            description={hasFilters ? "검색어나 선택한 조건을 바꿔 다시 찾아보세요." : undefined}
            href={hasFilters ? path : undefined}
            action="조건 초기화"
          />
        )}
      </div>
      <Pagination path={path} query={query} page={result.page} totalPages={result.totalPages} />
      {id === "scholarships" && (
        <p className="page-footnote">
          <Icon name="info" size={16} />
          학년·소득 조건은 공고를 찾기 위한 기준입니다. 실제 지원 자격은 원래 공고에서 확인해주세요.
        </p>
      )}
    </div>
  );
}
