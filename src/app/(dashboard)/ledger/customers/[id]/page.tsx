import Link from "next/link";
import { cookies } from "next/headers";
import { ArrowLeft, ArrowUpRight, MessageCircle } from "lucide-react";
import { ACCESS_COOKIE, baseUrl } from "@/lib/auth";
import { CustomerPaymentDueNotification } from "@/components/shared/payment-due-notifications";

export const instant = false;
type Entry = Record<string, unknown>;
export default async function CustomerLedgerPage({
  params,
}: {
  params: Promise<{ id: string }>;
}) {
  const { id } = await params;
  const token = (await cookies()).get(ACCESS_COOKIE)?.value;
  let ledger: Record<string, unknown> | null = null;
  let summary: Record<string, unknown> | null = null;
  let failed = false;
  try {
    if (!token) throw new Error();
    const headers = { Authorization: `Bearer ${token}` };
    const [ledgerRes, summaryRes] = await Promise.all([
      fetch(`${baseUrl()}/ledger/customers/${encodeURIComponent(id)}`, {
        headers,
        cache: "no-store",
      }),
      fetch(`${baseUrl()}/ledger/customers/${encodeURIComponent(id)}/summary`, {
        headers,
        cache: "no-store",
      }),
    ]);
    if (!ledgerRes.ok) throw new Error();
    ledger = (await ledgerRes.json()) as Record<string, unknown>;
    summary = summaryRes.ok
      ? ((await summaryRes.json()) as Record<string, unknown>)
      : null;
  } catch {
    failed = true;
  }
  const customer =
    ledger?.customer && typeof ledger.customer === "object"
      ? (ledger.customer as Record<string, unknown>)
      : {};
  const entries = Array.isArray(ledger?.entries)
    ? (ledger.entries as Entry[])
    : [];
  const balance =
    summary?.outstandingBalance ??
    (ledger?.summary && typeof ledger.summary === "object"
      ? (ledger.summary as Record<string, unknown>).outstandingBalance
      : undefined);
  const balanceDue = Number(balance);
  const recipient = {
    id,
    customerCode:
      typeof customer.customerCode === "string" ? customer.customerCode : "",
    name: String(customer.outletName ?? customer.billingName ?? "Customer"),
    balanceDue,
  };
  const fmt = (v: unknown) =>
    Number.isFinite(Number(v))
      ? new Intl.NumberFormat("en-IN", {
          style: "currency",
          currency: "INR",
          minimumFractionDigits: 2,
        }).format(Number(v))
      : "—";
  const phone = String(
    customer.phone ??
      customer.mobileNumber ??
      customer.mobileNo ??
      (customer.user && typeof customer.user === "object"
        ? ((customer.user as Record<string, unknown>).phone ??
          (customer.user as Record<string, unknown>).mobileNumber)
        : "") ??
      "",
  );
  const phoneDigits = phone.replace(/\D/g, "");
  const waNumber =
    phoneDigits.length === 10
      ? `91${phoneDigits}`
      : phoneDigits.length === 12 && phoneDigits.startsWith("91")
        ? phoneDigits
        : "";
  const retailerName = String(
    customer.billingName ?? customer.outletName ?? "Retailer",
  );
  const makeWhatsapp = (amount: unknown, invoiceNumber: unknown) => {
    const due = Number(amount);
    if (!waNumber || !Number.isFinite(due) || due <= 0) return null;
    const formatted = new Intl.NumberFormat("en-IN", {
      style: "currency",
      currency: "INR",
      minimumFractionDigits: 2,
    }).format(due);
    const invoice =
      typeof invoiceNumber === "string" && invoiceNumber
        ? ` for invoice ${invoiceNumber}`
        : " for your pending invoice(s)";
    return `https://wa.me/${waNumber}?text=${encodeURIComponent(`Hello ${retailerName}, payment of ${formatted} is due${invoice}. Please arrange payment when convenient.`)}`;
  };
  return (
    <div className="space-y-5">
      <Link
        href="/ledger"
        className="inline-flex items-center gap-2 text-sm text-slate-500 hover:text-indigo-600"
      >
        <ArrowLeft className="size-4" />
        Back to outstanding
      </Link>
      <div className="flex flex-col justify-between gap-4 sm:flex-row sm:items-end">
        <div>
          <p className="text-xs font-medium uppercase tracking-wider text-indigo-600">
            Customer khata
          </p>
          <h2 className="mt-1 text-2xl font-semibold tracking-tight text-slate-900">
            {String(customer.outletName ?? "Customer ledger")}
          </h2>
          <p className="mt-1 text-sm text-slate-500">
            Customer code: {String(customer.customerCode ?? "—")} ·{" "}
            {String(customer.billingName ?? "")}
          </p>
        </div>
        <div className="flex flex-wrap gap-2">
          {!failed && balanceDue > 0 && (
            <CustomerPaymentDueNotification recipient={recipient} />
          )}
          <Link
            href={`/payments/new?customerId=${encodeURIComponent(id)}`}
            className="inline-flex items-center gap-2 rounded-lg bg-indigo-600 px-4 py-2.5 text-sm font-medium text-white hover:bg-indigo-700"
          >
            Record payment <ArrowUpRight className="size-4" />
          </Link>
        </div>
      </div>
      {failed ? (
        <div className="rounded-xl border border-rose-200 bg-rose-50 p-5 text-sm text-rose-700">
          Could not load the customer ledger. Please retry.
        </div>
      ) : (
        <>
          <section className="grid gap-3 sm:grid-cols-3">
            {[
              ["Outstanding", balance],
              ["Total debit", summary?.totalDebit],
              ["Total credit", summary?.totalCredit],
            ].map(([label, value]) => (
              <div
                key={String(label)}
                className="rounded-xl border border-slate-200 bg-white p-5"
              >
                <p className="text-xs text-slate-500">{String(label)}</p>
                <p className="mt-2 text-xl font-semibold text-slate-900">
                  {fmt(value)}
                </p>
              </div>
            ))}
          </section>
          <div className="overflow-hidden rounded-2xl border border-slate-200 bg-white">
            <div className="border-b border-slate-100 px-5 py-4">
              <h3 className="font-semibold text-slate-900">Transactions</h3>
              <p className="mt-1 text-xs text-slate-400">
                Debit and credit direction and running balance from the backend.
              </p>
            </div>
            {entries.length ? (
              <div className="overflow-x-auto">
                <table className="w-full min-w-180 text-left text-sm">
                  <thead className="bg-slate-50 text-[10px] uppercase tracking-wider text-slate-400">
                    <tr>
                      {[
                        "Date",
                        "Reference",
                        "Description",
                        "Debit",
                        "Credit",
                        "Balance",
                        "Message",
                      ].map((x) => (
                        <th key={x} className="px-5 py-3">
                          {x}
                        </th>
                      ))}
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-slate-100">
                    {entries.map((e, index) => {
                      const wa =
                        Number(e.debit) > Number(e.credit)
                          ? makeWhatsapp(
                              e.runningBalance ?? balance,
                              e.invoiceNumber ?? e.referenceNumber,
                            )
                          : null;
                      return (
                        <tr key={String(e.id ?? index)}>
                          <td className="px-5 py-4 text-slate-500">
                            {e.occurredAt
                              ? new Intl.DateTimeFormat("en-IN", {
                                  dateStyle: "medium",
                                }).format(new Date(String(e.occurredAt)))
                              : "—"}
                          </td>
                          <td className="px-5 py-4 font-medium">
                            {String(
                              e.referenceNumber ??
                                e.invoiceNumber ??
                                e.orderCode ??
                                "—",
                            )}
                          </td>
                          <td className="px-5 py-4 text-slate-600">
                            {String(e.description ?? e.type ?? "—")}
                          </td>
                          <td className="px-5 py-4 text-rose-700">
                            {Number(e.debit) > 0 ? fmt(e.debit) : "—"}
                          </td>
                          <td className="px-5 py-4 text-emerald-700">
                            {Number(e.credit) > 0 ? fmt(e.credit) : "—"}
                          </td>
                          <td className="px-5 py-4 font-medium">
                            {fmt(e.runningBalance)}
                          </td>
                          <td className="px-5 py-4">
                            {wa && (
                              <a
                                href={wa}
                                target="_blank"
                                rel="noreferrer"
                                className="inline-flex items-center gap-1.5 rounded-lg border border-emerald-200 px-3 py-2 text-xs font-semibold text-emerald-700 hover:bg-emerald-50"
                              >
                                <MessageCircle className="size-3.5" />
                                WhatsApp
                              </a>
                            )}
                          </td>
                        </tr>
                      );
                    })}
                  </tbody>
                </table>
              </div>
            ) : (
              <div className="p-12 text-center text-sm text-slate-500">
                No ledger transactions found.
              </div>
            )}
          </div>
        </>
      )}
    </div>
  );
}
