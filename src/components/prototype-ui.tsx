"use client";
import { useEffect, useRef, useState, type FormEvent } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { useCommunity } from "./community-provider";
import { Icon } from "./icon";
import { roleName } from "@/lib/community";
import { safeNext } from "@/lib/content";
import type { Command } from "@/types/community";
export function Feedback({ error, success }: { error?: string; success?: string }) {
  return (
    <>
      {error && (
        <p role="alert" className="form-error">
          {error}
        </p>
      )}
      {success && (
        <p role="status" className="form-success">
          {success}
        </p>
      )}
    </>
  );
}
export function Avatar({ name }: { name: string }) {
  return (
    <span className="avatar" aria-hidden="true">
      {name.slice(0, 1)}
    </span>
  );
}
export function Gate({
  title = "임시계정을 선택하고 참여해보세요",
  next = "/",
}: {
  title?: string;
  next?: string;
}) {
  return (
    <div className="panel empty-state">
      <Icon name="users" size={30} />
      <h2>{title}</h2>
      <p>
        공개 글과 댓글은 누구나 읽을 수 있어요.
        <br />
        참여 기능은 재학생·졸업생 임시계정으로 확인할 수 있습니다.
      </p>
      <Link className="button" href={`/login?next=${encodeURIComponent(next)}`}>
        임시계정 선택
      </Link>
    </div>
  );
}
export function ActionButton({
  command,
  children,
  success = "반영했어요.",
  className = "button secondary",
}: {
  command: Command;
  children: React.ReactNode;
  success?: string;
  className?: string;
}) {
  const { run, actor } = useCommunity();
  const [error, setError] = useState(""),
    [done, setDone] = useState("");
  return (
    <>
      <button
        className={className}
        onClick={() => {
          const result = run(command);
          setError(result.error ?? "");
          setDone(result.ok ? success : "");
        }}
        disabled={!actor}
      >
        {children}
      </button>
      <Feedback error={error} success={done} />
    </>
  );
}
export function TextDialog({
  title,
  description,
  label = "내용",
  initial = "",
  onClose,
  onSubmit,
  submit = "보내기",
}: {
  title: string;
  description?: string;
  label?: string;
  initial?: string;
  onClose: () => void;
  onSubmit: (text: string) => string | undefined;
  submit?: string;
}) {
  const dialogRef = useRef<HTMLDivElement>(null),
    [text, setText] = useState(initial),
    [error, setError] = useState("");
  useEffect(() => {
    const previous = document.activeElement as HTMLElement;
    dialogRef.current?.querySelector<HTMLElement>("button")?.focus();
    const handle = (e: KeyboardEvent) => {
      if (e.key === "Escape") onClose();
      if (e.key === "Tab") {
        const nodes = dialogRef.current?.querySelectorAll<HTMLElement>(
          "button,input,textarea,a[href]",
        );
        if (!nodes?.length) return;
        const first = nodes[0],
          last = nodes[nodes.length - 1];
        if (e.shiftKey && document.activeElement === first) {
          e.preventDefault();
          last.focus();
        } else if (!e.shiftKey && document.activeElement === last) {
          e.preventDefault();
          first.focus();
        }
      }
    };
    document.addEventListener("keydown", handle);
    const overflow = document.body.style.overflow;
    document.body.style.overflow = "hidden";
    return () => {
      document.removeEventListener("keydown", handle);
      document.body.style.overflow = overflow;
      previous?.focus();
    };
  }, [onClose]);
  return (
    <div
      className="dialog-backdrop"
      onClick={(e) => {
        if (e.target === e.currentTarget) onClose();
      }}
    >
      <div
        className="dialog"
        ref={dialogRef}
        role="dialog"
        aria-modal="true"
        aria-labelledby="dialog-title"
      >
        <div className="dialog-heading">
          <h2 id="dialog-title">{title}</h2>
          <button className="icon-link" aria-label="닫기" onClick={onClose}>
            <Icon name="close" />
          </button>
        </div>
        {description && <p>{description}</p>}
        <form
          onSubmit={(e: FormEvent) => {
            e.preventDefault();
            const result = onSubmit(text);
            if (result) setError(result);
            else onClose();
          }}
        >
          <label className="field">
            <span>{label}</span>
            <textarea
              required
              maxLength={10000}
              value={text}
              onChange={(e) => setText(e.target.value)}
            />
          </label>
          <Feedback error={error} />
          <div className="form-actions">
            <button type="button" className="button secondary" onClick={onClose}>
              취소
            </button>
            <button className="button">{submit}</button>
          </div>
        </form>
      </div>
    </div>
  );
}
export function AccountPage({ next = "/" }: { next?: string }) {
  const { state, actorId, selectAccount, ready } = useCommunity();
  const router = useRouter();
  return (
    <div className="narrow">
      <div className="page-heading">
        <div>
          <p className="eyebrow">화면과 이용 흐름 확인하기</p>
          <h1>어떤 이용자로 둘러볼까요?</h1>
          <p>임시계정을 선택하면 바로 체험할 수 있어요.</p>
        </div>
      </div>
      <div className="notice-box">
        <Icon name="info" />
        <span>
          실제 가입·로그인 기능은 아직 연결하지 않았습니다. 개인정보 없이 임시계정으로 화면을
          확인합니다.
        </span>
      </div>
      <div className="account-grid">
        {state.accounts.map((a) => (
          <button
            key={a.id}
            disabled={!ready}
            className={`account-card ${actorId === a.id ? "selected" : ""}`}
            onClick={() => {
              selectAccount(a.id);
              router.push(safeNext(next));
            }}
          >
            <Avatar name={a.name} />
            <strong>{a.name}</strong>
            <span>임시 {roleName(a.role)} 계정</span>
            <p>{a.bio}</p>
          </button>
        ))}
      </div>
      <button
        className="button secondary"
        onClick={() => {
          selectAccount(null);
          router.push("/");
        }}
      >
        비회원으로 둘러보기
      </button>
      <p className="account-help" style={{ marginTop: 20 }}>
        작성한 글과 대화는 이 브라우저에만 저장됩니다. 상단 계정 메뉴에서 상대 계정으로 바꾸면 대화
        요청을 수락하고 답장할 수 있어요. 실제 이름·이메일·민감한 내용은 입력하지 마세요.
      </p>
    </div>
  );
}

export function CopyLinkButton({ path }: { path: string }) {
  const [message, setMessage] = useState("");
  const [fallback, setFallback] = useState("");
  return (
    <div>
      <button
        className="button secondary small"
        onClick={async () => {
          const url = new URL(path, window.location.origin).href;
          try {
            await navigator.clipboard.writeText(url);
            setMessage("방 주소를 복사했어요.");
            setFallback("");
          } catch {
            setMessage("아래 주소를 선택해서 복사해주세요.");
            setFallback(url);
          }
        }}
      >
        방 주소 복사
      </button>
      {message && (
        <p role="status" className="muted" style={{ marginTop: 8 }}>
          {message}
        </p>
      )}
      {fallback && (
        <input
          aria-label="복사할 방 주소"
          readOnly
          value={fallback}
          onFocus={(e) => e.currentTarget.select()}
          style={{ width: "100%", marginTop: 8 }}
        />
      )}
    </div>
  );
}
