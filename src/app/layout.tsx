import type { Metadata } from "next";
import Link from "next/link";
import { Header } from "@/components/header";
import { CommunityProvider } from "@/components/community-provider";
import "./globals.css";
export const metadata: Metadata = {
  title: { default: "산경모아 · 우리 학과의 이야기와 기회", template: "%s | 산경모아" },
  description:
    "산업경영공학과 재학생과 졸업생이 학과 생활, 장학금, 대외활동, 대학원 정보를 나누는 커뮤니티.",
};
export default function RootLayout({ children }: Readonly<{ children: React.ReactNode }>) {
  return (
    <html lang="ko">
      <body>
        <a className="skip-link" href="#main">
          본문 바로가기
        </a>
        <CommunityProvider>
          <Header />
          {
            <div className="preview-bar">
              <div className="container">
                <span className="preview-dot" />
                임시계정 체험판
                <span className="preview-description">예시 자료 · 이 브라우저에만 저장됩니다.</span>
              </div>
            </div>
          }
          <main id="main" className="container main-content">
            {children}
          </main>
          <footer className="site-footer">
            <div className="container footer-inner">
              <div>
                <Link href="/" className="footer-brand">
                  산경모아
                </Link>
                <p>우리의 경험이, 서로의 다음이 되도록.</p>
                <span>산업경영공학과 재학생과 졸업생을 위한 커뮤니티</span>
              </div>
              <div className="footer-right">
                <Link href="/community">
                  커뮤니티 안내
                  <IconArrow />
                </Link>
                <span>공식 학과 홈페이지와 별도로 준비 중인 학생 커뮤니티입니다.</span>
              </div>
            </div>
          </footer>
        </CommunityProvider>
      </body>
    </html>
  );
}
function IconArrow() {
  return <span aria-hidden="true">↗</span>;
}
