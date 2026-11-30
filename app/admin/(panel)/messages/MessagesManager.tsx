"use client";

import { useState } from "react";
import { useRouter } from "next/navigation";
import type { ChatSettings } from "@/lib/chat-types";
import { setMessageRead, deleteMessage, saveChatSettings } from "./actions";

export type MessageRow = {
  id: string;
  name: string;
  contact: string;
  message: string;
  is_read: boolean;
  created_at: string;
};

const inputClass =
  "w-full border border-line bg-white px-3 py-2 text-sm outline-none focus:border-foreground";

function fmt(iso: string) {
  return new Date(iso).toLocaleString("en-GB", {
    timeZone: "Asia/Dhaka",
    dateStyle: "medium",
    timeStyle: "short",
  });
}

function ChatSettingsForm({ initial }: { initial: ChatSettings }) {
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [saved, setSaved] = useState(false);

  async function onSubmit(e: React.FormEvent<HTMLFormElement>) {
    e.preventDefault();
    setBusy(true);
    setError(null);
    setSaved(false);
    const res = await saveChatSettings(new FormData(e.currentTarget));
    if (res.error) setError(res.error);
    else setSaved(true);
    setBusy(false);
  }

  return (
    <form
      onSubmit={onSubmit}
      className="mb-10 max-w-xl space-y-4 border border-line bg-white p-5"
    >
      <h2 className="text-sm font-medium uppercase tracking-wider">
        Message button settings
      </h2>

      <label className="flex items-center gap-2 text-sm">
        <input name="enabled" type="checkbox" defaultChecked={initial.enabled} />
        Show the message button on the website
      </label>

      <div>
        <label className="mb-1 block text-sm">WhatsApp number</label>
        <input
          name="whatsapp"
          defaultValue={initial.whatsapp}
          placeholder="01XXXXXXXXX"
          className={inputClass}
        />
      </div>

      <div>
        <label className="mb-1 block text-sm">
          Facebook page username (Messenger)
        </label>
        <input
          name="messenger"
          defaultValue={initial.messenger}
          placeholder="senzac.official"
          className={inputClass}
        />
        <p className="mt-1 text-xs text-muted">
          Tomar page-er link (facebook.com/XXXX) er XXXX ongsho. Link-o paste
          korle cholbe. Phone number Settings theke ashbe.
        </p>
      </div>

      {error && <p className="text-sm text-red-600">{error}</p>}
      {saved && <p className="text-sm text-green-700">Saved.</p>}

      <button
        type="submit"
        disabled={busy}
        className="bg-foreground px-6 py-2.5 text-sm uppercase tracking-wider text-background disabled:opacity-60"
      >
        {busy ? "Saving..." : "Save"}
      </button>
    </form>
  );
}

function MessageCard({ m }: { m: MessageRow }) {
  const router = useRouter();
  const [busy, setBusy] = useState(false);

  const isEmail = m.contact.includes("@");
  const reply = isEmail
    ? `mailto:${m.contact}`
    : `https://wa.me/88${m.contact}`;

  async function toggle() {
    setBusy(true);
    await setMessageRead(m.id, !m.is_read);
    router.refresh();
    setBusy(false);
  }

  async function remove() {
    if (!window.confirm("Delete this message?")) return;
    setBusy(true);
    await deleteMessage(m.id);
    router.refresh();
    setBusy(false);
  }

  return (
    <li className={`space-y-3 p-4 ${m.is_read ? "" : "bg-[#fafaf5]"}`}>
      <div className="flex flex-wrap items-center gap-3 text-sm">
        {!m.is_read && (
          <span className="h-2 w-2 rounded-full bg-foreground" aria-label="Unread" />
        )}
        <span className="font-medium">{m.name}</span>
        <span className="text-muted">{m.contact}</span>
        <span className="ml-auto text-xs text-muted">{fmt(m.created_at)}</span>
      </div>
      <p className="whitespace-pre-line text-sm leading-6">{m.message}</p>
      <div className="flex flex-wrap gap-2">
        <a
          href={reply}
          target="_blank"
          rel="noopener noreferrer"
          className="border border-line px-3 py-1.5 text-[11px] uppercase tracking-wider hover:bg-foreground hover:text-background"
        >
          {isEmail ? "Reply by email" : "Reply on WhatsApp"}
        </a>
        <button
          type="button"
          onClick={toggle}
          disabled={busy}
          className="underline"
        >
          {m.is_read ? "Mark unread" : "Mark read"}
        </button>
        <button
          type="button"
          onClick={remove}
          disabled={busy}
          className="text-red-600 underline"
        >
          Delete
        </button>
      </div>
    </li>
  );
}

export default function MessagesManager({
  messages,
  chat,
}: {
  messages: MessageRow[];
  chat: ChatSettings;
}) {
  return (
    <div>
      <ChatSettingsForm initial={chat} />

      {messages.length === 0 ? (
        <p className="text-sm text-muted">No messages yet.</p>
      ) : (
        <ul className="max-w-3xl divide-y divide-line border border-line bg-white">
          {messages.map((m) => (
            <MessageCard key={m.id + String(m.is_read)} m={m} />
          ))}
        </ul>
      )}
    </div>
  );
}