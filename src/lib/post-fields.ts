import type { BoardId } from "@/types/content";
export type DetailField = { key: string; label: string; options?: string[] };
export const fieldsFor = (board: BoardId, category: string, postType?: string): DetailField[] => {
  if (board === "scholarships" && category === "장학 공고")
    return [
      { key: "organization", label: "장학 기관" },
      { key: "eligibility", label: "성적·재학 등 다른 조건" },
      { key: "benefit", label: "지원 금액·지급 방식" },
      { key: "period", label: "신청 기간" },
      { key: "method", label: "준비 서류·신청 방법" },
    ];
  if (board === "activities" && (category === "활동 공고" || category === "팀원 모집"))
    return [
      {
        key: "activityType",
        label: "활동 종류",
        options: ["공모전", "교육", "프로젝트", "서포터즈", "봉사", "스터디"],
      },
      { key: "organization", label: "기관·모임" },
      { key: "target", label: "지원 대상·필요한 역할" },
      { key: "participation", label: "참여 단위", options: ["개인", "팀", "개인·팀 모두"] },
      { key: "period", label: "활동 일정" },
      { key: "location", label: "장소·진행 방법" },
      { key: "benefit", label: "혜택·참가비" },
    ];
  if (board === "graduate")
    return [
      {
        key: "stage",
        label: "준비 단계",
        options: ["진학 고민", "분야 탐색", "교수·연구실 연락", "서류·면접 준비", "연구 중"],
      },
      {
        key: "field",
        label: "연구 분야",
        options: ["데이터·AI", "SCM·물류", "최적화", "품질·생산", "인간공학", "기타"],
      },
      {
        key: "course",
        label: "모집·관심 과정",
        options: ["석사", "박사", "석박사통합", "학부 연구 참여"],
      },
      ...(category === "모집 정보"
        ? [
            { key: "organization", label: "학교·학과·연구실" },
            { key: "target", label: "모집 대상" },
            { key: "period", label: "일정" },
            { key: "method", label: "서류·지원·공식 문의 방법" },
            { key: "benefit", label: "안내된 지원 내용" },
          ]
        : []),
    ];
  if (board === "department" && category === "취업·진로")
    return [
      {
        key: "field",
        label: "직무 분야",
        options: ["데이터·AI", "SCM·물류", "최적화", "품질·생산", "인간공학", "기타"],
      },
      ...(postType === "채용·인턴 공고"
        ? [
            { key: "organization", label: "기업·기관" },
            { key: "recruitment", label: "모집 구분", options: ["신입", "인턴", "경력", "기타"] },
            { key: "work", label: "하는 일·지원 조건" },
            { key: "location", label: "근무지·근무 기간" },
            { key: "benefit", label: "안내된 근무 조건" },
            { key: "period", label: "접수 기간" },
            { key: "method", label: "지원 방법" },
          ]
        : postType === "스터디 모집"
          ? [
              { key: "target", label: "목표·필요한 인원·역할" },
              { key: "period", label: "진행 일정" },
              { key: "location", label: "진행 방법" },
            ]
          : [{ key: "period", label: "경험·지원 시기" }]),
    ];
  return [];
};
export const toConditions = (details: Record<string, string> | undefined, fields: DetailField[]) =>
  fields
    .filter((f) => details?.[f.key]?.trim())
    .map((f) => ({ label: f.label, value: details![f.key].trim() }));
