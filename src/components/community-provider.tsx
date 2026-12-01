"use client";
import { createContext, useContext, useEffect, useRef, useState, useCallback } from "react";
import { restoreState } from "@/lib/storage";
import { initialState, execute, errorText } from "@/lib/community";
import type { CommunityState, Command } from "@/types/community";
const KEY = "sangyeong-moa-prototype-v1";
type Store = {
  state: CommunityState;
  actorId: string | null;
  ready: boolean;
  selectAccount: (id: string | null) => void;
  run: (c: Command) => { ok: boolean; id?: string; error?: string };
  reset: () => void;
  storageError: string;
};
const Context = createContext<Store | null>(null);
export function CommunityProvider({ children }: { children: React.ReactNode }) {
  const [state, setState] = useState(initialState),
    [actorId, setActorId] = useState<string | null>(null),
    [ready, setReady] = useState(false),
    [storageError, setStorageError] = useState("");
  const stateRef = useRef(state),
    actorRef = useRef(actorId);
  useEffect(() => {
    try {
      const raw = localStorage.getItem(KEY);
      if (raw) {
        const saved = restoreState(raw);
        stateRef.current = saved;
        setState(saved);
      }
      const id = sessionStorage.getItem(`${KEY}:account`);
      if (initialState().accounts.some((a) => a.id === id)) {
        actorRef.current = id;
        setActorId(id);
      }
    } catch {
      setStorageError("저장한 자료를 읽지 못했어요. 설정에서 체험 자료를 초기화할 수 있어요.");
    }
    setReady(true);
    const sync = (event: StorageEvent) => {
      if (event.key !== KEY || !event.newValue) return;
      try {
        const saved = restoreState(event.newValue);
        stateRef.current = saved;
        setState(saved);
      } catch {
        setStorageError("다른 탭의 자료를 불러오지 못했어요.");
      }
    };
    window.addEventListener("storage", sync);
    return () => window.removeEventListener("storage", sync);
  }, []);
  const selectAccount = useCallback((id: string | null) => {
    if (id && !stateRef.current.accounts.some((a) => a.id === id)) return;
    actorRef.current = id;
    setActorId(id);
    try {
      if (id) sessionStorage.setItem(`${KEY}:account`, id);
      else sessionStorage.removeItem(`${KEY}:account`);
    } catch {
      setStorageError("계정 선택을 저장할 수 없어요.");
    }
  }, []);
  const run = useCallback((command: Command) => {
    try {
      const raw = localStorage.getItem(KEY);
      const latest = raw ? restoreState(raw) : stateRef.current;
      const result = execute(latest, actorRef.current, command, {
        id: crypto.randomUUID(),
        now: new Date().toISOString(),
      });
      try {
        localStorage.setItem(KEY, JSON.stringify(result.state));
      } catch {
        return {
          ok: false,
          error:
            "브라우저에 저장하지 못했어요. 저장 공간과 설정을 확인해주세요. 입력한 내용은 유지됩니다.",
        };
      }
      stateRef.current = result.state;
      setState(result.state);
      return { ok: true, id: result.id };
    } catch (error) {
      return { ok: false, error: errorText(error) };
    }
  }, []);
  const reset = () => {
    const next = initialState();
    try {
      localStorage.setItem(KEY, JSON.stringify(next));
      Object.keys(localStorage)
        .filter((k) => k.startsWith("moa-draft:"))
        .forEach((k) => localStorage.removeItem(k));
      stateRef.current = next;
      setState(next);
      setStorageError("");
    } catch {
      setStorageError("초기화 내용을 저장하지 못했어요.");
    }
  };
  return (
    <Context.Provider value={{ state, actorId, ready, selectAccount, run, reset, storageError }}>
      {storageError && (
        <div role="alert" className="storage-error">
          {storageError}
        </div>
      )}
      {children}
    </Context.Provider>
  );
}
export function useCommunity() {
  const value = useContext(Context);
  if (!value) throw new Error("CommunityProvider missing");
  return { ...value, actor: value.state.accounts.find((a) => a.id === value.actorId) };
}
