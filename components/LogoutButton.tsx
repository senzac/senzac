"use client";

import { signOut } from "@/app/(shop)/account/actions";

export default function LogoutButton() {
  return (
    <button
      type="button"
      onClick={async () => {
        await signOut();
        window.location.assign("/");
      }}
      className="text-xs uppercase tracking-wider text-muted underline hover:text-foreground"
    >
      Log out
    </button>
  );
}