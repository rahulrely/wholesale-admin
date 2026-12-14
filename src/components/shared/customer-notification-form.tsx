"use client";

import { useState, type FormEvent } from "react";
import { Bell, LoaderCircle } from "lucide-react";

const notificationTypes = [
  "CREDIT_DUE",
  "INVOICE_GENERATED",
  "DELIVERY_UPDATE",
  "PROMOTION",
  "ACCOUNT_UPDATE",
] as const;

type JsonRecord = Record<string, unknown>;
function isRecord(value: unknown): value is JsonRecord {
  return typeof value === "object" && value !== null && !Array.isArray(value);
}
function responseMessage(value: unknown): string {
  if (!isRecord(value)) return "The notification could not be sent.";
  if (typeof value.message === "string") return value.message;
  if (Array.isArray(value.message))
    return value.message
      .filter((part): part is string => typeof part === "string")
      .join(" ");
  if (isRecord(value.error) && typeof value.error.message === "string")
    return value.error.message;
  return "The notification could not be sent.";
}

export function CustomerNotificationForm({
  customerId,
}: {
  customerId: string;
}) {
  const [open, setOpen] = useState(false);
  const [type, setType] =
    useState<(typeof notificationTypes)[number]>("ACCOUNT_UPDATE");
  const [title, setTitle] = useState("");
  const [body, setBody] = useState("");
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState("");
  const [notice, setNotice] = useState("");

  async function submit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    setError("");
    setNotice("");
    setBusy(true);
    try {
      const response = await fetch(
        `/api/backend/notifications/customers/${encodeURIComponent(customerId)}`,
        {
          method: "POST",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify({
            type,
            title: title.trim(),
            body: body.trim(),
            data: {},
          }),
        },
      );
      const result: unknown = await response.json().catch(() => null);
      if (!response.ok || (isRecord(result) && result.success === false)) {
        setError(responseMessage(result));
        return;
      }
      setTitle("");
      setBody("");
      setNotice("Notification saved to the customer’s inbox.");
    } catch {
      setError(
        "The notification service could not be reached. Please try again.",
      );
    } finally {
      setBusy(false);
    }
  }

  return (
    <section className="w-full sm:w-auto">
      <button
        type="button"
        onClick={() => {
          setOpen((value) => !value);
          setError("");
        }}
        aria-expanded={open}
        className="inline-flex h-10 items-center gap-2 rounded-lg border border-slate-200 bg-white px-4 text-sm font-semibold text-slate-700 hover:border-indigo-200 hover:bg-indigo-50"
      >
        <Bell className="size-4" />
        {open ? "Close notification" : "Send notification"}
      </button>
      {notice && !open && (
        <p role="status" className="mt-2 text-right text-xs text-emerald-700">
          {notice}
        </p>
      )}
      {open && (
        <form
          onSubmit={submit}
          className="mt-4 w-full rounded-2xl border border-slate-200 bg-white p-5 sm:min-w-[440px] sm:p-6"
        >
          <h3 className="font-semibold text-slate-900">
            Send customer notification
          </h3>
          <p className="mt-1 text-sm text-slate-500">
            This is saved to the customer’s Android notification inbox. It does
            not send a push notification.
          </p>
          <div className="mt-4 space-y-4">
            <label className="block text-sm font-medium text-slate-700">
              Type
              <select
                value={type}
                onChange={(event) => setType(event.target.value as typeof type)}
                className="mt-1.5 h-10 w-full rounded-lg border border-slate-200 bg-white px-3 text-sm"
              >
                {notificationTypes.map((value) => (
                  <option key={value} value={value}>
                    {value.replaceAll("_", " ")}
                  </option>
                ))}
              </select>
            </label>
            <label className="block text-sm font-medium text-slate-700">
              Title
              <input
                required
                maxLength={120}
                value={title}
                onChange={(event) => setTitle(event.target.value)}
                className="mt-1.5 h-10 w-full rounded-lg border border-slate-200 px-3 text-sm"
              />
            </label>
            <label className="block text-sm font-medium text-slate-700">
              Message
              <textarea
                required
                maxLength={2000}
                rows={4}
                value={body}
                onChange={(event) => setBody(event.target.value)}
                className="mt-1.5 w-full rounded-lg border border-slate-200 px-3 py-2 text-sm"
              />
            </label>
          </div>
          {error && (
            <p role="alert" className="mt-4 text-sm text-rose-700">
              {error}
            </p>
          )}
          {notice && (
            <p role="status" className="mt-4 text-sm text-emerald-700">
              {notice}
            </p>
          )}
          <div className="mt-5 flex justify-end gap-2 border-t border-slate-100 pt-4">
            <button
              type="button"
              onClick={() => setOpen(false)}
              className="rounded-lg px-4 py-2.5 text-sm text-slate-600"
            >
              Cancel
            </button>
            <button
              disabled={busy}
              className="inline-flex items-center gap-2 rounded-lg bg-indigo-600 px-4 py-2.5 text-sm font-semibold text-white disabled:opacity-60"
            >
              {busy && <LoaderCircle className="size-4 animate-spin" />}
              {busy ? "Sending…" : "Send notification"}
            </button>
          </div>
        </form>
      )}
    </section>
  );
}
