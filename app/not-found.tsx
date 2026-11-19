import Link from "next/link";
import Image from "next/image";

export default function NotFound() {
  return (
    <main className="flex min-h-screen flex-col items-center justify-center gap-6 px-4 text-center">
      <Image src="/logo/icon-black.svg" alt="" width={64} height={64} />
      <h1 className="font-brand text-5xl font-semibold uppercase tracking-[0.15em]">
        Page not found
      </h1>
      <p className="max-w-sm text-sm text-muted">
        The page you are looking for does not exist or has been moved.
      </p>
      <Link
        href="/"
        className="bg-foreground px-8 py-3 text-sm uppercase tracking-wider text-background"
      >
        Back to home
      </Link>
    </main>
  );
}