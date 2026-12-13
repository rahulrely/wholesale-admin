"use client";

import { useEffect, useState, type FormEvent } from "react";
import { useRouter } from "next/navigation";
import Link from "next/link";
import { AlertCircle, LoaderCircle } from "lucide-react";
import { capitalizeSelectedFields, capitalizeWords } from "@/lib/utils";

type Field = { name: string; label: string; required?: boolean; type?: string; hint?: string; options?: string[]; maxLength?: number };
type Choice = { id: string; label: string };
type RouteChoice = Choice & { deliveryWindowStart: string; deliveryWindowEnd: string };
const humanReadableFields: Record<string, string[]> = {
  customer: ["name", "outletName", "billingName", "shopAddress", "billingAddress", "state"],
  product: ["name", "company"],
  route: ["name"],
  payment: [],
};
const forms: Record<string, { title: string; description: string; endpoint: string; fields: Field[] }> = {
  customer: { title: "Add a customer", description: "Create a retailer account. The backend assigns the customer code. State defaults to Uttar Pradesh (09). The initial password is delivered by the merchant through a separate secure channel.", endpoint: "customers", fields: [
    { name: "outletName", label: "Outlet / shop name", required: true }, { name: "name", label: "Owner or contact name", required: true },
    { name: "phone", label: "Mobile number", required: true, type: "tel" }, { name: "email", label: "Email address", type: "email" },
    { name: "initialPassword", label: "Initial account password", required: true, type: "password", hint: "At least 12 characters. Do not share this password through this dashboard." },
    { name: "billingName", label: "Billing name", required: true }, { name: "shopAddress", label: "Shop / delivery address", required: true }, { name: "billingAddress", label: "Billing address", required: true },
    { name: "state", label: "State", required: true }, { name: "stateCode", label: "State code", required: true, maxLength: 2, hint: "Two digits, for example 09 for Uttar Pradesh." },
    { name: "defaultRouteId", label: "Default delivery route", type: "select" }, { name: "deliveryWindowStart", label: "Delivery window starts", type: "time" }, { name: "deliveryWindowEnd", label: "Delivery window ends", type: "time" },
  ] },
  product: { title: "Add a product", description: "Create a catalog item using its HSN code and GST-inclusive or taxable price.", endpoint: "products", fields: [
    { name: "sku", label: "SKU", required: true }, { name: "name", label: "Product name", required: true }, { name: "company", label: "Brand / company" }, { name: "hsnCode", label: "HSN code", required: true },
    { name: "taxablePrice", label: "Taxable price (₹)", type: "number", hint: "Leave blank if you are entering the final price instead." }, { name: "finalPrice", label: "Selling price including GST (₹)", type: "number", hint: "Enter this instead of taxable price, when known." },
    { name: "lowStockThreshold", label: "Low stock threshold", type: "number" }, { name: "description", label: "Description" },
  ] },
  payment: { title: "Record a payment", description: "Record a collection for a customer. The backend updates the ledger and linked invoice where applicable.", endpoint: "payments", fields: [
    { name: "customerId", label: "Customer", required: true, type: "select" }, { name: "amount", label: "Amount (₹)", required: true, type: "number" },
    { name: "method", label: "Payment method", required: true, type: "select", options: ["CASH", "CHEQUE", "UPI", "IMPS", "NEFT", "RTGS", "ONLINE", "BANK_TRANSFER", "OTHER"] },
    { name: "externalReference", label: "Transaction reference" }, { name: "paidAt", label: "Payment date", type: "datetime-local" }, { name: "notes", label: "Notes" },
  ] },
  route: { title: "Create a delivery route", description: "Add a named route, delivery window, and description.", endpoint: "routes", fields: [
    { name: "routeNumber", label: "Route number", required: true }, { name: "name", label: "Route name", required: true }, { name: "deliveryWindowStart", label: "Window starts", type: "time" },
    { name: "deliveryWindowEnd", label: "Window ends", type: "time" }, { name: "description", label: "Route description", type: "textarea", hint: "Route descriptions need backend API support; the form will report if the backend cannot save one." },
  ] },
};

export function CreateRecordForm({ kind }: { kind: "customer" | "product" | "payment" | "route" }) {
  const spec = forms[kind];
  const router = useRouter();
  const [values, setValues] = useState<Record<string, string>>((): Record<string, string> => kind === "customer" ? { state: "Uttar Pradesh", stateCode: "09" } : {});
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState("");
  const [notice, setNotice] = useState("");
  const [createdPath, setCreatedPath] = useState("");
  const [billingNameSameAsContact, setBillingNameSameAsContact] = useState(false);
  const [billingAddressSameAsShop, setBillingAddressSameAsShop] = useState(false);
  const [choices, setChoices] = useState<Choice[]>([]);
  const [routeChoices, setRouteChoices] = useState<RouteChoice[]>([]);
  const [loadError, setLoadError] = useState("");
  const listPath = kind === "customer" ? "/customers" : kind === "product" ? "/products" : kind === "payment" ? "/payments" : "/routes";

  useEffect(() => {
    const path = kind === "payment" ? "/customers" : kind === "customer" ? "/routes" : null;
    if (!path) return;
    let active = true;
    fetch(`/api/backend${path}`).then(async response => {
      if (!response.ok) throw new Error();
      const rows = await response.json();
      if (!Array.isArray(rows)) throw new Error();
      if (!active) return;
      if (kind === "payment") {
        setChoices(rows.filter(isRecord).map(row => ({ id: string(row.id), label: `${string(row.outletName, "Retailer")} · Customer code: ${string(row.customerCode, "unavailable")}` })).filter(row => row.id));
      } else {
        setRouteChoices(rows.filter(isRecord).filter(row => row.isActive !== false).map(row => ({ id: string(row.id), label: `${string(row.routeNumber, "Route")} · ${string(row.name)}`, deliveryWindowStart: timeValue(row.deliveryWindowStart), deliveryWindowEnd: timeValue(row.deliveryWindowEnd) })).filter(row => row.id));
      }
    }).catch(() => { if (active) setLoadError(kind === "payment" ? "Customers could not be loaded. Retry when the customer service is available." : "Delivery routes could not be loaded. You can still create a customer without a default route."); });
    return () => { active = false; };
  }, [kind]);

  function changeField(name: string, value: string) {
    setValues(current => {
      const next = { ...current, [name]: value };
      if (kind === "customer" && name === "name" && billingNameSameAsContact) next.billingName = value;
      if (kind === "customer" && name === "shopAddress" && billingAddressSameAsShop) next.billingAddress = value;
      return next;
    });
  }

  function chooseRoute(routeId: string) {
    const route = routeChoices.find(choice => choice.id === routeId);
    setValues(current => ({ ...current, defaultRouteId: routeId, deliveryWindowStart: route?.deliveryWindowStart ?? "", deliveryWindowEnd: route?.deliveryWindowEnd ?? "" }));
  }

  async function submit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault(); setError(""); setNotice("");
    const body: Record<string, unknown> = {};
    for (const field of spec.fields) {
      const value = (values[field.name] ?? "").trim();
      if (field.required && !value) { setError(`${field.label} is required.`); return; }
      if (!value) continue;
      if (field.type === "number") {
        const numericValue = Number(value);
        if (!Number.isFinite(numericValue) || numericValue < 0) { setError(`${field.label} must be a valid non-negative number.`); return; }
        body[field.name] = numericValue;
      } else if (field.name === "paidAt") body[field.name] = new Date(value).toISOString();
      else body[field.name] = value;
    }
    if (kind === "product" && !body.finalPrice && !body.taxablePrice) { setError("Enter a taxable price or a selling price."); return; }
    if (kind === "payment" && Number(body.amount) <= 0) { setError("Payment amount must be greater than zero."); return; }
    if (kind === "customer" && String(body.initialPassword ?? "").length < 12) { setError("Initial password must contain at least 12 characters."); return; }
    if (kind === "customer" && (!body.state || !/^\d{2}$/.test(String(body.stateCode)))) { setError("Enter a state and a two-digit state code."); return; }
    setBusy(true);
    try {
      const requestBody = capitalizeSelectedFields(body, humanReadableFields[kind] ?? []);
      const state = typeof requestBody.state === "string" ? capitalizeWords(requestBody.state) : "";
      const stateCode = typeof requestBody.stateCode === "string" ? requestBody.stateCode : "";
      const description = typeof requestBody.description === "string" ? requestBody.description : "";
      if (kind === "customer") { delete requestBody.state; delete requestBody.stateCode; }
      if (kind === "route") delete requestBody.description;
      const response = await fetch(`/api/backend/${spec.endpoint}`, { method: "POST", headers: { "Content-Type": "application/json" }, body: JSON.stringify(requestBody) });
      const result: unknown = await response.json().catch(() => null);
      if (!response.ok) { setError(readMessage(result, "The record could not be saved. Check the values and try again.")); return; }

      if (kind === "customer") {
        const customer = isRecord(result) && isRecord(result.customer) ? result.customer : null;
        const customerId = customer && typeof customer.id === "string" ? customer.id : "";
        if (!customerId) { setCreatedPath(listPath); setNotice("Customer creation succeeded, but the response did not include the customer ID needed to save state. State and state code may be missing. See docs/backend-api-requirements.md."); return; }
        const stateResponse = await fetch(`/api/backend/customers/${encodeURIComponent(customerId)}`, { method: "PATCH", headers: { "Content-Type": "application/json" }, body: JSON.stringify({ state, stateCode }) });
        const saved: unknown = await stateResponse.json().catch(() => null);
        if (!stateResponse.ok || !isRecord(saved) || saved.state !== state || saved.stateCode !== stateCode) {
          setCreatedPath(`/customers/${encodeURIComponent(customerId)}`);
          setNotice("Customer was created, but the backend did not save state and state code. Open the customer record; state persistence needs the API update in docs/backend-api-requirements.md.");
          return;
        }
        router.replace(`/customers/${encodeURIComponent(customerId)}`); router.refresh(); return;
      }

      if (kind === "route" && description) {
        const routeId = isRecord(result) && typeof result.id === "string" ? result.id : "";
        if (!routeId) { setCreatedPath(listPath); setNotice("Route was created, but its response did not include an ID for saving the description. See docs/backend-api-requirements.md."); return; }
        const descriptionResponse = await fetch(`/api/backend/routes/${encodeURIComponent(routeId)}`, { method: "PATCH", headers: { "Content-Type": "application/json" }, body: JSON.stringify({ description }) });
        const saved: unknown = await descriptionResponse.json().catch(() => null);
        if (!descriptionResponse.ok || !isRecord(saved) || saved.description !== description) {
          setCreatedPath(`/routes/${encodeURIComponent(routeId)}`);
          setNotice("Route was created, but its description was not saved because the backend does not support route descriptions yet. See docs/backend-api-requirements.md.");
          return;
        }
        router.replace(`/routes/${encodeURIComponent(routeId)}`); router.refresh(); return;
      }
      router.replace(listPath); router.refresh();
    } catch { setError("The backend service is unavailable."); }
    finally { setBusy(false); }
  }

  return <div className="mx-auto max-w-3xl"><Link href={listPath} className="text-sm text-slate-500 hover:text-indigo-600">← Back to list</Link><div className="mt-5 rounded-2xl border border-slate-200/80 bg-white shadow-sm">
    <div className="border-b border-slate-100 px-6 py-5"><p className="text-xs font-medium uppercase tracking-wider text-indigo-600">Create record</p><h2 className="mt-1 text-xl font-semibold text-slate-900">{spec.title}</h2><p className="mt-1.5 text-sm text-slate-500">{spec.description}</p></div>
    <form onSubmit={submit} className="space-y-5 p-6"><div className="grid gap-5 sm:grid-cols-2">{spec.fields.map(field => {
      const fieldChoices = field.name === "defaultRouteId" ? routeChoices : choices;
      const wide = field.name.toLowerCase().includes("address") || field.name === "description";
      const sameName = field.name === "billingName";
      const sameAddress = field.name === "billingAddress";
      const lockedToOwner = (sameName && billingNameSameAsContact) || (sameAddress && billingAddressSameAsShop);
      return <div key={field.name} className={wide ? "sm:col-span-2" : ""}><label htmlFor={field.name} className="mb-2 block text-sm font-medium text-slate-700">{field.label}{field.required && <span className="ml-1 text-rose-500">*</span>}</label>
        {field.type === "select" ? <select id={field.name} required={field.required} value={values[field.name] ?? ""} onChange={event => field.name === "defaultRouteId" ? chooseRoute(event.target.value) : setValues(current => ({ ...current, [field.name]: event.target.value }))} className="h-10 w-full rounded-lg border border-slate-200 bg-white px-3 text-sm outline-none focus:border-indigo-400 focus:ring-4 focus:ring-indigo-100"><option value="">Select {field.label.toLowerCase()}</option>{(field.options ?? fieldChoices.map(choice => choice.id)).map(option => <option key={option} value={option}>{field.options ? option : fieldChoices.find(choice => choice.id === option)?.label ?? "Route unavailable"}</option>)}</select>
          : field.type === "textarea" ? <textarea id={field.name} maxLength={field.maxLength ?? 1000} value={values[field.name] ?? ""} onChange={event => setValues(current => ({ ...current, [field.name]: event.target.value }))} rows={3} className="w-full rounded-lg border border-slate-200 bg-white px-3 py-2 text-sm" />
          : field.type === "datetime-local" ? <div className="flex gap-2"><input id={field.name} type="datetime-local" value={values[field.name] ?? ""} onChange={event => changeField(field.name, event.target.value)} className="h-10 min-w-0 flex-1 rounded-lg border border-slate-200 bg-white px-3 text-sm outline-none focus:border-indigo-400 focus:ring-4 focus:ring-indigo-100"/><button type="button" onClick={() => changeField(field.name, localDateTime(new Date()))} className="h-10 shrink-0 rounded-lg border border-slate-200 px-3 text-sm font-medium text-indigo-700 hover:bg-indigo-50">Today</button></div>
          : <input id={field.name} required={field.required && field.name !== "taxablePrice" && field.name !== "finalPrice"} disabled={lockedToOwner} type={field.type ?? "text"} maxLength={field.maxLength} inputMode={field.name === "stateCode" ? "numeric" : undefined} step={field.type === "number" ? "0.01" : undefined} value={values[field.name] ?? ""} onChange={event => changeField(field.name, field.name === "stateCode" ? event.target.value.replace(/\D/g, "").slice(0, 2) : event.target.value)} className="h-10 w-full rounded-lg border border-slate-200 bg-white px-3 text-sm outline-none focus:border-indigo-400 focus:ring-4 focus:ring-indigo-100 disabled:cursor-not-allowed disabled:bg-slate-100" />}
        {sameName && <label className="mt-2 flex items-center gap-2 text-xs font-normal text-slate-600"><input type="checkbox" checked={billingNameSameAsContact} onChange={event => { const checked = event.target.checked; setBillingNameSameAsContact(checked); if (checked) setValues(current => ({ ...current, billingName: current.name ?? "" })); }} className="size-4 rounded border-slate-300 text-indigo-600 focus:ring-indigo-500"/>Same as owner / contact name</label>}
        {sameAddress && <label className="mt-2 flex items-center gap-2 text-xs font-normal text-slate-600"><input type="checkbox" checked={billingAddressSameAsShop} onChange={event => { const checked = event.target.checked; setBillingAddressSameAsShop(checked); if (checked) setValues(current => ({ ...current, billingAddress: current.shopAddress ?? "" })); }} className="size-4 rounded border-slate-300 text-indigo-600 focus:ring-indigo-500"/>Same as shop / delivery address</label>}
        {field.hint && <p className="mt-1.5 text-[11px] leading-4 text-slate-400">{field.hint}</p>}</div>;
    })}</div>
      {loadError && <p role="alert" className="text-sm text-rose-700">{loadError}</p>}
      {notice && <div role="status" className="rounded-lg border border-amber-200 bg-amber-50 px-3 py-2.5 text-sm text-amber-900">{notice}{createdPath && <Link href={createdPath} className="ml-2 font-semibold underline">Open created record</Link>}</div>}
      {error && <p role="alert" className="flex items-start gap-2 rounded-lg border border-rose-200 bg-rose-50 px-3 py-2.5 text-sm text-rose-700"><AlertCircle className="mt-0.5 size-4 shrink-0" />{error}</p>}
      <div className="flex justify-end gap-2 border-t border-slate-100 pt-5"><Link href={listPath} className="rounded-lg px-4 py-2.5 text-sm font-medium text-slate-600 hover:bg-slate-50">Cancel</Link><button disabled={busy || Boolean(createdPath) || (kind === "payment" && !choices.length)} className="inline-flex min-w-32 items-center justify-center gap-2 rounded-lg bg-indigo-600 px-4 py-2.5 text-sm font-medium text-white hover:bg-indigo-700 disabled:opacity-60">{busy && <LoaderCircle className="size-4 animate-spin" />}{busy ? "Saving…" : createdPath ? "Created" : "Save record"}</button></div>
    </form>
  </div></div>;
}

function isRecord(value: unknown): value is Record<string, unknown> { return typeof value === "object" && value !== null && !Array.isArray(value); }
function string(value: unknown, fallback = ""): string { return typeof value === "string" ? value : fallback; }
function readMessage(payload: unknown, fallback: string): string { if (isRecord(payload) && typeof payload.message === "string") return payload.message; if (isRecord(payload) && Array.isArray(payload.message)) return payload.message.filter((item): item is string => typeof item === "string").join(" "); return fallback; }
function timeValue(value: unknown): string { return typeof value === "string" && /^\d{2}:\d{2}/.test(value) ? value.slice(0, 5) : ""; }
function localDateTime(date: Date): string { const pad = (part: number) => String(part).padStart(2, "0"); return `${date.getFullYear()}-${pad(date.getMonth() + 1)}-${pad(date.getDate())}T${pad(date.getHours())}:${pad(date.getMinutes())}`; }
