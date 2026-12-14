"use client";

import { useState } from "react";
import { useRouter } from "next/navigation";
import { LoaderCircle } from "lucide-react";

type DeliveryStatus = "SCHEDULED" | "RESCHEDULED" | "DISPATCHED" | "DELIVERED" | "FAILED";

function tomorrowDateTime(reference?: string) {
  const date = new Date();
  const referenceDate = reference ? new Date(reference) : null;
  if (referenceDate && !Number.isNaN(referenceDate.getTime())) {
    date.setHours(referenceDate.getHours(), referenceDate.getMinutes(), 0, 0);
  }
  date.setDate(date.getDate() + 1);
  const pad = (part: number) => String(part).padStart(2, "0");
  return `${date.getFullYear()}-${pad(date.getMonth() + 1)}-${pad(date.getDate())}T${pad(date.getHours())}:${pad(date.getMinutes())}`;
}

export function DeliveryStatusActions({
  id,
  status,
  scheduledAt,
}: {
  id: string;
  status: string;
  scheduledAt?: string;
}) {
  const router = useRouter();
  const nextStatus: DeliveryStatus | null =
    status === "SCHEDULED" || status === "RESCHEDULED"
      ? "DISPATCHED"
      : status === "DISPATCHED"
        ? "DELIVERED"
        : null;
  const [rescheduleOpen, setRescheduleOpen] = useState(false);
  const [failureOpen, setFailureOpen] = useState(false);
  const [scheduledTime, setScheduledTime] = useState(() => tomorrowDateTime());
  const [failureReason, setFailureReason] = useState("");
  const [deliveryNote, setDeliveryNote] = useState("");
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState("");
  const [notice, setNotice] = useState("");

  async function update(next: DeliveryStatus, extra: Record<string, unknown> = {}) {
    const description = next.replaceAll("_", " ").toLowerCase();
    if (!window.confirm(`Update delivery to ${description}?`)) return;
    setBusy(true);
    setError("");
    setNotice("");
    try {
      const response = await fetch(`/api/backend/deliveries/${encodeURIComponent(id)}/status`, {
        method: "PATCH",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          status: next,
          ...(deliveryNote.trim() ? { deliveryNote: deliveryNote.trim() } : {}),
          ...extra,
        }),
      });
      const result: unknown = await response.json().catch(() => null);
      if (!response.ok) {
        setError(
          typeof result === "object" && result !== null && "message" in result && typeof result.message === "string"
            ? result.message
            : "Delivery could not be updated. Please retry.",
        );
        return;
      }
      setNotice(`Delivery updated to ${description}.`);
      setRescheduleOpen(false);
      setFailureOpen(false);
      setFailureReason("");
      router.refresh();
    } catch {
      setError("Delivery service unavailable. Please retry.");
    } finally {
      setBusy(false);
    }
  }

  return (
    <section className="rounded-2xl border border-slate-200 bg-white p-5">
      <h3 className="font-semibold text-slate-900">Update delivery</h3>
      <p className="mt-1 text-sm text-slate-500">Move delivery to the next stage or reschedule it for tomorrow.</p>
      <label className="mt-4 block text-xs font-medium text-slate-600">
        Delivery note (optional)
        <input value={deliveryNote} onChange={(event) => setDeliveryNote(event.target.value)} maxLength={2000} className="mt-1.5 h-10 w-full rounded-lg border border-slate-200 px-3 text-sm" />
      </label>
      <div className="mt-4 flex flex-wrap gap-2">
        {nextStatus && (
          <button type="button" disabled={busy} onClick={() => void update(nextStatus)} className="inline-flex items-center gap-2 rounded-lg bg-indigo-600 px-4 py-2.5 text-sm font-semibold text-white disabled:opacity-60">
            {busy && <LoaderCircle className="size-4 animate-spin" />}
            {busy ? "Updating…" : `Next: ${nextStatus.replaceAll("_", " ")}`}
          </button>
        )}
        {!rescheduleOpen ? (
          <button type="button" disabled={busy || status === "DELIVERED"} onClick={() => { setScheduledTime(tomorrowDateTime(scheduledAt)); setRescheduleOpen(true); setFailureOpen(false); setError(""); }} className="rounded-lg border border-amber-300 bg-white px-4 py-2.5 text-sm font-semibold text-amber-800 hover:bg-amber-50 disabled:opacity-50">
            Reschedule
          </button>
        ) : (
          <div className="flex flex-wrap items-end gap-2 rounded-xl border border-amber-200 bg-amber-50/60 p-3">
            <label className="text-xs font-medium text-slate-600">New delivery time
              <input type="datetime-local" value={scheduledTime} onChange={(event) => setScheduledTime(event.target.value)} className="mt-1 block h-10 rounded-lg border border-slate-200 bg-white px-3 text-sm" />
            </label>
            <button type="button" disabled={busy || !scheduledTime} onClick={() => void update("RESCHEDULED", { scheduledAt: new Date(scheduledTime).toISOString() })} className="rounded-lg bg-amber-600 px-4 py-2.5 text-sm font-semibold text-white disabled:opacity-50">Confirm reschedule</button>
            <button type="button" disabled={busy} onClick={() => setRescheduleOpen(false)} className="px-3 py-2.5 text-sm text-slate-600">Cancel</button>
          </div>
        )}
        {status !== "DELIVERED" && !failureOpen && (
          <button type="button" disabled={busy} onClick={() => { setFailureOpen(true); setRescheduleOpen(false); setError(""); }} className="rounded-lg border border-rose-200 bg-white px-4 py-2.5 text-sm font-semibold text-rose-700 hover:bg-rose-50 disabled:opacity-50">Mark failed</button>
        )}
        {failureOpen && (
          <div className="flex flex-wrap items-end gap-2 rounded-xl border border-rose-200 bg-rose-50/60 p-3">
            <label className="text-xs font-medium text-slate-600">Failure reason
              <input required value={failureReason} onChange={(event) => setFailureReason(event.target.value)} maxLength={1000} className="mt-1 block h-10 rounded-lg border border-slate-200 bg-white px-3 text-sm" />
            </label>
            <button type="button" disabled={busy || !failureReason.trim()} onClick={() => void update("FAILED", { failureReason: failureReason.trim() })} className="rounded-lg bg-rose-600 px-4 py-2.5 text-sm font-semibold text-white disabled:opacity-50">Confirm failed</button>
            <button type="button" disabled={busy} onClick={() => setFailureOpen(false)} className="px-3 py-2.5 text-sm text-slate-600">Cancel</button>
          </div>
        )}
      </div>
      {error && <p role="alert" className="mt-3 text-sm text-rose-700">{error}</p>}
      {notice && <p role="status" className="mt-3 text-sm text-emerald-700">{notice}</p>}
    </section>
  );
}
