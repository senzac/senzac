"use client";

import { useState } from "react";
import Link from "next/link";
import {
  signIn,
  signUp,
  signInWithGoogle,
  requestPasswordReset,
  updatePassword,
  type AuthResult,
} from "./actions";

const inputClass =
  "w-full border border-line bg-white px-3 py-2.5 text-sm outline-none focus:border-foreground";
const buttonClass =
  "w-full bg-foreground py-3 text-sm uppercase tracking-wider text-background disabled:opacity-60";

function Shell({
  title,
  children,
}: {
  title: string;
  children: React.ReactNode;
}) {
  return (
    <div className="mx-auto max-w-md px-4 py-14">
      <h1 className="mb-8 text-center font-brand text-4xl font-semibold uppercase tracking-[0.15em]">
        {title}
      </h1>
      {children}
    </div>
  );
}

function useAuthForm(
  action: (fd: FormData) => Promise<AuthResult>,
  onDone?: (r: AuthResult) => void
) {
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [message, setMessage] = useState<string | null>(null);

  async function onSubmit(e: React.FormEvent<HTMLFormElement>) {
    e.preventDefault();
    setBusy(true);
    setError(null);
    setMessage(null);
    const res = await action(new FormData(e.currentTarget));
    if (res.error) {
      setError(res.error);
      setBusy(false);
      return;
    }
    if (res.next) {
      // Full reload, jate cart/wishlist/header notun login dhore
      window.location.assign(res.next);
      return;
    }
    setMessage(res.message ?? null);
    onDone?.(res);
    setBusy(false);
  }

  return { busy, error, message, onSubmit };
}

function Messages({
  error,
  message,
}: {
  error: string | null;
  message: string | null;
}) {
  return (
    <>
      {error && <p className="text-sm text-red-600">{error}</p>}
      {message && <p className="text-sm text-green-700">{message}</p>}
    </>
  );
}

function GoogleButton({ next }: { next: string }) {
  const [busy, setBusy] = useState(false);
  return (
    <button
      type="button"
      disabled={busy}
      onClick={async () => {
        setBusy(true);
        await signInWithGoogle(next);
      }}
      className="w-full border border-foreground py-3 text-sm uppercase tracking-wider disabled:opacity-60"
    >
      {busy ? "Redirecting..." : "Continue with Google"}
    </button>
  );
}

export function LoginForm({
  next,
  notice,
}: {
  next: string;
  notice: string | null;
}) {
  const { busy, error, message, onSubmit } = useAuthForm(signIn);

  return (
    <Shell title="Log in">
      {notice && <p className="mb-4 text-center text-sm text-red-600">{notice}</p>}
      <form onSubmit={onSubmit} className="space-y-4">
        <input type="hidden" name="next" value={next} />
        <input
          name="email"
          type="email"
          required
          autoComplete="email"
          placeholder="Email"
          className={inputClass}
        />
        <input
          name="password"
          type="password"
          required
          autoComplete="current-password"
          placeholder="Password"
          className={inputClass}
        />
        <Messages error={error} message={message} />
        <button type="submit" disabled={busy} className={buttonClass}>
          {busy ? "Logging in..." : "Log in"}
        </button>
      </form>

      <p className="mt-3 text-right text-xs">
        <Link href="/account/forgot-password" className="underline">
          Forgot password?
        </Link>
      </p>

      <div className="my-6 flex items-center gap-3 text-xs text-muted">
        <span className="h-px flex-1 bg-line" />
        or
        <span className="h-px flex-1 bg-line" />
      </div>

      <GoogleButton next={next} />

      <p className="mt-8 text-center text-sm text-muted">
        New to SENZAC?{" "}
        <Link
          href={`/account/register?next=${encodeURIComponent(next)}`}
          className="underline"
        >
          Create an account
        </Link>
      </p>
    </Shell>
  );
}

export function RegisterForm({ next }: { next: string }) {
  const { busy, error, message, onSubmit } = useAuthForm(signUp);

  return (
    <Shell title="Create account">
      <form onSubmit={onSubmit} className="space-y-4">
        <input
          name="full_name"
          required
          autoComplete="name"
          placeholder="Full name"
          className={inputClass}
        />
        <input
          name="email"
          type="email"
          required
          autoComplete="email"
          placeholder="Email"
          className={inputClass}
        />
        <input
          name="phone"
          type="tel"
          inputMode="tel"
          autoComplete="tel"
          placeholder="Mobile number (optional)"
          className={inputClass}
        />
        <input
          name="password"
          type="password"
          required
          minLength={8}
          autoComplete="new-password"
          placeholder="Password (min 8 characters)"
          className={inputClass}
        />
        <input
          name="confirm"
          type="password"
          required
          minLength={8}
          autoComplete="new-password"
          placeholder="Confirm password"
          className={inputClass}
        />
        <Messages error={error} message={message} />
        <button type="submit" disabled={busy} className={buttonClass}>
          {busy ? "Creating account..." : "Create account"}
        </button>
      </form>

      <div className="my-6 flex items-center gap-3 text-xs text-muted">
        <span className="h-px flex-1 bg-line" />
        or
        <span className="h-px flex-1 bg-line" />
      </div>

      <GoogleButton next={next} />

      <p className="mt-8 text-center text-sm text-muted">
        Already have an account?{" "}
        <Link
          href={`/account/login?next=${encodeURIComponent(next)}`}
          className="underline"
        >
          Log in
        </Link>
      </p>
    </Shell>
  );
}

export function ForgotForm() {
  const { busy, error, message, onSubmit } = useAuthForm(requestPasswordReset);

  return (
    <Shell title="Reset password">
      <form onSubmit={onSubmit} className="space-y-4">
        <input
          name="email"
          type="email"
          required
          autoComplete="email"
          placeholder="Your email"
          className={inputClass}
        />
        <Messages error={error} message={message} />
        <button type="submit" disabled={busy} className={buttonClass}>
          {busy ? "Sending..." : "Send reset link"}
        </button>
      </form>
      <p className="mt-8 text-center text-sm text-muted">
        <Link href="/account/login" className="underline">
          Back to log in
        </Link>
      </p>
    </Shell>
  );
}

export function ResetForm() {
  const { busy, error, message, onSubmit } = useAuthForm(updatePassword);

  return (
    <Shell title="New password">
      <form onSubmit={onSubmit} className="space-y-4">
        <input
          name="password"
          type="password"
          required
          minLength={8}
          autoComplete="new-password"
          placeholder="New password"
          className={inputClass}
        />
        <input
          name="confirm"
          type="password"
          required
          minLength={8}
          autoComplete="new-password"
          placeholder="Confirm new password"
          className={inputClass}
        />
        <Messages error={error} message={message} />
        <button type="submit" disabled={busy} className={buttonClass}>
          {busy ? "Saving..." : "Update password"}
        </button>
      </form>
    </Shell>
  );
}