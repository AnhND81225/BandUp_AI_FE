import { Brand } from "../../components/common/Brand";
import { ActionPillButton } from "../../components/common/ActionPillButton";
import { LoginIllustration } from "./LoginIllustration";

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
        <aside className="public-login-art">
          <button type="button" className="public-brand" onClick={onBack}>
            <Brand />
          </button>
          <div>
            <h2>
              A clearer next step
              <br />
              starts here.
            </h2>
            <p>
              Your study plan, saved Writing work,
              <br />
              and Speaking practice, together.
            </p>
          </div>
          <LoginIllustration />
          <p className="public-login-caption">Reviewed practice · Saved learning work</p>
        </aside>
        <section className="public-login-content" aria-labelledby="login-title">
          <button type="button" className="public-back" onClick={onBack}>
            ← Back to introduction
          </button>
          <div className="public-login-form">
            <span className="public-eyebrow">Your learning workspace</span>
            <h1 id="login-title" tabIndex={-1}>
              Welcome to BandUp AI
            </h1>
            <p>Sign in to pick up where you left off.</p>
            {status === "error" ? (
              <div className="public-auth-error">
                <p role="alert">Unable to reach the backend. Please retry.</p>
                <ActionPillButton label="Retry" onClick={onRetry} />
              </div>
            ) : (
              <>
                {status === "loading" ? <p role="status">Checking your session…</p> : null}
                <ActionPillButton
                  label="Sign in"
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
                  New here? Create an account
                </button>
              </>
            )}
            <p className="public-login-note">Continue through BandUp’s secure sign-in service.</p>
          </div>
          <p className="public-login-bottom">Your practice. Your learning record.</p>
        </section>
      </div>
    </main>
  );
}
