"use client";
import Link from "next/link";
import { boards } from "@/lib/boards";
import { useCommunity } from "@/components/community-provider";
import { shortDate } from "@/lib/content";
import { SectionTitle, PostRow, EmptyState } from "@/components/content";
import { Icon } from "@/components/icon";
export default function Home() {
  const { state } = useCommunity();
  const posts = state.posts.filter((post) => !post.hidden);
  const notices = posts.filter((post) => post.notice);
  const recommended = posts
    .filter((post) => !post.notice)
    .sort((a, b) => b.recommendations - a.recommendations)
    .slice(0, 4);
  return (
    <div className="home-page">
      <div className="home-intro">
        <div>
          <p className="eyebrow">우리 학과의 이야기와 기회</p>
          <h1>함께 나누고, 다음을 준비해요.</h1>
        </div>
        <Link href="/search" className="home-search">
          <Icon name="search" />
          궁금한 이야기 찾아보기
          <Icon name="arrow" size={16} />
        </Link>
      </div>
      <section aria-label="공지사항">
        <SectionTitle title="공지사항" icon="notice" description="산경모아 이용 안내" />
        <div className="notice-list">
          {notices.length ? (
            notices.map((post, index) => (
              <Link
                className={`notice-row ${index === 0 ? "highlight" : ""}`}
                key={post.id}
                href={`/posts/${post.id}`}
              >
                <span className="category">{post.category}</span>
                <span className="notice-title">{post.title}</span>
                <time dateTime={post.date}>{shortDate(post.date)}</time>
                <Icon name="next" size={16} />
              </Link>
            ))
          ) : (
            <EmptyState title="새로운 공지를 준비하고 있어요" />
          )}
        </div>
      </section>
      <section>
        <SectionTitle title="추천글" icon="up" description="학우들이 유용하다고 추천한 이야기" />
        <div className="panel recommendation-list">
          {recommended.length ? (
            recommended.map((post) => <PostRow key={post.id} post={post} compact showBoard />)
          ) : (
            <EmptyState />
          )}
        </div>
        <p className="section-note">
          추천은 이용자의 반응이며, 정보의 정확성을 보장하지는 않습니다.
        </p>
      </section>
      <section>
        <SectionTitle
          title="게시판별 글 모아보기"
          icon="grid"
          description="놓치지 말아야 할 새로운 이야기"
        />
        <div className="board-grid">
          {boards.map((board) => {
            const recent = posts
              .filter((post) => !post.notice && post.board === board.id)
              .sort((a, b) => Date.parse(b.date) - Date.parse(a.date))
              .slice(0, 4);
            return (
              <section className="board-card panel" key={board.id}>
                <div className="board-card-header">
                  <Link href={`/${board.id}`} className="board-card-name">
                    <Icon name={board.icon} />
                    <h3>{board.name}</h3>
                  </Link>
                  <Link className="text-link" href={`/${board.id}`}>
                    더 보기
                    <Icon name="arrow" size={15} />
                  </Link>
                </div>
                <div>
                  {recent.length ? (
                    recent.map((post) => (
                      <Link className="board-card-row" key={post.id} href={`/posts/${post.id}`}>
                        <span className="category">{post.category}</span>
                        <span className="board-card-title">{post.title}</span>
                        <Icon name="next" size={14} />
                      </Link>
                    ))
                  ) : (
                    <p className="small-empty">아직 등록된 글이 없어요.</p>
                  )}
                </div>
                <p className="board-card-caption">{board.short}</p>
              </section>
            );
          })}
        </div>
      </section>
    </div>
  );
}
