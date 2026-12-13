"use client";

import { Eye, EyeOff } from "lucide-react";
import { FormEvent, useEffect, useRef, useState, useSyncExternalStore } from "react";
import { runReducedSafeMotion } from "@/lib/motion/gsap";
import {
  formatAuthError,
  signInWithEmail,
  signInWithGoogle,
  signUpWithEmail,
} from "@/lib/firebase/auth";

type AuthMode = "signin" | "signup";

const emptySubscribe = () => () => {};

function GoogleMark() {
  return (
    <svg width="18" height="18" viewBox="0 0 24 24" aria-hidden="true">
      <path
        fill="#4285F4"
        d="M23.745 12.27c0-.7-.06-1.4-.19-2.07H12v4.51h6.6c-.29 1.52-1.14 2.82-2.4 3.68v3.05h3.88c2.27-2.09 3.665-5.17 3.665-9.17Z"
      />
      <path
        fill="#34A853"
        d="M12 24c3.24 0 5.95-1.08 7.93-2.91l-3.88-3.05c-1.08.72-2.45 1.16-4.05 1.16-3.12 0-5.77-2.11-6.72-4.96H1.29v3.14C3.26 21.3 7.31 24 12 24Z"
      />
      <path
        fill="#FBBC05"
        d="M5.28 14.24c-.24-.72-.38-1.49-.38-2.24s.14-1.52.38-2.24V6.62H1.29C.47 8.24 0 10.06 0 12s.47 3.76 1.29 5.38l3.99-3.14Z"
      />
      <path
        fill="#EA4335"
        d="M12 4.75c1.77 0 3.35.61 4.6 1.8l3.42-3.42C17.95 1.19 15.24 0 12 0 7.31 0 3.26 2.7 1.29 6.62l3.99 3.14c.95-2.85 3.6-4.96 6.72-4.96Z"
      />
    </svg>
  );
}

export function AuthCard() {
  const urlSearch = useSyncExternalStore(
    emptySubscribe,
    () => window.location.search,
    () => ""
  );
  const urlMode: AuthMode =
    new URLSearchParams(urlSearch).get("mode") === "signup"
      ? "signup"
      : "signin";
  const [modeOverride, setModeOverride] = useState<AuthMode | null>(null);
  const mode = modeOverride ?? urlMode;
  const setMode = (nextMode: AuthMode) => setModeOverride(nextMode);
  const [displayName, setDisplayName] = useState("");
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [showPassword, setShowPassword] = useState(false);
  const [submitting, setSubmitting] = useState(false);
  const [googleSubmitting, setGoogleSubmitting] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const displayNameFieldRef = useRef<HTMLDivElement | null>(null);

  useEffect(() => {
    if (mode !== "signup" || !displayNameFieldRef.current) return;
    const el = displayNameFieldRef.current;
    return runReducedSafeMotion(el, (g) => {
      g.fromTo(
        el,
        { opacity: 0, y: 6 },
        {
          opacity: 1,
          y: 0,
          duration: 0.22,
          ease: "power2.out",
          clearProps: "transform,opacity",
        }
      );
    });
  }, [mode]);

  const busy = submitting || googleSubmitting;

  async function handleSubmit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    setError(null);

    if (!email.trim()) {
      setError("Write an email address with an @.");
      return;
    }
    if (password.length < 6) {
      setError("Write a password of at least 6 characters.");
      return;
    }

    setSubmitting(true);
    try {
      if (mode === "signup") {
        await signUpWithEmail({ email, password, displayName });
      } else {
        await signInWithEmail({ email, password });
      }
    } catch (err) {
      setError(formatAuthError(err));
    } finally {
      setSubmitting(false);
    }
  }

  async function handleGoogleSignIn() {
    setError(null);
    setGoogleSubmitting(true);
    try {
      await signInWithGoogle();
    } catch (err) {
      setError(formatAuthError(err));
    } finally {
      setGoogleSubmitting(false);
    }
  }

  return (
    <div className="wrap workspace-shell">
      <div className="workspace-auth-wrap">
        <div className="workspace-auth-intro">
          <p className="t-label muted">Student sign-in</p>
          <h1>Sign in to open your college routine</h1>
          <p className="t-lead">
            Authenticate with Google or Email and Password, then connect your
            Delhi University college roll number to pull today&apos;s classes
            and monthly attendance.
          </p>
          <ul className="rows rows--spec">
            <li>
              <span className="rows__name">Step 1</span>
              <span className="rows__value">Sign in with Google or Email</span>
            </li>
            <li>
              <span className="rows__name">Step 2</span>
              <span className="rows__value">
                Enter college roll no., name, and portal login
              </span>
            </li>
            <li>
              <span className="rows__name">Step 3</span>
              <span className="rows__value">
                View daily periods, rooms, teachers &amp; attendance
              </span>
            </li>
          </ul>
        </div>

        <div className="card workspace-auth-card">
          <div
            className="tabs workspace-tabs"
            role="tablist"
            aria-label="Account mode"
          >
            <button
              type="button"
              role="tab"
              aria-selected={mode === "signin"}
              className="tab"
              onClick={() => {
                setMode("signin");
                setError(null);
              }}
            >
              Sign in
            </button>
            <button
              type="button"
              role="tab"
              aria-selected={mode === "signup"}
              className="tab"
              onClick={() => {
                setMode("signup");
                setError(null);
              }}
            >
              Create account
            </button>
          </div>

          <button
            type="button"
            disabled={busy}
            onClick={handleGoogleSignIn}
            className="btn btn--secondary sa-btn-full"
          >
            <GoogleMark />
            {googleSubmitting
              ? "Opening Google sign-in..."
              : "Continue with Google"}
          </button>

          <div className="sa-auth-divider">or use email and password</div>

          <form onSubmit={handleSubmit} className="sa-form" noValidate>
            {mode === "signup" && (
              <div ref={displayNameFieldRef} className="field field--full">
                <label htmlFor="display-name">Display name</label>
                <input
                  id="display-name"
                  type="text"
                  autoComplete="name"
                  maxLength={80}
                  value={displayName}
                  onChange={(e) => setDisplayName(e.target.value)}
                />
              </div>
            )}

            <div className="field field--full">
              <label htmlFor="email">Email</label>
              <input
                id="email"
                type="email"
                required
                autoComplete="email"
                inputMode="email"
                value={email}
                onChange={(e) => setEmail(e.target.value)}
              />
            </div>

            <div className="field field--full">
              <label htmlFor="password">Password</label>
              <div className="password-row">
                <input
                  id="password"
                  type={showPassword ? "text" : "password"}
                  required
                  minLength={6}
                  autoComplete={
                    mode === "signup" ? "new-password" : "current-password"
                  }
                  value={password}
                  onChange={(e) => setPassword(e.target.value)}
                />
                <button
                  type="button"
                  className="password-toggle"
                  aria-label={showPassword ? "Hide password" : "Show password"}
                  onClick={() => setShowPassword((prev) => !prev)}
                >
                  {showPassword ? <EyeOff size={18} /> : <Eye size={18} />}
                </button>
              </div>
            </div>

            {error && (
              <div role="alert" className="sa-form__alert">
                {error}
              </div>
            )}

            <div className="btn-row">
              <button
                type="submit"
                disabled={busy}
                className="btn btn--primary sa-btn-full"
              >
                {submitting
                  ? mode === "signup"
                    ? "Creating account..."
                    : "Signing in..."
                  : mode === "signup"
                    ? "Create account"
                    : "Sign in with email"}
              </button>
            </div>
          </form>
        </div>
      </div>
    </div>
  );
}
