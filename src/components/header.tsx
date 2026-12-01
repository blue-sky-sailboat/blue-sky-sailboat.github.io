"use client";
import Link from "next/link";
import { usePathname } from "next/navigation";
import { boards } from "@/lib/boards";
import { useCommunity } from "./community-provider";
import { roleName } from "@/lib/community";
import { Icon } from "./icon";
export function Header() {
  const pathname = usePathname();
  const { state, actor, selectAccount } = useCommunity();
  return (
    <header className="site-header">
      <div className="container header-inner">
        <Link href="/" className="brand" aria-label="산경모아 홈">
          산경모아<span>IME COMMUNITY</span>
        </Link>
        <nav className="main-nav" aria-label="주 메뉴">
          {[{ id: "", name: "홈" }, ...boards].map((board) => {
            const href = `/${board.id}`;
            const active =
              href === "/"
                ? pathname === "/"
                : pathname === href ||
                  state.posts.some(
                    (p) => pathname.startsWith(`/posts/${p.id}`) && href === `/${p.board}`,
                  );
            return (
              <Link
                key={href}
                href={href}
                aria-current={active ? "page" : undefined}
                className={active ? "active" : ""}
              >
                {board.name}
              </Link>
            );
          })}
        </nav>
        <div className="header-actions">
          <Link href="/search" className="icon-link" aria-label="전체 글 검색">
            <Icon name="search" />
          </Link>
          <Link href="/messages" className="icon-link" aria-label="메시지함">
            <Icon name="messages" />
          </Link>
          <details
            className="account-menu"
            onKeyDown={(e) => {
              if (e.key === "Escape") e.currentTarget.removeAttribute("open");
            }}
          >
            <summary>
              {actor ? actor.name : "임시계정"}
              <Icon name="users" size={16} />
            </summary>
            <div
              className="account-options"
              onClick={(e) => {
                if ((e.target as HTMLElement).closest("a"))
                  e.currentTarget.closest("details")?.removeAttribute("open");
              }}
            >
              <p>임시계정으로 이용 흐름 확인</p>
              {state.accounts.map((a) => (
                <button
                  key={a.id}
                  className={actor?.id === a.id ? "active" : ""}
                  onClick={(e) => {
                    selectAccount(a.id);
                    e.currentTarget.closest("details")?.removeAttribute("open");
                  }}
                >
                  {a.name}
                  <span>{roleName(a.role)}</span>
                </button>
              ))}
              <button
                onClick={(e) => {
                  selectAccount(null);
                  e.currentTarget.closest("details")?.removeAttribute("open");
                }}
              >
                비회원으로 전환
              </button>
              <Link href="/me">내 활동·설정</Link>
              <Link href="/rooms">채팅방 찾기</Link>
              {actor?.role === "operator" && <Link href="/admin">운영 확인</Link>}
            </div>
          </details>
        </div>
      </div>
    </header>
  );
}
