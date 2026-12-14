"use client";

import { useState, type FormEvent } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { ArrowLeft, Pencil, X } from "lucide-react";
import { EditCustomerForm } from "@/components/forms/edit-customer-form";
import { CustomerNotificationForm } from "@/components/shared/customer-notification-form";
import { CustomerAdminActions } from "@/components/shared/customer-admin-actions";

type Props = {
  id: string;
  customerCode: string;
  billingName: string;
  outletName: string;
  defaultRouteId: string;
  routeNumber: string;
  routeName: string;
  isActive: boolean;
  shopAddress: string;
  billingAddress: string;
  state: string;
  stateCode: string;
  createdAt: string;
  updatedAt: string;
  phone: string;
  email: string;
  edit: {
    outletName: string;
    billingName: string;
    shopAddress: string;
    billingAddress: string;
    state: string;
    stateCode: string;
    defaultRouteId: string;
    deliveryWindowStart: string;
    deliveryWindowEnd: string;
    notes: string;
  };
};

export function CustomerDetailView({
  id,
  customerCode,
  billingName,
  outletName,
  defaultRouteId,
  routeNumber,
  routeName,
  isActive,
  shopAddress,
  billingAddress,
  state,
  stateCode,
  createdAt,
  updatedAt,
  phone,
  email,
  edit,
}: Props) {
  const [editing, setEditing] = useState(false);
  const [contactStep, setContactStep] = useState<
    "closed" | "warning" | "form" | "confirm"
  >("closed");
  const customerSince = customerAge(createdAt);
  const routeLabel = [routeNumber, routeName].filter(Boolean).join(" · ");
  return (
    <div className="space-y-6">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div>
          <Link
            href="/customers"
            className="inline-flex items-center gap-2 text-sm text-slate-500 hover:text-indigo-600"
          >
            <ArrowLeft className="size-4" />
            Back to customers
          </Link>
          <p className="mt-5 text-xs font-medium uppercase tracking-wider text-indigo-600">
            Customer details
          </p>
          <h2 className="mt-1 text-2xl font-semibold tracking-tight text-slate-900">
            {outletName || billingName || "Customer"}
          </h2>
        </div>
      </div>

      <section
        className="grid gap-3 sm:grid-cols-2"
        aria-label="Customer billing details"
      >
        <DetailBar label="Billing name" value={billingName} />
        <DetailBar label="Customer code" value={customerCode} />
      </section>

      <section
        className="grid gap-3 sm:grid-cols-3"
        aria-label="Customer and route"
      >
        <DetailBar label="Outlet name" value={outletName} />
        <div className="rounded-xl border border-slate-200/80 bg-white px-4 py-3.5">
          <p className="text-[11px] font-medium uppercase tracking-wide text-slate-400">
            Route name
          </p>
          {defaultRouteId ? (
            <Link
              href={`/routes/${encodeURIComponent(defaultRouteId)}`}
              className="mt-1.5 block truncate text-sm font-semibold text-indigo-700 hover:text-indigo-900 hover:underline"
            >
              {routeLabel || "View route"}
            </Link>
          ) : (
            <p className="mt-1.5 text-sm font-medium text-slate-500">
              Unassigned
            </p>
          )}
        </div>
        <div
          className={`flex min-h-19 items-center rounded-xl border bg-white px-4 py-3.5 ${isActive ? "border-emerald-300" : "border-orange-300"}`}
        >
          <span
            className={`inline-flex rounded-full border px-3 py-1 text-sm font-semibold ${isActive ? "border-emerald-400 text-emerald-700" : "border-orange-400 text-orange-700"}`}
          >
            {isActive ? "Active" : "Archived"}
          </span>
        </div>
      </section>

      <section
        className="grid gap-3 sm:grid-cols-2"
        aria-label="Customer addresses"
      >
        <DetailBar label="Shop address" value={shopAddress} />
        <DetailBar label="Billing address" value={billingAddress} />
      </section>

      <section
        className="grid gap-3 sm:grid-cols-2"
        aria-label="Customer contact details"
      >
        <DetailBar label="Mobile number" value={phone} />
        <DetailBar label="Email address" value={email} />
      </section>

      <section
        className="grid gap-3 sm:grid-cols-2 xl:grid-cols-3"
        aria-label="Customer location and account dates"
      >
        <DetailBar
          label="State"
          value={state ? `${state}${stateCode ? ` (${stateCode})` : ""}` : "—"}
        />
        <div className="rounded-xl border border-slate-200/80 bg-white px-4 py-3.5">
          <p className="text-[11px] font-medium uppercase tracking-wide text-slate-400">
            Customer since
          </p>
          <p className="mt-1.5 text-sm font-semibold text-slate-800">
            {customerSince.relative}
          </p>
          <p className="mt-1 text-xs text-slate-500">
            {customerSince.formatted}
          </p>
        </div>
        <div className="rounded-xl border border-slate-200/80 bg-white px-4 py-3.5">
          <p className="text-[11px] font-medium uppercase tracking-wide text-slate-400">
            Last modified
          </p>
          <p className="mt-1.5 text-sm font-semibold text-slate-800">
            {formatDateTime(updatedAt)}
          </p>
        </div>
      </section>

      <div className="flex flex-wrap justify-end gap-2 border-t border-slate-200/70 pt-4">
        <CustomerAdminActions
          customerId={id}
          isActive={isActive}
          customerName={billingName || outletName}
          phone={phone}
        />
        <CustomerNotificationForm customerId={id} />
        <button
          type="button"
          onClick={() => setContactStep("warning")}
          className="inline-flex h-10 items-center gap-2 rounded-lg border border-rose-300 bg-white px-4 text-sm font-semibold text-rose-700 hover:bg-rose-50"
        >
          <Pencil className="size-4" />
          Edit mobile/email
        </button>
        <button
          type="button"
          onClick={() => setEditing((value) => !value)}
          aria-expanded={editing}
          className="inline-flex h-10 items-center gap-2 rounded-lg bg-indigo-600 px-4 text-sm font-medium text-white shadow-sm hover:bg-indigo-700"
        >
          <Pencil className="size-4" />
          {editing ? "Close editor" : "Edit details"}
        </button>
      </div>
      {editing && <EditCustomerForm customerId={id} {...edit} />}
      {contactStep !== "closed" && (
        <ContactDialog
          step={contactStep}
          onClose={() => setContactStep("closed")}
          onContinue={() => setContactStep("form")}
          onReview={() => setContactStep("confirm")}
          customerId={id}
          phone={phone}
          email={email}
        />
      )}
    </div>
  );
}

function ContactDialog({
  step,
  onClose,
  onContinue,
  onReview,
  customerId,
  phone,
  email,
}: {
  step: "warning" | "form" | "confirm";
  onClose: () => void;
  onContinue: () => void;
  onReview: () => void;
  customerId: string;
  phone: string;
  email: string;
}) {
  const router = useRouter();
  const [mobile, setMobile] = useState(phone);
  const [address, setAddress] = useState(email);
  const [error, setError] = useState("");
  const [busy, setBusy] = useState(false);
  async function save(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    setError("");
    setBusy(true);
    try {
      const response = await fetch(
        `/api/backend/customers/${encodeURIComponent(customerId)}/contact`,
        {
          method: "PATCH",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify({
            phone: mobile.trim(),
            email: address.trim() || null,
          }),
        },
      );
      const result: unknown = await response.json().catch(() => null);
      if (!response.ok) {
        setError(
          message(
            result,
            "Contact details could not be saved. The backend contact update API may not be available yet.",
          ),
        );
        return;
      }
      onClose();
      router.refresh();
    } catch {
      setError("The backend service could not be reached.");
    } finally {
      setBusy(false);
    }
  }
  return (
    <div
      className="fixed inset-0 z-50 grid place-items-center bg-slate-950/50 p-4"
      role="presentation"
    >
      <section
        role="dialog"
        aria-modal="true"
        aria-labelledby="contact-dialog-title"
        className="w-full max-w-lg rounded-2xl bg-white p-6 shadow-2xl"
      >
        <div className="flex items-start justify-between gap-4">
          <div>
            <p className="text-xs font-semibold uppercase tracking-wider text-rose-600">
              Sensitive account information
            </p>
            <h3
              id="contact-dialog-title"
              className="mt-1 text-lg font-semibold text-slate-900"
            >
              {step === "warning"
                ? "Edit mobile and email?"
                : step === "confirm"
                  ? "Confirm contact change"
                  : "Update contact details"}
            </h3>
          </div>
          <button
            type="button"
            onClick={onClose}
            aria-label="Close"
            className="rounded-lg p-1 text-slate-400 hover:bg-slate-100"
          >
            <X className="size-5" />
          </button>
        </div>
        {step === "warning" && (
          <>
            <p className="mt-4 text-sm leading-6 text-slate-600">
              Changing a customer’s mobile number or email may affect account
              access and notifications. Only continue if the customer has
              verified the new details.
            </p>
            <div className="mt-6 flex justify-end gap-2">
              <button
                type="button"
                onClick={onClose}
                className="rounded-lg px-4 py-2.5 text-sm text-slate-600"
              >
                Cancel
              </button>
              <button
                type="button"
                onClick={onContinue}
                className="rounded-lg bg-rose-600 px-4 py-2.5 text-sm font-semibold text-white hover:bg-rose-700"
              >
                Continue
              </button>
            </div>
          </>
        )}
        {step === "form" && (
          <form
            onSubmit={(event) => {
              event.preventDefault();
              onReview();
            }}
            className="mt-4 space-y-4"
          >
            <p className="text-sm text-slate-600">
              Verify the new contact details with the customer before saving.
            </p>
            <label className="block text-sm font-medium text-slate-700">
              Mobile number
              <input
                required
                type="tel"
                value={mobile}
                onChange={(event) => setMobile(event.target.value)}
                className="mt-1.5 h-10 w-full rounded-lg border border-slate-200 px-3"
              />
            </label>
            <label className="block text-sm font-medium text-slate-700">
              Email address
              <input
                type="email"
                value={address}
                onChange={(event) => setAddress(event.target.value)}
                className="mt-1.5 h-10 w-full rounded-lg border border-slate-200 px-3"
              />
            </label>
            {error && (
              <p role="alert" className="text-sm text-rose-700">
                {error}
              </p>
            )}
            <div className="flex justify-end gap-2">
              <button
                type="button"
                onClick={onClose}
                className="rounded-lg px-4 py-2.5 text-sm text-slate-600"
              >
                Cancel
              </button>
              <button className="rounded-lg bg-rose-600 px-4 py-2.5 text-sm font-semibold text-white">
                Review change
              </button>
            </div>
          </form>
        )}
        {step === "confirm" && (
          <form onSubmit={save} className="mt-4">
            <p className="text-sm leading-6 text-slate-600">
              Confirm that the customer approved these contact details:
            </p>
            <div className="mt-3 rounded-xl bg-slate-50 p-4 text-sm">
              <p>
                <span className="font-medium text-slate-500">Mobile:</span>{" "}
                {mobile}
              </p>
              <p className="mt-1">
                <span className="font-medium text-slate-500">Email:</span>{" "}
                {address || "—"}
              </p>
            </div>
            {error && (
              <p role="alert" className="mt-3 text-sm text-rose-700">
                {error}
              </p>
            )}
            <div className="mt-6 flex justify-end gap-2">
              <button
                type="button"
                onClick={() => {
                  setError("");
                  onContinue();
                }}
                className="rounded-lg px-4 py-2.5 text-sm text-slate-600"
              >
                Back to edit
              </button>
              <button
                disabled={busy}
                className="rounded-lg bg-rose-600 px-4 py-2.5 text-sm font-semibold text-white disabled:opacity-60"
              >
                {busy ? "Saving…" : "Confirm and save"}
              </button>
            </div>
          </form>
        )}
      </section>
    </div>
  );
}

function DetailBar({ label, value }: { label: string; value: string }) {
  const phoneLink =
    label === "Mobile number" && value && value !== "—"
      ? `tel:${value.trim().startsWith("+") ? value.trim().replace(/[^+\d]/g, "") : `+${value.trim().replace(/\D/g, "")}`}`
      : null;
  return (
    <div className="min-h-19 rounded-xl border border-slate-200/80 bg-white px-4 py-3.5">
      <p className="text-[11px] font-medium uppercase tracking-wide text-slate-400">
        {label}
      </p>
      <p className="mt-1.5 wrap-break-word text-sm font-medium text-slate-800">
        {phoneLink ? (
          <a href={phoneLink} className="text-indigo-700 hover:underline">
            {value}
          </a>
        ) : (
          value || "—"
        )}
      </p>
    </div>
  );
}

function customerAge(value: string): { relative: string; formatted: string } {
  const date = new Date(value);
  if (!value || Number.isNaN(date.getTime()))
    return { relative: "—", formatted: "Date unavailable" };
  const days = Math.max(
    0,
    Math.floor((Date.now() - date.getTime()) / 86_400_000),
  );
  let relative: string;
  if (days < 30)
    relative = days === 0 ? "Today" : `${days} ${days === 1 ? "day" : "days"}`;
  else {
    const months = Math.floor(days / 30);
    if (months < 12)
      relative = `${months} ${months === 1 ? "month" : "months"}`;
    else {
      const years = Math.floor(months / 12);
      relative = `${years} ${years === 1 ? "year" : "years"}`;
    }
  }
  const datePart = new Intl.DateTimeFormat("en-GB", {
    day: "2-digit",
    month: "2-digit",
    year: "numeric",
    timeZone: "Asia/Kolkata",
  })
    .format(date)
    .replaceAll("/", "-");
  const timeParts = new Intl.DateTimeFormat("en-IN", {
    hour: "2-digit",
    minute: "2-digit",
    hour12: true,
    timeZone: "Asia/Kolkata",
  }).formatToParts(date);
  const part = (type: string) =>
    timeParts.find((item) => item.type === type)?.value ?? "";
  const time = `${part("hour")}:${part("minute")} ${part("dayPeriod").toUpperCase()}`;
  return { relative, formatted: `On ${datePart} · ${time} IST` };
}

function formatDateTime(value: string): string {
  const date = new Date(value);
  return value && !Number.isNaN(date.getTime())
    ? customerAge(value).formatted
    : "Date unavailable";
}
function isRecord(value: unknown): value is Record<string, unknown> {
  return typeof value === "object" && value !== null && !Array.isArray(value);
}
function message(payload: unknown, fallback: string): string {
  if (isRecord(payload) && typeof payload.message === "string")
    return payload.message;
  if (isRecord(payload) && Array.isArray(payload.message))
    return payload.message.join(" ");
  return fallback;
}
