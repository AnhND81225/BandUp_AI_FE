import { tr } from "../../i18n";
import { Brand } from "../../components/common/Brand";
import { ActionPillButton } from "../../components/common/ActionPillButton";

export type SessionStatus = "loading" | "anonymous" | "error";

export function LoginView({
  status,
  onLogin,
  onRegister,
  onRetry,
  onBack,
}: {
  status: SessionStatus;
  onLogin: () => void;
  onRegister: () => void;
  onRetry: () => void;
  onBack: () => void;
}) {
  return (
    <main className="public-login">
      <div className="public-login-card animate-login-rise">
        <section className="public-login-content" aria-labelledby="login-title">
          <div className="flex items-center justify-between gap-2 flex-wrap">
            <button type="button" className="public-back" onClick={onBack}>
              {tr("← Back to introduction")}
            </button>
          </div>
          <div className="public-login-form">
            <Brand />
            <span className="public-eyebrow">{tr("Your learning workspace")}</span>
            <h1 id="login-title" tabIndex={-1}>
              {tr("Welcome to BandUp AI")}
            </h1>
            <p>{tr("Sign in to pick up where you left off.")}</p>
            {status === "error" ? (
              <div className="public-auth-error">
                <p role="alert">{tr("Unable to reach the backend. Please retry.")}</p>
                <ActionPillButton label={tr("Retry")} onClick={onRetry} />
              </div>
            ) : (
              <>
                {status === "loading" ? <p role="status">{tr("Checking your session…")}</p> : null}
                <ActionPillButton
                  label={tr("Sign in")}
                  disabled={status === "loading"}
                  onClick={onLogin}
                  className="w-full"
                />
                <button
                  type="button"
                  className="public-back"
                  disabled={status === "loading"}
                  onClick={onRegister}
                >
                  {tr("New here? Create an account")}
                </button>
              </>
            )}
            <p className="public-login-note">
              {tr("Continue through BandUp’s secure sign-in service.")}
            </p>
          </div>
          <p className="public-login-bottom">{tr("Your practice. Your learning record.")}</p>
        </section>
      </div>
    </main>
  );
}
