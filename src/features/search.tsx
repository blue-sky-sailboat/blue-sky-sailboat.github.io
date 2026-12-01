"use client";
import Link from "next/link";
import { useCommunity } from "@/components/community-provider";
import { EmptyState, Pagination, PostRow } from "@/components/content";
import { boards } from "@/lib/boards";
import { filterPosts, paginate } from "@/lib/content";
import type { Query } from "@/types/content";
export function SearchPage({ query }: { query: Query }) {
  const { state } = useCommunity();
  const filtered = filterPosts(
      state.posts.filter((p) => !p.hidden),
      query,
    ),
    result = paginate(filtered, query.page);
  return (
    <>
      <div className="page-heading">
        <div>
          <p className="eyebrow">우리의 이야기를 찾아보세요</p>
          <h1>전체 글 검색</h1>
          <p>공개 게시글의 제목과 내용을 검색합니다. 대화는 검색하지 않아요.</p>
        </div>
      </div>
      <form key={JSON.stringify(query)} className="filter-panel" action="/search">
        <input
          style={{ flex: 1, minWidth: 100 }}
          aria-label="전체 검색어"
          name="q"
          defaultValue={query.q}
          maxLength={100}
          placeholder="어떤 정보가 필요한가요?"
        />
        <select name="board" aria-label="검색할 게시판" defaultValue={query.board ?? ""}>
          <option value="">모든 게시판</option>
          {boards.map((b) => (
            <option key={b.id} value={b.id}>
              {b.name}
            </option>
          ))}
        </select>
        <select
          name="sort"
          onChange={(e) => e.currentTarget.form?.requestSubmit()}
          aria-label="검색 결과 정렬"
          defaultValue={query.sort ?? "latest"}
        >
          <option value="latest">최신순</option>
          <option value="recommended">추천순</option>
        </select>
        <select name="origin" aria-label="검색할 글 출처" defaultValue={query.origin ?? ""}>
          <option value="">모든 출처</option>
          <option value="member">회원 작성</option>
          <option value="collected">자동 수집 예시</option>
        </select>
        <button className="button">검색</button>
      </form>
      <div className="list-summary">
        <span>
          {query.q ? `‘${query.q}’ 검색 결과` : "모든 공개 글"} <strong>{filtered.length}</strong>개
        </span>
        <Link className="text-link" href="/search">
          조건 초기화
        </Link>
      </div>
      <div className="panel">
        {result.items.length ? (
          result.items.map((p) => <PostRow key={p.id} post={p} showBoard />)
        ) : (
          <EmptyState
            title="검색 결과가 없어요"
            description="조금 더 짧은 단어로 검색하거나 게시판 조건을 바꿔보세요."
            href="/search"
            action="조건 초기화"
          />
        )}
      </div>
      <Pagination path="/search" query={query} page={result.page} totalPages={result.totalPages} />
    </>
  );
}
