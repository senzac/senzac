import { Suspense } from "react";
import { LoginForm } from "../AuthForms";

type SP = Promise<Record<string, string | string[] | undefined>>;

async function Content({ searchParams }: { searchParams: SP }) {
  const sp = await searchParams;
  const rawNext = Array.isArray(sp.next) ? sp.next[0] : sp.next;
  const next =
    rawNext && rawNext.startsWith("/") && !rawNext.startsWith("//")
      ? rawNext
      : "/account";
  const err = Array.isArray(sp.error) ? sp.error[0] : sp.error;

  return (
    <LoginForm
      next={next}
      notice={err ? "Sign in failed. Please try again." : null}
    />
  );
}

export default function LoginPage({ searchParams }: { searchParams: SP }) {
  return (
    <Suspense fallback={<div className="h-96" />}>
      <Content searchParams={searchParams} />
    </Suspense>
  );
}