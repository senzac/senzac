import { Suspense } from "react";
import { RegisterForm } from "../AuthForms";

type SP = Promise<Record<string, string | string[] | undefined>>;

async function Content({ searchParams }: { searchParams: SP }) {
  const sp = await searchParams;
  const rawNext = Array.isArray(sp.next) ? sp.next[0] : sp.next;
  const next =
    rawNext && rawNext.startsWith("/") && !rawNext.startsWith("//")
      ? rawNext
      : "/account";
  return <RegisterForm next={next} />;
}

export default function RegisterPage({ searchParams }: { searchParams: SP }) {
  return (
    <Suspense fallback={<div className="h-96" />}>
      <Content searchParams={searchParams} />
    </Suspense>
  );
}