"use client";
import { useState, type FormEvent } from "react";
import { useRouter } from "next/navigation";
import { FilePlus2, LoaderCircle } from "lucide-react";

export function InvoiceAction({ orderId }: { orderId: string }) {
  const router = useRouter();
  const [open, setOpen] = useState(false);
  const [dueDate, setDueDate] = useState("");
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState("");
  async function submit(e: FormEvent) {
    e.preventDefault();
    setError("");
    setBusy(true);
    try {
      const response = await fetch(
        `/api/backend/invoices/orders/${encodeURIComponent(orderId)}`,
        {
          method: "POST",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify(dueDate ? { dueDate } : {}),
        },
      );
      const data = await response.json().catch(() => ({}));
      if (!response.ok) {
        setError(
          typeof data.message === "string"
            ? data.message
            : "Invoice could not be issued.",
        );
        return;
      }
      if (typeof data.id === "string") {
        router.push(`/invoices/${data.id}`);
        router.refresh();
      } else {
        router.push("/invoices");
        router.refresh();
      }
    } catch {
      setError("Invoice service unavailable.");
    } finally {
      setBusy(false);
    }
  }
  return (
    <section className="rounded-2xl border border-slate-200 bg-white p-5">
      <div className="flex items-center justify-between gap-4">
        <div>
          <h3 className="font-semibold text-slate-900">Invoice</h3>
          <p className="mt-1 text-sm text-slate-500">
            Create an invoice from the confirmed order.
          </p>
        </div>
        <button
          onClick={() => setOpen(!open)}
          className="inline-flex shrink-0 items-center gap-2 rounded-lg bg-indigo-600 px-3.5 py-2.5 text-sm font-medium text-white hover:bg-indigo-700"
        >
          <FilePlus2 className="size-4" />
          Create invoice
        </button>
      </div>
      {open && (
        <form onSubmit={submit} className="mt-4 border-t border-slate-100 pt-4">
          <label
            htmlFor="invoice-due"
            className="mb-2 block text-sm font-medium text-slate-700"
          >
            Due date{" "}
            <span className="font-normal text-slate-400">(optional)</span>
          </label>
          <input
            id="invoice-due"
            type="date"
            value={dueDate}
            onChange={(e) => setDueDate(e.target.value)}
            className="h-10 rounded-lg border border-slate-200 px-3 text-sm"
          />
          <p className="mt-2 max-w-xl text-xs leading-5 text-slate-500">
            Invoice issuance also requires supplier GST details in the backend
            environment. The backend prevents duplicate invoices and determines
            tax totals.
          </p>
          {error && (
            <p role="alert" className="mt-3 text-sm text-rose-700">
              {error}
            </p>
          )}
          <button
            disabled={busy}
            className="mt-4 inline-flex items-center gap-2 rounded-lg border border-slate-200 px-4 py-2 text-sm font-medium text-slate-700 disabled:opacity-60"
          >
            {busy && <LoaderCircle className="size-4 animate-spin" />}
            {busy ? "Issuing…" : "Issue invoice"}
          </button>
        </form>
      )}
    </section>
  );
}
