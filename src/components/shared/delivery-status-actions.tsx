"use client";
import { useState, type FormEvent } from "react";
import { useRouter } from "next/navigation";
import { LoaderCircle } from "lucide-react";
const statuses = ["DISPATCHED", "DELIVERED", "FAILED", "RESCHEDULED"] as const;
export function DeliveryStatusActions({ id }: { id: string }) {
  const router = useRouter();
  const [status, setStatus] = useState<(typeof statuses)[number]>("DISPATCHED");
  const [failureReason, setFailureReason] = useState("");
  const [scheduledAt, setScheduledAt] = useState("");
  const [deliveryNote, setDeliveryNote] = useState("");
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState("");
  async function submit(e: FormEvent) {
    e.preventDefault();
    if (status === "FAILED" && !failureReason.trim()) {
      setError("Add a reason for a failed delivery.");
      return;
    }
    if (
      !window.confirm(
        `Update delivery status to ${status.replaceAll("_", " ").toLowerCase()}?`,
      )
    )
      return;
    setBusy(true);
    setError("");
    try {
      const res = await fetch(
        `/api/backend/deliveries/${encodeURIComponent(id)}/status`,
        {
          method: "PATCH",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify({
            status,
            ...(failureReason ? { failureReason } : {}),
            ...(deliveryNote ? { deliveryNote } : {}),
            ...(scheduledAt
              ? { scheduledAt: new Date(scheduledAt).toISOString() }
              : {}),
          }),
        },
      );
      const data = await res.json().catch(() => ({}));
      if (!res.ok) {
        setError(
          typeof data.message === "string"
            ? data.message
            : "Status could not be updated.",
        );
        return;
      }
      router.refresh();
    } catch {
      setError("Delivery service unavailable.");
    } finally {
      setBusy(false);
    }
  }
  return (
    <section className="rounded-2xl border border-slate-200 bg-white p-5">
      <h3 className="font-semibold text-slate-900">Update delivery status</h3>
      <p className="mt-1 text-sm text-slate-500">
        This action may also advance the linked order.
      </p>
      <form onSubmit={submit} className="mt-4 grid gap-4 sm:grid-cols-2">
        <label className="text-xs font-medium text-slate-600">
          New status
          <select
            value={status}
            onChange={(e) => setStatus(e.target.value as typeof status)}
            className="mt-1.5 h-10 w-full rounded-lg border border-slate-200 bg-white px-3 text-sm"
          >
            {statuses.map((x) => (
              <option key={x} value={x}>
                {x.replaceAll("_", " ")}
              </option>
            ))}
          </select>
        </label>
        {status === "FAILED" && (
          <label className="text-xs font-medium text-slate-600">
            Failure reason
            <input
              required
              value={failureReason}
              onChange={(e) => setFailureReason(e.target.value)}
              maxLength={1000}
              className="mt-1.5 h-10 w-full rounded-lg border border-slate-200 px-3 text-sm"
            />
          </label>
        )}
        {status === "RESCHEDULED" && (
          <label className="text-xs font-medium text-slate-600">
            New scheduled time
            <input
              required
              type="datetime-local"
              value={scheduledAt}
              onChange={(e) => setScheduledAt(e.target.value)}
              className="mt-1.5 h-10 w-full rounded-lg border border-slate-200 px-3 text-sm"
            />
          </label>
        )}
        <label className="text-xs font-medium text-slate-600">
          Delivery note
          <input
            value={deliveryNote}
            onChange={(e) => setDeliveryNote(e.target.value)}
            maxLength={2000}
            className="mt-1.5 h-10 w-full rounded-lg border border-slate-200 px-3 text-sm"
          />
        </label>
        <div className="sm:col-span-2">
          {error && (
            <p role="alert" className="mb-3 text-sm text-rose-700">
              {error}
            </p>
          )}
          <button
            disabled={busy}
            className="inline-flex items-center gap-2 rounded-lg bg-indigo-600 px-4 py-2.5 text-sm font-medium text-white disabled:opacity-60"
          >
            {busy && <LoaderCircle className="size-4 animate-spin" />}Save
            status
          </button>
        </div>
      </form>
    </section>
  );
}
