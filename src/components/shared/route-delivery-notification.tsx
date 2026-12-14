"use client";

import { useEffect, useState } from "react";
import { Bell, LoaderCircle } from "lucide-react";

type Recipient = { id: string; customerCode: string; name: string };
type JsonRecord = Record<string, unknown>;
function isRecord(value: unknown): value is JsonRecord {
  return typeof value === "object" && value !== null && !Array.isArray(value);
}
function message(value: unknown) {
  const text = isRecord(value) && typeof value.message === "string"
    ? value.message
    : "Notification could not be sent.";
  if (/Cannot POST\s+\/api\/v1\/notifications\/customers\//i.test(text)) return "The backend does not currently expose the customer notification endpoint. See docs/backend-api-requirements.md.";
  return text.replace(/\b[0-9a-f]{8}-[0-9a-f]{4}-[1-8][0-9a-f]{3}-[89ab][0-9a-f]{3}-[0-9a-f]{12}\b/gi, "[record id]");
}

export function RouteDeliveryNotification({
  routeId,
  routeNumber,
  routeName,
}: {
  routeId: string;
  routeNumber: string;
  routeName: string;
}) {
  const [customers, setCustomers] = useState<Recipient[]>([]);
  const [loading, setLoading] = useState(true);
  const [open, setOpen] = useState(false);
  const [title, setTitle] = useState("Order now, delivery tomorrow!");
  const [body, setBody] = useState(
    "Please place your order today. We’ll deliver it tomorrow on your route.",
  );
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState("");
  const [notice, setNotice] = useState("");
  useEffect(() => {
    let active = true;
    fetch(
      `/api/backend/customers?routeId=${encodeURIComponent(routeId)}&isActive=true`,
    )
      .then(async (response) => {
        const payload: unknown = await response.json().catch(() => null);
        if (!response.ok || !Array.isArray(payload))
          throw new Error(message(payload));
        const result = payload
          .filter(isRecord)
          .filter(
            (row): row is JsonRecord & { id: string } =>
              typeof row.id === "string",
          )
          .map((row) => ({
            id: row.id,
            customerCode:
              typeof row.customerCode === "string"
                ? row.customerCode
                : "Customer code unavailable",
            name: String(row.outletName ?? row.billingName ?? "Customer"),
          }));
        if (active) setCustomers(result);
      })
      .catch((reason) => {
        if (active)
          setError(
            reason instanceof Error
              ? reason.message
              : "Customers on this route could not be loaded.",
          );
      })
      .finally(() => {
        if (active) setLoading(false);
      });
    return () => {
      active = false;
    };
  }, [routeId]);

  async function send() {
    if (busy || !customers.length) return;
    setBusy(true);
    setError("");
    setNotice("");
    const failures: string[] = [];
    let sent = 0;
    for (const customer of customers) {
      try {
        const response = await fetch(
          `/api/backend/notifications/customers/${encodeURIComponent(customer.id)}`,
          {
            method: "POST",
            headers: { "Content-Type": "application/json" },
            body: JSON.stringify({
              type: "DELIVERY_UPDATE",
              title: title.trim(),
              body: body.trim(),
              data: { event: "ROUTE_DELIVERY_UPDATE", routeId, routeNumber, routeName },
            }),
          },
        );
        const payload: unknown = await response.json().catch(() => null);
        if (!response.ok || (isRecord(payload) && payload.success === false))
          failures.push(`${customer.customerCode}: ${message(payload)}`);
        else sent++;
      } catch {
        failures.push(
          `${customer.customerCode}: Notification service unavailable.`,
        );
      }
    }
    setBusy(false);
    if (failures.length)
      setError(`${sent} of ${customers.length} saved. ${failures.join(" · ")}`);
    else {
      setNotice(`Delivery update saved to all ${sent} customer inboxes.`);
      setOpen(false);
    }
  }

  return (
    <section className="rounded-2xl border border-sky-200 bg-sky-50/60 p-5">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div>
          <h3 className="font-semibold text-slate-900">
            Notify customers on this route
          </h3>
          <p className="mt-1 text-sm text-slate-600">
            Send a delivery update to active customers assigned to this route’s
            Android inbox.
          </p>
        </div>
        <button
          type="button"
          disabled={loading || !customers.length}
          onClick={() => {
            setOpen((value) => !value);
            setError("");
          }}
          className="inline-flex h-10 items-center gap-2 rounded-lg bg-sky-700 px-4 text-sm font-semibold text-white hover:bg-sky-800 disabled:opacity-50"
        >
          <Bell className="size-4" />
          {loading
            ? "Loading customers…"
            : `Notify ${customers.length} customers`}
        </button>
      </div>
      {notice && (
        <p role="status" className="mt-3 text-sm text-emerald-700">
          {notice}
        </p>
      )}
      {error && (
        <p role="alert" className="mt-3 text-sm text-rose-700">
          {error}
        </p>
      )}
      {open && (
        <div className="mt-5 space-y-4 border-t border-sky-200 pt-4">
          <p className="text-xs text-slate-500">
            {customers.map((item) => item.customerCode).join(" · ")}
          </p>
          <label className="block text-sm font-medium text-slate-700">
            Notification title
            <input
              maxLength={120}
              required
              value={title}
              onChange={(event) => setTitle(event.target.value)}
              className="mt-1.5 h-10 w-full rounded-lg border border-slate-200 bg-white px-3 text-sm"
            />
          </label>
          <label className="block text-sm font-medium text-slate-700">
            Message
            <textarea
              maxLength={2000}
              required
              rows={3}
              value={body}
              onChange={(event) => setBody(event.target.value)}
              className="mt-1.5 w-full rounded-lg border border-slate-200 bg-white px-3 py-2 text-sm"
            />
          </label>
          <div className="flex justify-end">
            <button
              type="button"
              disabled={busy || !title.trim() || !body.trim()}
              onClick={() => void send()}
              className="inline-flex items-center gap-2 rounded-lg bg-sky-700 px-4 py-2.5 text-sm font-semibold text-white hover:bg-sky-800 disabled:opacity-50"
            >
              {busy && <LoaderCircle className="size-4 animate-spin" />}
              {busy ? "Sending…" : "Send route update"}
            </button>
          </div>
        </div>
      )}
    </section>
  );
}
