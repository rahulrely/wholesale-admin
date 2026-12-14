"use client";

import Link from "next/link";
import { useMemo, useState } from "react";
import { Search, CircleAlert } from "lucide-react";
import { MarkNotificationRead } from "@/components/shared/notification-actions";
import Image from "next/image";
import { MessageCircle } from "lucide-react";

export type RecordRow = Record<string, unknown>;
type Props = {
  kind: string;
  rows: RecordRow[];
  columns: { key: string; label: string }[];
  error?: boolean;
  linkDetails?: boolean;
  hideSearch?: boolean;
};
function text(value: unknown): string {
  if (value === null || value === undefined || value === "") return "—";
  if (typeof value === "boolean") return value ? "Active" : "Inactive";
  if (typeof value === "object") return "—";
  if (typeof value === "string" && /^\d{4}-\d\d-\d\dT/.test(value)) {
    const date = new Date(value);
    return Number.isNaN(date.getTime())
      ? value
      : new Intl.DateTimeFormat("en-IN", {
          dateStyle: "medium",
          timeStyle: "short",
        }).format(date);
  }
  return String(value);
}
function getPath(row: RecordRow, path: string): unknown {
  return path
    .split(".")
    .reduce<unknown>(
      (value, part) =>
        value && typeof value === "object" && !Array.isArray(value)
          ? (value as Record<string, unknown>)[part]
          : undefined,
      row,
    );
}
function whatsappPhone(value: unknown): string {
  if (typeof value !== "string") return "";
  const digits = value.replace(/\D/g, "");
  if (digits.length === 10) return `91${digits}`;
  if (digits.length === 12 && digits.startsWith("91")) return digits;
  return "";
}

export function ResourceTable({
  kind,
  rows,
  columns,
  error = false,
  linkDetails = true,
  hideSearch = false,
}: Props) {
  const [query, setQuery] = useState("");
  const filtered = useMemo(
    () =>
      rows.filter((row) =>
        columns.some((column) =>
          text(getPath(row, column.key))
            .toLowerCase()
            .includes(query.toLowerCase()),
        ),
      ),
    [rows, columns, query],
  );
  return (
    <div className="overflow-hidden rounded-2xl border border-slate-200/80 bg-white shadow-[0_2px_8px_rgba(20,34,64,.025)]">
      <div className="flex flex-col gap-3 border-b border-slate-100 px-5 py-4 sm:flex-row sm:items-center sm:justify-between">
        <div>
          <p className="text-sm font-semibold text-slate-800">
            {error
              ? "Service unavailable"
              : `${rows.length} record${rows.length === 1 ? "" : "s"}`}
          </p>
          <p className="mt-0.5 text-xs text-slate-400">
            {error
              ? "The backend request failed. Check the API and retry."
              : "Records are loaded from the merchant API."}
          </p>
        </div>
        {!hideSearch && (
          <label className="relative block sm:w-64">
            <Search className="absolute left-3 top-1/2 size-4 -translate-y-1/2 text-slate-400" />
            <input
              aria-label="Search records"
              value={query}
              onChange={(event) => setQuery(event.target.value)}
              placeholder="Search records…"
              className="h-10 w-full rounded-lg border border-slate-200 bg-white pl-9 pr-3 text-sm outline-none focus:border-indigo-400 focus:ring-4 focus:ring-indigo-100"
            />
          </label>
        )}
      </div>
      {filtered.length ? (
        <div className="overflow-x-auto">
          <table className="w-full min-w-[560px] text-left text-sm">
            <thead className="bg-slate-50/80 text-[10px] font-semibold uppercase tracking-wider text-slate-400">
              <tr>
                {columns.map((column) => (
                  <th key={column.key} className="px-5 py-3">
                    {column.label}
                  </th>
                ))}
                {linkDetails && <th className="px-5 py-3"> </th>}
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-100">
              {filtered.map((row, index) => {
                const relatedCustomer =
                  row.customer &&
                  typeof row.customer === "object" &&
                  !Array.isArray(row.customer)
                    ? (row.customer as Record<string, unknown>)
                    : null;
                const id = String(row.id ?? relatedCustomer?.id ?? index);
                const href =
                  kind === "ledger"
                    ? `/ledger/customers/${id}`
                    : `/${kind}/${id}`;
                return (
                  <tr key={id} className="transition hover:bg-slate-50/70">
                    {columns.map((column, columnIndex) => {
                      const value = getPath(row, column.key);
                      if (
                        kind === "customers" &&
                        column.key === "phone" &&
                        typeof value === "string" &&
                        value.trim()
                      ) {
                        const tel = value.trim().startsWith("+")
                          ? value.trim().replace(/[^+\d]/g, "")
                          : `+${value.trim().replace(/\D/g, "")}`;
                        return (
                          <td
                            key={column.key}
                            className="max-w-64 truncate px-5 py-4 text-slate-600"
                          >
                            <a
                              href={`tel:${tel}`}
                              className="font-medium text-indigo-700 hover:underline"
                            >
                              {value}
                            </a>
                          </td>
                        );
                      }
                      return (
                        <td
                          key={column.key}
                          className={`max-w-64 truncate px-5 py-4 ${columnIndex === 0 ? "font-medium text-slate-800" : "text-slate-600"}`}
                        >
                          {kind === "products" && column.key === "name" ? (
                            <span className="flex items-center gap-3">
                              <span className="relative grid size-10 shrink-0 place-items-center overflow-hidden rounded-lg bg-slate-100 text-xs font-semibold text-slate-400">
                                {typeof row.imageUrl === "string" &&
                                row.imageUrl ? (
                                  <Image
                                    src={row.imageUrl}
                                    alt=""
                                    fill
                                    unoptimized
                                    sizes="40px"
                                    className="object-cover"
                                    onError={(event) => {
                                      event.currentTarget.style.display =
                                        "none";
                                    }}
                                  />
                                ) : (
                                  "IMG"
                                )}
                              </span>
                              {text(value)}
                            </span>
                          ) : kind === "customers" &&
                            column.key === "isActive" ? (
                            <span
                              className={`inline-flex rounded-full border px-2.5 py-1 text-xs font-semibold ${row.isActive === false ? "border-slate-300 bg-slate-50 text-slate-600" : "border-emerald-200 bg-emerald-50 text-emerald-700"}`}
                            >
                              {row.isActive === false ? "Archived" : "Active"}
                            </span>
                          ) : (
                            text(value)
                          )}
                        </td>
                      );
                    })}
                    {linkDetails && (
                      <td className="px-5 py-3 text-right">
                        <div className="inline-flex items-center gap-2">
                          {kind === "notifications" && row.isRead !== true && (
                            <MarkNotificationRead id={id} />
                          )}
                          <Link
                            aria-label={`View ${kind === "ledger" ? "customer ledger" : kind.endsWith("s") ? kind.slice(0, -1) : kind}`}
                            href={href}
                            className="inline-flex h-9 items-center justify-center rounded-lg border border-slate-200 px-3 text-xs font-semibold text-indigo-700 hover:border-indigo-200 hover:bg-indigo-50"
                          >
                            View
                          </Link>
                          {kind === "ledger" &&
                            (() => {
                              const phone = whatsappPhone(
                                relatedCustomer?.phone ??
                                  relatedCustomer?.mobileNumber ??
                                  relatedCustomer?.mobileNo ??
                                  (relatedCustomer?.user &&
                                  typeof relatedCustomer.user === "object"
                                    ? (
                                        relatedCustomer.user as Record<
                                          string,
                                          unknown
                                        >
                                      ).phone
                                    : null),
                              );
                              if (!phone) return null;
                              const name = String(
                                relatedCustomer?.billingName ??
                                  relatedCustomer?.outletName ??
                                  "Retailer",
                              );
                              const amount = Number(
                                row.outstandingBalance ?? row.balanceDue,
                              );
                              const invoiceNumber =
                                typeof row.invoiceNumber === "string"
                                  ? row.invoiceNumber
                                  : "";
                              const due =
                                Number.isFinite(amount) && amount > 0
                                  ? new Intl.NumberFormat("en-IN", {
                                      style: "currency",
                                      currency: "INR",
                                      minimumFractionDigits: 2,
                                    }).format(amount)
                                  : "your outstanding balance";
                              const message = `Hello ${name}, payment of ${due} is due${invoiceNumber ? ` for invoice ${invoiceNumber}` : " for your pending invoice(s)"}. Please arrange payment when convenient.`;
                              return (
                                <a
                                  href={`https://wa.me/${phone}?text=${encodeURIComponent(message)}`}
                                  target="_blank"
                                  rel="noreferrer"
                                  className="inline-flex h-9 items-center justify-center gap-1.5 rounded-lg border border-emerald-200 px-3 text-xs font-semibold text-emerald-700 hover:bg-emerald-50"
                                >
                                  <MessageCircle className="size-3.5" />
                                  WhatsApp
                                </a>
                              );
                            })()}
                        </div>
                      </td>
                    )}
                  </tr>
                );
              })}
            </tbody>
          </table>
        </div>
      ) : (
        <div className="px-6 py-16 text-center">
          <div className="mx-auto grid size-10 place-items-center rounded-full bg-slate-100 text-slate-400">
            <CircleAlert className="size-5" />
          </div>
          <p className="mt-3 text-sm font-medium text-slate-700">
            {error
              ? "Could not load records"
              : query
                ? "No matching records"
                : "Nothing here yet"}
          </p>
          <p className="mt-1 text-xs text-slate-400">
            {error
              ? "Confirm the backend is running, then reload this page."
              : query
                ? "Try a different search term."
                : "Records will appear once they are added through the supported workflow."}
          </p>
          {error && (
            <button
              onClick={() => location.reload()}
              className="mt-4 rounded-lg bg-indigo-600 px-3 py-2 text-xs font-medium text-white"
            >
              Retry
            </button>
          )}
        </div>
      )}
    </div>
  );
}
