"use client";
import { useState } from "react";
import { useRouter } from "next/navigation";
import { Check, LoaderCircle } from "lucide-react";
export function MarkNotificationRead({ id }: { id: string }) {
  const router = useRouter();
  const [busy, setBusy] = useState(false);
  async function mark() {
    setBusy(true);
    try {
      const res = await fetch(
        `/api/backend/notifications/${encodeURIComponent(id)}/read`,
        { method: "PATCH" },
      );
      if (res.ok) {
        window.dispatchEvent(new Event("merchant-notifications-changed"));
        router.refresh();
      }
    } finally {
      setBusy(false);
    }
  }
  return (
    <button
      onClick={mark}
      disabled={busy}
      title="Mark as read"
      aria-label="Mark notification as read"
      className="ml-2 inline-flex size-8 items-center justify-center rounded-lg border border-slate-200 bg-white text-slate-500 hover:text-emerald-600 disabled:opacity-60"
    >
      {busy ? (
        <LoaderCircle className="size-3.5 animate-spin" />
      ) : (
        <Check className="size-3.5" />
      )}
    </button>
  );
}
export function MarkAllNotificationsRead() {
  const router = useRouter();
  const [busy, setBusy] = useState(false);
  const [message, setMessage] = useState("");
  async function markAll() {
    setBusy(true);
    setMessage("");
    try {
      const res = await fetch("/api/backend/notifications/read-all", {
        method: "PATCH",
      });
      if (!res.ok) {
        setMessage("Could not update notifications.");
        return;
      }
      window.dispatchEvent(new Event("merchant-notifications-changed"));
      router.refresh();
    } catch {
      setMessage("Notification service unavailable.");
    } finally {
      setBusy(false);
    }
  }
  return (
    <div className="flex items-center gap-3">
      {message && (
        <span role="alert" className="text-xs text-rose-700">
          {message}
        </span>
      )}
      <button
        onClick={markAll}
        disabled={busy}
        className="inline-flex h-9 items-center gap-2 rounded-lg border border-slate-200 bg-white px-3 text-xs font-medium text-slate-600 hover:bg-slate-50 disabled:opacity-60"
      >
        {busy && <LoaderCircle className="size-3.5 animate-spin" />}Mark all
        read
      </button>
    </div>
  );
}
