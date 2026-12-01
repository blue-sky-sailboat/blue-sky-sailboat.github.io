import type { BoardId } from "@/types/content";
export const boards = [
  {
    id: "department",
    name: "학과",
    icon: "building",
    description: "수업 이야기부터 취업 준비까지, 우리 학과의 일상을 나눠요.",
    short: "학과생활 · 취업·진로 · 자유 이야기",
    categories: ["자유 이야기", "학과생활", "취업·진로", "학과 소식"],
  },
  {
    id: "scholarships",
    name: "장학금",
    icon: "wallet",
    description: "내게 맞는 장학금을 찾고, 준비 과정과 경험을 나눠요.",
    short: "장학 공고 · 질문 · 지원 경험",
    categories: ["장학 공고", "질문", "지원 경험"],
  },
  {
    id: "activities",
    name: "대외활동",
    icon: "users",
    description: "새로운 경험을 찾고, 함께 도전할 동료를 만나요.",
    short: "활동 공고 · 팀원 모집 · 후기",
    categories: ["활동 공고", "팀원 모집", "질문", "후기"],
  },
  {
    id: "graduate",
    name: "대학원",
    icon: "graduation",
    description: "진학 고민부터 연구 경험까지, 다음 공부를 함께 준비해요.",
    short: "진학 고민 · 모집 정보 · 연구 경험",
    categories: ["진학 고민", "모집 정보", "준비 경험", "연구 이야기"],
  },
] as const;
export function getBoard(id: string) {
  return boards.find((board) => board.id === id);
}
export function boardName(id: BoardId) {
  return getBoard(id)!.name;
}
