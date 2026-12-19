import { StudyLoading } from "../../components/common/StudyLoading";
import { appLocation } from "../../services/routes";
import { recoveryGet, recoverySet, recoveryRemove } from "../../services/recoveryStorage";
import {
  createContext,
  lazy,
  Suspense,
  useContext,
  useEffect,
  useState,
  type ReactNode,
} from "react";
import { loadAdminPermissions } from "../../services/admin";
import { api, startSessionRequests, stopSessionRequests } from "../../services/api";

const PublicEntry = lazy(() => import("../public/PublicEntry"));

const SubjectContext = createContext("");
const AdminContext = createContext(false);
export const useAdminAccess = () => useContext(AdminContext);
export function useSessionSubject() {
  const subject = useContext(SubjectContext);
  if (!subject) throw new Error("An authenticated session is required for account storage.");
  return subject;
}

export function AuthGate({ children }: { children: ReactNode }) {
  const [status, setStatus] = useState<"loading" | "ready" | "anonymous" | "error">("loading");
  const [subject, setSubject] = useState("");
  const [adminAccess, setAdminAccess] = useState(false);
  useEffect(() => {
    const controller = new AbortController();
    api<{ authenticated: boolean; subject?: string }>("/auth/session", {
      signal: controller.signal,
    })
      .then((s) => {
        if (controller.signal.aborted) return;
        if (s.authenticated && s.subject) {
          startSessionRequests();
          const intended = recoveryGet("bandup_return_hash", "session");
          if (intended && ["admin", "settings"].includes(appLocation(intended).route)) {
            recoveryRemove("bandup_return_hash", "session");
            window.location.hash = intended;
          }
          setSubject(s.subject);
          setStatus("ready");
          loadAdminPermissions(controller.signal)
            .then(() => {
              if (!controller.signal.aborted) setAdminAccess(true);
            })
            .catch(() => {
              if (!controller.signal.aborted) setAdminAccess(false);
            });
        } else setStatus("anonymous");
      })
      .catch(() => {
        if (!controller.signal.aborted) setStatus("error");
      });
    const expired = () => {
      stopSessionRequests();
      setAdminAccess(false);
      setSubject("");
      setStatus("anonymous");
    };
    window.addEventListener("bandup:session-expired", expired);
    return () => {
      controller.abort();
      window.removeEventListener("bandup:session-expired", expired);
    };
  }, []);
  if (status === "ready")
    return (
      <SubjectContext.Provider key={subject} value={subject}>
        <AdminContext.Provider value={adminAccess}>{children}</AdminContext.Provider>
      </SubjectContext.Provider>
    );
  if (status === "loading") return <StudyLoading>Checking your session…</StudyLoading>;
  const login = (register = false) => {
    recoverySet("bandup_return_hash", window.location.hash, "session");
    window.location.assign(`/oauth2/authorization/bandup${register ? "?action=register" : ""}`);
  };
  return (
    <Suspense fallback={<StudyLoading>Checking your session…</StudyLoading>}>
      <PublicEntry
        status={status}
        onLogin={() => login()}
        onRegister={() => login(true)}
        onRetry={() => window.location.reload()}
      />
    </Suspense>
  );
}
