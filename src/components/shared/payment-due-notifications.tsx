"use client";

import { useMemo, useState } from "react";
import { Bell, LoaderCircle } from "lucide-react";

export type DueRecipient = {
  id: string;
  customerCode: string;
  name: string;
  balanceDue: number;
};
type ApiRecord = Record<string, unknown>;

function isRecord(value: unknown): value is ApiRecord {
  return typeof value === "object" && value !== null && !Array.isArray(value);
}
function money(value: number): string {
  return new Intl.NumberFormat("en-IN", {
    style: "currency",
    currency: "INR",
    minimumFractionDigits: 2,
  }).format(value);
}
function message(value: unknown): string {
  let text = "The reminder could not be sent.";
  if (isRecord(value) && typeof value.message === "string") text = value.message;
  else if (isRecord(value) && Array.isArray(value.message))
    text = value.message
      .filter((item): item is string => typeof item === "string")
      .join(" ");
  else if (isRecord(value) && isRecord(value.error) && typeof value.error.message === "string") text = value.error.message;
  if (/Cannot POST\s+\/api\/v1\/notifications\/customers\//i.test(text)) return "The backend does not currently expose the customer notification endpoint. See docs/backend-api-requirements.md.";
  return text.replace(/\b[0-9a-f]{8}-[0-9a-f]{4}-[1-8][0-9a-f]{3}-[89ab][0-9a-f]{3}-[0-9a-f]{12}\b/gi, "[record id]");
}

async function sendReminder(recipient: DueRecipient): Promise<string | null> {
  try {
    const response = await fetch(
      `/api/backend/notifications/customers/${encodeURIComponent(recipient.id)}`,
      {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          type: "CREDIT_DUE",
          title: "Payment due",
          body: `Your outstanding balance is ${money(recipient.balanceDue)}. Please review your ledger and arrange payment.`,
          data: {
            event: "PAYMENT_DUE_REMINDER",
            balanceDue: recipient.balanceDue.toFixed(2),
          },
        }),
      },
    );
    const result: unknown = await response.json().catch(() => null);
    return response.ok && !(isRecord(result) && result.success === false)
      ? null
      : message(result);
  } catch {
    return "Notification service is unavailable.";
  }
}

export function CustomerPaymentDueNotification({
  recipient,
}: {
  recipient: DueRecipient;
}) {
  const [open, setOpen] = useState(false);
  const [busy, setBusy] = useState(false);
  const [result, setResult] = useState("");
  const [error, setError] = useState("");
  async function send() {
    if (busy) return;
    setBusy(true);
    setError("");
    setResult("");
    const failure = await sendReminder(recipient);
    if (failure) setError(failure);
    else {
      setResult("Payment due reminder saved to the customer’s inbox.");
      setOpen(false);
    }
    setBusy(false);
  }
  if (recipient.balanceDue <= 0) return null;
  return (
    <div>
      <button
        type="button"
        onClick={() => {
          setOpen((value) => !value);
          setError("");
        }}
        className="inline-flex h-10 items-center gap-2 rounded-lg border border-amber-300 bg-white px-4 text-sm font-semibold text-amber-800 hover:bg-amber-50"
      >
        <Bell className="size-4" />
        Payment due reminder
      </button>
      {result && (
        <p role="status" className="mt-2 text-right text-xs text-emerald-700">
          {result}
        </p>
      )}
      {open && (
        <div className="fixed inset-0 z-50 grid place-items-center bg-slate-950/45 p-4">
          <section
            role="dialog"
            aria-modal="true"
            aria-labelledby="single-due-title"
            className="w-full max-w-md rounded-2xl bg-white p-6 shadow-2xl"
          >
            <h3
              id="single-due-title"
              className="text-lg font-semibold text-slate-900"
            >
              Send payment due reminder?
            </h3>
            <p className="mt-2 text-sm text-slate-600">
              {recipient.customerCode} · {recipient.name}
            </p>
            <p className="mt-3 rounded-xl bg-amber-50 p-4 text-sm text-amber-900">
              Outstanding balance:{" "}
              <strong>{money(recipient.balanceDue)}</strong>
            </p>
            <p className="mt-3 text-xs text-slate-500">
              This will save a CREDIT_DUE notification to the customer’s Android
              inbox. It will not send a push notification.
            </p>
            {error && (
              <p role="alert" className="mt-3 text-sm text-rose-700">
                {error}
              </p>
            )}
            <div className="mt-6 flex justify-end gap-2">
              <button
                type="button"
                onClick={() => setOpen(false)}
                className="rounded-lg px-4 py-2.5 text-sm text-slate-600"
              >
                Cancel
              </button>
              <button
                type="button"
                onClick={send}
                disabled={busy}
                className="inline-flex items-center gap-2 rounded-lg bg-amber-600 px-4 py-2.5 text-sm font-semibold text-white hover:bg-amber-700 disabled:opacity-60"
              >
                {busy && <LoaderCircle className="size-4 animate-spin" />}
                {busy ? "Sending…" : "Send reminder"}
              </button>
            </div>
          </section>
        </div>
      )}
    </div>
  );
}

export function BulkPaymentDueNotifications({
  recipients,
}: {
  recipients: DueRecipient[];
}) {
  const [open, setOpen] = useState(false);
  const [busy, setBusy] = useState(false);
  const [progress, setProgress] = useState(0);
  const [summary, setSummary] = useState("");
  const [failures, setFailures] = useState<
    Array<{ customerCode: string; message: string }>
  >([]);
  const sortedRecipients = useMemo(
    () =>
      [...recipients]
        .filter((item) => item.balanceDue > 0)
        .sort((a, b) => b.balanceDue - a.balanceDue),
    [recipients],
  );

  async function sendAll() {
    if (busy || !sortedRecipients.length) return;
    setBusy(true);
    setProgress(0);
    setSummary("");
    setFailures([]);
    const failed: Array<{ customerCode: string; message: string }> = [];
    let sent = 0;
    for (let index = 0; index < sortedRecipients.length; index++) {
      const recipient = sortedRecipients[index];
      const error = await sendReminder(recipient);
      if (error)
        failed.push({ customerCode: recipient.customerCode, message: error });
      else sent++;
      setProgress(index + 1);
    }
    setFailures(failed);
    setSummary(
      `${sent} of ${sortedRecipients.length} payment due reminders saved to customer inboxes.`,
    );
    setBusy(false);
  }

  return (
    <section className="flex flex-col gap-3 rounded-2xl border border-amber-200 bg-amber-50/70 p-4 sm:flex-row sm:items-center sm:justify-between sm:px-5">
      <div>
        <p className="text-sm font-semibold text-slate-900">
          Payment due reminders
        </p>
        <p className="mt-0.5 text-xs text-slate-600">
          {sortedRecipients.length} customers with a positive balance, sorted
          highest due first.
        </p>
        {summary && (
          <p
            role="status"
            className="mt-1 text-xs font-medium text-emerald-700"
          >
            {summary}
          </p>
        )}
      </div>
      <button
        type="button"
        disabled={!sortedRecipients.length || busy}
        onClick={() => {
          setOpen(true);
          setFailures([]);
        }}
        className="inline-flex h-10 shrink-0 items-center justify-center gap-2 rounded-lg bg-amber-600 px-4 text-sm font-semibold text-white hover:bg-amber-700 disabled:cursor-not-allowed disabled:opacity-50"
      >
        <Bell className="size-4" />
        Send to all due customers
      </button>
      {open && (
        <div className="fixed inset-0 z-50 grid place-items-center bg-slate-950/45 p-4">
          <section
            role="dialog"
            aria-modal="true"
            aria-labelledby="bulk-due-title"
            className="max-h-[90vh] w-full max-w-2xl overflow-hidden rounded-2xl bg-white shadow-2xl"
          >
            <header className="border-b border-slate-100 p-5 sm:p-6">
              <h3
                id="bulk-due-title"
                className="text-lg font-semibold text-slate-900"
              >
                Send payment reminders
              </h3>
              <p className="mt-1 text-sm text-slate-500">
                One CREDIT_DUE inbox notification will be sent to each listed
                customer. No push notification is sent.
              </p>
            </header>
            <div className="max-h-[48vh] overflow-y-auto p-5 sm:p-6">
              <ol className="space-y-2">
                {sortedRecipients.map((recipient, index) => (
                  <li
                    key={recipient.id}
                    className="flex items-center justify-between gap-4 rounded-lg border border-slate-100 px-3 py-2.5 text-sm"
                  >
                    <span className="min-w-0 truncate">
                      <span className="mr-2 text-slate-400">{index + 1}.</span>
                      <span className="font-medium text-slate-800">
                        {recipient.customerCode}
                      </span>
                      <span className="ml-2 text-slate-500">
                        {recipient.name}
                      </span>
                    </span>
                    <span className="shrink-0 font-semibold text-amber-800">
                      {money(recipient.balanceDue)}
                    </span>
                  </li>
                ))}
              </ol>
            </div>
            <footer className="border-t border-slate-100 p-5 sm:p-6">
              {busy && (
                <div className="mb-3 flex items-center gap-2 text-sm text-slate-600">
                  <LoaderCircle className="size-4 animate-spin" />
                  Sending {progress} of {sortedRecipients.length}…
                </div>
              )}
              {failures.length > 0 && (
                <div className="mb-3 max-h-32 overflow-y-auto rounded-lg bg-rose-50 p-3 text-sm text-rose-800">
                  <p className="font-semibold">
                    Some reminders could not be sent:
                  </p>
                  <ul className="mt-1 list-inside list-disc">
                    {failures.map((item) => (
                      <li key={item.customerCode}>
                        {item.customerCode}: {item.message}
                      </li>
                    ))}
                  </ul>
                </div>
              )}
              <div className="flex justify-end gap-2">
                <button
                  type="button"
                  disabled={busy}
                  onClick={() => setOpen(false)}
                  className="rounded-lg px-4 py-2.5 text-sm text-slate-600 disabled:opacity-50"
                >
                  Close
                </button>
                <button
                  type="button"
                  disabled={busy || !sortedRecipients.length}
                  onClick={sendAll}
                  className="inline-flex items-center gap-2 rounded-lg bg-amber-600 px-4 py-2.5 text-sm font-semibold text-white hover:bg-amber-700 disabled:opacity-60"
                >
                  {busy
                    ? "Sending…"
                    : summary
                      ? "Send again"
                      : `Confirm and send to ${sortedRecipients.length}`}
                </button>
              </div>
            </footer>
          </section>
        </div>
      )}
    </section>
  );
}
