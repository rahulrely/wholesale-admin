"use client";

import { useEffect, useRef, useState, type FormEvent } from "react";
import { useRouter } from "next/navigation";
import Link from "next/link";
import { AlertCircle, LoaderCircle } from "lucide-react";
import { capitalizeSelectedFields } from "@/lib/utils";
import Image from "next/image";
import { CustomerCreationSuccessDialog } from "@/components/customers/customer-creation-success-dialog";
import type { CustomerAccountCredentialsData } from "@/types/customer-account";

type Field = {
  name: string;
  label: string;
  required?: boolean;
  type?: string;
  hint?: string;
  options?: string[];
  maxLength?: number;
};
type Choice = { id: string; label: string };
type RouteChoice = Choice & {
  deliveryWindowStart: string;
  deliveryWindowEnd: string;
};
type InvoiceChoice = Choice & { balanceDue: string };
const humanReadableFields: Record<string, string[]> = {
  customer: [
    "name",
    "outletName",
    "billingName",
    "shopAddress",
    "billingAddress",
    "state",
  ],
  product: ["name", "company", "category", "subcategory"],
  route: ["name"],
  payment: [],
};
const forms: Record<
  string,
  { title: string; description: string; endpoint: string; fields: Field[] }
> = {
  customer: {
    title: "Add a customer",
    description:
      "Create a retailer account. The backend assigns the customer code. State defaults to Uttar Pradesh (09). The initial password is delivered by the merchant through a separate secure channel.",
    endpoint: "customers",
    fields: [
      { name: "outletName", label: "Outlet / shop name", required: true },
      { name: "name", label: "Owner or contact name", required: true },
      { name: "phone", label: "Mobile number", required: true, type: "tel" },
      { name: "email", label: "Email address", type: "email" },
      {
        name: "initialPassword",
        label: "Initial account password",
        required: true,
        type: "password",
        hint: "At least 12 characters. Do not share this password through this dashboard.",
      },
      { name: "billingName", label: "Billing name", required: true },
      { name: "shopAddress", label: "Shop / delivery address", required: true },
      { name: "billingAddress", label: "Billing address", required: true },
      { name: "state", label: "State", required: true },
      {
        name: "stateCode",
        label: "State code",
        required: true,
        maxLength: 2,
        hint: "Two digits, for example 09 for Uttar Pradesh.",
      },
      {
        name: "defaultRouteId",
        label: "Default delivery route",
        type: "select",
      },
      {
        name: "deliveryWindowStart",
        label: "Delivery window starts",
        type: "time",
      },
      {
        name: "deliveryWindowEnd",
        label: "Delivery window ends",
        type: "time",
      },
    ],
  },
  product: {
    title: "Add a product",
    description:
      "Set the product’s GST percentage and enter either its pre-tax base price or GST-inclusive selling price.",
    endpoint: "products",
    fields: [
      { name: "sku", label: "SKU", required: true },
      { name: "name", label: "Product name", required: true },
      { name: "company", label: "Brand / company" },
      {
        name: "gstRate",
        label: "GST rate (%)",
        required: true,
        type: "number",
        hint: "Enter a percentage from 0 to 100, with up to 2 decimal places.",
      },
      {
        name: "taxablePrice",
        label: "Base price before GST (₹)",
        type: "number",
        hint: "Enter this or the GST-inclusive selling price below.",
      },
      {
        name: "finalPrice",
        label: "Selling price including GST (₹)",
        type: "number",
        hint: "Enter this or the pre-tax base price above.",
      },
      {
        name: "lowStockThreshold",
        label: "Low stock threshold",
        type: "number",
      },
      { name: "category", label: "Category" },
      { name: "subcategory", label: "Subcategory" },
      { name: "description", label: "Description" },
    ],
  },
  payment: {
    title: "Record a payment",
    description:
      "Record a collection for a customer. The backend updates the ledger and linked invoice where applicable.",
    endpoint: "payments",
    fields: [
      { name: "customerId", label: "Customer", required: true, type: "select" },
      { name: "invoiceId", label: "Apply payment to invoice (optional)", type: "select" },
      { name: "amount", label: "Amount (₹)", required: true, type: "number" },
      {
        name: "method",
        label: "Payment method",
        required: true,
        type: "select",
        options: [
          "CASH",
          "CHEQUE",
          "UPI",
          "IMPS",
          "NEFT",
          "RTGS",
          "ONLINE",
          "BANK_TRANSFER",
          "OTHER",
        ],
      },
      { name: "externalReference", label: "Transaction reference" },
      { name: "paidAt", label: "Payment date", type: "datetime-local" },
      { name: "notes", label: "Notes" },
    ],
  },
  route: {
    title: "Create a delivery route",
    description: "Add a named route, delivery window, and description.",
    endpoint: "routes",
    fields: [
      { name: "routeNumber", label: "Route number", required: true },
      { name: "name", label: "Route name", required: true },
      { name: "deliveryWindowStart", label: "Window starts", type: "time" },
      { name: "deliveryWindowEnd", label: "Window ends", type: "time" },
      {
        name: "description",
        label: "Route description",
        type: "textarea",
        hint: "Route descriptions need backend API support; the form will report if the backend cannot save one.",
      },
    ],
  },
};

export function CreateRecordForm({
  kind,
}: {
  kind: "customer" | "product" | "payment" | "route";
}) {
  const spec = forms[kind];
  const router = useRouter();
  const [values, setValues] = useState<Record<string, string>>(
    (): Record<string, string> =>
      kind === "customer" ? { state: "Uttar Pradesh", stateCode: "09" } :
        kind === "product" ? { quantityLayerCount: "1" } : {},
  );
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState("");
  const [notice, setNotice] = useState("");
  const [createdPath, setCreatedPath] = useState("");
  const [customerCredentials, setCustomerCredentials] = useState<CustomerAccountCredentialsData | null>(null);
  const [createdCustomerCode, setCreatedCustomerCode] = useState("");
  const [billingNameSameAsContact, setBillingNameSameAsContact] =
    useState(false);
  const [billingAddressSameAsShop, setBillingAddressSameAsShop] =
    useState(false);
  const [choices, setChoices] = useState<Choice[]>([]);
  const [routeChoices, setRouteChoices] = useState<RouteChoice[]>([]);
  const [invoiceChoices, setInvoiceChoices] = useState<InvoiceChoice[]>([]);
  const [invoiceLoadError, setInvoiceLoadError] = useState("");
  const [loadError, setLoadError] = useState("");
  const [imageFile, setImageFile] = useState<File | null>(null);
  const [imagePreview, setImagePreview] = useState("");
  const imageUrl = useRef<string | null>(null);
  const listPath =
    kind === "customer"
      ? "/customers"
      : kind === "product"
        ? "/products"
        : kind === "payment"
          ? "/payments"
          : "/routes";

  useEffect(() => {
    const path =
      kind === "payment"
        ? "/customers"
        : kind === "customer"
          ? "/routes"
          : null;
    if (!path) return;
    let active = true;
    fetch(`/api/backend${path}`)
      .then(async (response) => {
        if (!response.ok) throw new Error();
        const rows = await response.json();
        if (!Array.isArray(rows)) throw new Error();
        if (!active) return;
        if (kind === "payment") {
          setChoices(
            rows
              .filter(isRecord)
              .map((row) => ({
                id: string(row.id),
                label: `${string(row.outletName, "Retailer")} · Customer code: ${string(row.customerCode, "unavailable")}`,
              }))
              .filter((row) => row.id),
          );
        } else {
          setRouteChoices(
            rows
              .filter(isRecord)
              .filter((row) => row.isActive !== false)
              .map((row) => ({
                id: string(row.id),
                label: `${string(row.routeNumber, "Route")} · ${string(row.name)}`,
                deliveryWindowStart: timeValue(row.deliveryWindowStart),
                deliveryWindowEnd: timeValue(row.deliveryWindowEnd),
              }))
              .filter((row) => row.id),
          );
        }
      })
      .catch(() => {
        if (active)
          setLoadError(
            kind === "payment"
              ? "Customers could not be loaded. Retry when the customer service is available."
              : "Delivery routes could not be loaded. You can still create a customer without a default route.",
          );
      });
    return () => {
      active = false;
    };
  }, [kind]);

  useEffect(() => {
    if (kind !== "payment" || !values.customerId) return;
    let active = true;
    fetch(`/api/backend/invoices?paymentStatus=DUE&customerId=${encodeURIComponent(values.customerId)}`)
      .then(async (response) => {
        const payload: unknown = await response.json().catch(() => null);
        if (!response.ok || !Array.isArray(payload)) throw new Error(readMessage(payload, "Open invoices could not be loaded."));
        const options = payload.filter(isRecord).flatMap((row): InvoiceChoice[] => {
          const invoiceId = string(row.id);
          const number = string(row.invoiceNumber);
          const gross = Number(row.grandTotal ?? row.totalAmount);
          const paid = Number(row.amountPaid ?? 0);
          const due = Number(row.balanceDue ?? (Number.isFinite(gross) ? gross - paid : NaN));
          if (!invoiceId || !number || !Number.isFinite(due) || due <= 0) return [];
          return [{ id: invoiceId, label: `${number} · Due ₹${due.toFixed(2)}`, balanceDue: due.toFixed(2) }];
        });
        if (active) setInvoiceChoices(options);
      })
      .catch((reason: unknown) => { if (active) setInvoiceLoadError(reason instanceof Error ? reason.message : "Open invoices could not be loaded."); })
    return () => { active = false; };
  }, [kind, values.customerId]);

  useEffect(
    () => () => {
      if (imageUrl.current) URL.revokeObjectURL(imageUrl.current);
    },
    [],
  );
  function selectImage(file: File | null) {
    if (imageUrl.current) URL.revokeObjectURL(imageUrl.current);
    imageUrl.current = file ? URL.createObjectURL(file) : null;
    setImageFile(file);
    setImagePreview(imageUrl.current ?? "");
  }

  function changeField(name: string, value: string) {
    setValues((current) => {
      const next = { ...current, [name]: value };
      if (kind === "customer" && name === "name" && billingNameSameAsContact)
        next.billingName = value;
      if (
        kind === "customer" &&
        name === "shopAddress" &&
        billingAddressSameAsShop
      )
        next.billingAddress = value;
      return next;
    });
  }

  function chooseRoute(routeId: string) {
    const route = routeChoices.find((choice) => choice.id === routeId);
    setValues((current) => ({
      ...current,
      defaultRouteId: routeId,
      deliveryWindowStart: route?.deliveryWindowStart ?? "",
      deliveryWindowEnd: route?.deliveryWindowEnd ?? "",
    }));
  }

  async function submit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    setError("");
    setNotice("");
    const body: Record<string, unknown> = {};
    for (const field of spec.fields) {
      const value = (values[field.name] ?? "").trim();
      if (field.required && !value) {
        setError(`${field.label} is required.`);
        return;
      }
      if (!value) continue;
      if (field.type === "number") {
        const numericValue = Number(value);
        if (!Number.isFinite(numericValue) || numericValue < 0) {
          setError(`${field.label} must be a valid non-negative number.`);
          return;
        }
        body[field.name] = numericValue;
      } else if (field.name === "paidAt")
        body[field.name] = new Date(value).toISOString();
      else body[field.name] = value;
    }
    if (kind === "product") {
      const hasTaxablePrice = body.taxablePrice !== undefined;
      const hasFinalPrice = body.finalPrice !== undefined;
      if (hasTaxablePrice === hasFinalPrice) {
        setError(
          "Enter exactly one price: base price before GST or selling price including GST.",
        );
        return;
      }
      const gstText = values.gstRate?.trim() ?? "";
      if (
        !/^(?:\d{1,2}|100)(?:\.\d{1,2})?$/.test(gstText) ||
        Number(gstText) < 0 ||
        Number(gstText) > 100
      ) {
        setError(
          "GST rate must be between 0 and 100 with at most 2 decimal places.",
        );
        return;
      }
    }
    if (kind === "payment" && Number(body.amount) <= 0) {
      setError("Payment amount must be greater than zero.");
      return;
    }
    if (kind === "payment" && values.invoiceId) {
      const selectedInvoice = invoiceChoices.find((invoice) => invoice.id === values.invoiceId);
      if (!selectedInvoice) {
        setError("The selected invoice is no longer available. Refresh the invoice list and retry.");
        return;
      }
      if (Number(body.amount) > Number(selectedInvoice.balanceDue)) {
        setError(`Payment cannot exceed this invoice’s outstanding balance of ₹${selectedInvoice.balanceDue}.`);
        return;
      }
    }
    if (kind === "customer" && String(body.initialPassword ?? "").length < 12) {
      setError("Initial password must contain at least 12 characters.");
      return;
    }
    if (
      kind === "customer" &&
      (!body.state || !/^\d{2}$/.test(String(body.stateCode)))
    ) {
      setError("Enter a state and a two-digit state code.");
      return;
    }
    if (kind === "product") {
      const count = Number(values.quantityLayerCount ?? "1");
      const anyLayerInput = ["layerAName", "layerBName", "layerCName", "layerCPerLayerB", "layerBPerLayerA"].some((key) => Boolean(values[key]?.trim()));
      if (!anyLayerInput && count === 1) {
        // Quantity configuration is optional at product creation.
      } else {
      const activeNames = [
        ...(count === 3 ? [values.layerAName] : []),
        ...(count >= 2 ? [values.layerBName] : []),
        values.layerCName,
      ].map((name) => (name ?? "").trim());
      if (activeNames.some((name) => !name || name.length > 40)) {
        setError("Enter a name of up to 40 characters for each configured unit.");
        return;
      }
      if (new Set(activeNames.map((name) => name.toLocaleLowerCase())).size !== activeNames.length) {
        setError("Quantity unit names must be distinct.");
        return;
      }
      const activeFactors = [
        ...(count >= 2 ? [values.layerCPerLayerB] : []),
        ...(count === 3 ? [values.layerBPerLayerA] : []),
      ];
      if (activeFactors.some((factor) => !/^[1-9]\d*$/.test(factor ?? "") || !Number.isSafeInteger(Number(factor)))) {
        setError("Conversion factors must be positive whole numbers.");
        return;
      }
      }
      if (
        imageFile &&
        !["image/jpeg", "image/png", "image/webp"].includes(imageFile.type)
      ) {
        setError("Choose a JPEG, PNG, or WebP image.");
        return;
      }
      if (imageFile && imageFile.size > 5 * 1024 * 1024) {
        setError("Product images must be 5 MB or smaller.");
        return;
      }
    }
    setBusy(true);
    try {
      const requestBody = capitalizeSelectedFields(
        body,
        humanReadableFields[kind] ?? [],
      );
      if (kind === "product")
        for (const field of [
          ...(Number(values.quantityLayerCount) === 3 ? ["layerAName", "layerBPerLayerA"] : []),
          ...(Number(values.quantityLayerCount) >= 2 ? ["layerBName", "layerCPerLayerB"] : []),
          "layerCName",
        ]) {
          const value = values[field]?.trim();
          if (value)
            requestBody[field] = field.endsWith("Name") ? value : Number(value);
        }
      const description =
        typeof requestBody.description === "string"
          ? requestBody.description
          : "";
      if (kind === "route") delete requestBody.description;
      let bodyToSend: BodyInit = JSON.stringify(requestBody);
      const headers: HeadersInit = { "Content-Type": "application/json" };
      if (kind === "product" && imageFile) {
        const form = new FormData();
        for (const [key, value] of Object.entries(requestBody))
          form.append(key, String(value));
        form.append("image", imageFile);
        bodyToSend = form;
        // Browser supplies the multipart boundary; do not set Content-Type.
        Object.keys(headers).forEach(
          (key) => delete (headers as Record<string, string>)[key],
        );
      }
      const response = await fetch(`/api/backend/${spec.endpoint}`, {
        method: "POST",
        headers,
        body: bodyToSend,
      });
      const result: unknown = await response.json().catch(() => null);
      if (!response.ok) {
        setError(
          readMessage(
            result,
            "The record could not be saved. Check the values and try again.",
          ),
        );
        return;
      }

      if (kind === "customer") {
        const customer =
          isRecord(result) && isRecord(result.customer)
            ? result.customer
            : result;
        const customerRecord = isRecord(customer) ? customer : {};
        const resultRecord = isRecord(result) ? result : {};
        const user = isRecord(customerRecord.user) ? customerRecord.user : {};
        const loginId =
          string(customerRecord.loginId) ||
          string(customerRecord.identifier) ||
          string(resultRecord.loginId) ||
          string(resultRecord.identifier) ||
          string(user.loginId) ||
          string(user.identifier) ||
          string(user.phone) ||
          string(user.mobileNumber) ||
          string(user.email) ||
          string(customerRecord.phone) ||
          string(customerRecord.mobileNumber) ||
          string(customerRecord.mobileNo) ||
          values.phone ||
          "";
        const customerId =
          typeof customerRecord.id === "string"
            ? customerRecord.id
            : "";
        const customerCode = string(customerRecord.customerCode);
        const credentials: CustomerAccountCredentialsData = {
          loginId,
          temporaryPassword: values.initialPassword ?? "",
          outletName: string(customerRecord.outletName, values.outletName ?? ""),
          shopAddress: string(customerRecord.shopAddress, values.shopAddress ?? ""),
          billingName: string(customerRecord.billingName, values.billingName ?? ""),
          billingAddress: string(customerRecord.billingAddress, values.billingAddress ?? ""),
          mobileNumber: string(customerRecord.phone, string(customerRecord.mobileNumber, string(customerRecord.mobileNo, values.phone ?? ""))),
          email: string(customerRecord.email, string(user.email, values.email ?? "")) || null,
          ownerName: string(resultRecord.ownerName, string(customerRecord.ownerName, "OCTEN")),
        };
        setValues((current) => ({ ...current, initialPassword: "" }));
        setCreatedPath(customerId ? `/customers/${encodeURIComponent(customerId)}` : listPath);
        setCreatedCustomerCode(customerCode);
        setCustomerCredentials(credentials);
        return;
      }

      if (kind === "route" && description) {
        const routeId =
          isRecord(result) && typeof result.id === "string" ? result.id : "";
        if (!routeId) {
          setCreatedPath(listPath);
          setNotice(
            "Route was created, but its response did not include an ID for saving the description. See docs/backend-api-requirements.md.",
          );
          return;
        }
        const descriptionResponse = await fetch(
          `/api/backend/routes/${encodeURIComponent(routeId)}`,
          {
            method: "PATCH",
            headers: { "Content-Type": "application/json" },
            body: JSON.stringify({ description }),
          },
        );
        const saved: unknown = await descriptionResponse
          .json()
          .catch(() => null);
        if (
          !descriptionResponse.ok ||
          !isRecord(saved) ||
          saved.description !== description
        ) {
          setCreatedPath(`/routes/${encodeURIComponent(routeId)}`);
          setNotice(
            "Route was created, but its description was not saved because the backend does not support route descriptions yet. See docs/backend-api-requirements.md.",
          );
          return;
        }
        router.replace(`/routes/${encodeURIComponent(routeId)}`);
        router.refresh();
        return;
      }
      router.replace(listPath);
      router.refresh();
    } catch {
      setError("The backend service is unavailable.");
    } finally {
      setBusy(false);
    }
  }

  return (
    <>
    <div className="mx-auto max-w-3xl">
      <Link
        href={listPath}
        className="text-sm text-slate-500 hover:text-indigo-600"
      >
        ← Back to list
      </Link>
      <div className="mt-5 rounded-2xl border border-slate-200/80 bg-white shadow-sm">
        <div className="border-b border-slate-100 px-6 py-5">
          <p className="text-xs font-medium uppercase tracking-wider text-indigo-600">
            Create record
          </p>
          <h2 className="mt-1 text-xl font-semibold text-slate-900">
            {spec.title}
          </h2>
          <p className="mt-1.5 text-sm text-slate-500">{spec.description}</p>
        </div>
        <form onSubmit={submit} className="space-y-5 p-6">
          {kind === "product" && (
            <section className="rounded-xl border border-slate-200 p-4">
              <h3 className="text-sm font-semibold text-slate-800">
                Product image
              </h3>
              <div className="mt-3 flex flex-wrap items-center gap-4">
                {imagePreview ? (
                  <Image
                    src={imagePreview}
                    alt="Product preview"
                    width={96}
                    height={96}
                    unoptimized
                    className="size-24 rounded-lg border border-slate-200 object-cover"
                  />
                ) : (
                  <div className="grid size-24 place-items-center rounded-lg bg-slate-100 text-xs text-slate-400">
                    No image
                  </div>
                )}
                <div>
                  <input
                    type="file"
                    accept="image/jpeg,image/png,image/webp"
                    onChange={(event) =>
                      selectImage(event.target.files?.[0] ?? null)
                    }
                    className="block max-w-full text-sm text-slate-600 file:mr-3 file:rounded-lg file:border-0 file:bg-indigo-50 file:px-3 file:py-2 file:text-xs file:font-semibold file:text-indigo-700"
                  />
                  <p className="mt-1 text-xs text-slate-400">
                    JPEG, PNG, or WebP · up to 5 MB. Uploads through the
                    backend.
                  </p>
                  {imageFile && (
                    <button
                      type="button"
                      onClick={() => selectImage(null)}
                      className="mt-2 text-xs font-semibold text-rose-700"
                    >
                      Remove selected image
                    </button>
                  )}
                </div>
              </div>
            </section>
          )}
          <div className="grid gap-5 sm:grid-cols-2">
            {spec.fields.map((field) => {
              const fieldChoices =
                field.name === "defaultRouteId" ? routeChoices : field.name === "invoiceId" ? invoiceChoices : choices;
              const wide =
                field.name.toLowerCase().includes("address") ||
                field.name === "description";
              const sameName = field.name === "billingName";
              const sameAddress = field.name === "billingAddress";
              const lockedToOwner =
                (sameName && billingNameSameAsContact) ||
                (sameAddress && billingAddressSameAsShop);
              return (
                <div key={field.name} className={wide ? "sm:col-span-2" : ""}>
                  <label
                    htmlFor={field.name}
                    className="mb-2 block text-sm font-medium text-slate-700"
                  >
                    {field.label}
                    {field.required && (
                      <span className="ml-1 text-rose-500">*</span>
                    )}
                  </label>
                  {field.type === "select" ? (
                    <select
                      id={field.name}
                      required={field.required}
                      value={values[field.name] ?? ""}
                      onChange={(event) => {
                        if (field.name === "defaultRouteId") {
                          chooseRoute(event.target.value);
                        } else {
                          if (field.name === "customerId") {
                            setInvoiceChoices([]);
                            setInvoiceLoadError("");
                          }
                          setValues((current) => ({
                              ...current,
                              [field.name]: event.target.value,
                              ...(field.name === "customerId" ? { invoiceId: "" } : {}),
                            }));
                        }
                      }}
                      className="h-10 w-full rounded-lg border border-slate-200 bg-white px-3 text-sm outline-none focus:border-indigo-400 focus:ring-4 focus:ring-indigo-100"
                    >
                      <option value="">
                        Select {field.label.toLowerCase()}
                      </option>
                      {(
                        field.options ?? fieldChoices.map((choice) => choice.id)
                      ).map((option) => (
                        <option key={option} value={option}>
                          {field.options
                            ? option
                          : field.name === "invoiceId"
                            ? (invoiceChoices.find((choice) => choice.id === option)?.label ?? "Invoice unavailable")
                            : (fieldChoices.find(
                                (choice) => choice.id === option,
                              )?.label ?? "Route unavailable")}
                        </option>
                      ))}
                    </select>
                  ) : field.type === "datetime-local" ? (
                    <div className="flex gap-2">
                      <input id={field.name} type="datetime-local" value={values[field.name] ?? ""} onChange={(event) => changeField(field.name, event.target.value)} className="h-10 min-w-0 flex-1 rounded-lg border border-slate-200 bg-white px-3 text-sm outline-none focus:border-indigo-400 focus:ring-4 focus:ring-indigo-100" />
                      <button type="button" onClick={() => changeField(field.name, localDateTime(new Date()))} className="h-10 shrink-0 rounded-lg border border-slate-200 px-3 text-sm font-medium text-indigo-700 hover:bg-indigo-50">Today</button>
                    </div>
                  ) : field.type === "textarea" ? (
                    <textarea
                      id={field.name}
                      maxLength={field.maxLength ?? 1000}
                      value={values[field.name] ?? ""}
                      onChange={(event) =>
                        setValues((current) => ({
                          ...current,
                          [field.name]: event.target.value,
                        }))
                      }
                      rows={3}
                      className="w-full rounded-lg border border-slate-200 bg-white px-3 py-2 text-sm"
                    />
                  ) : (
                    <input
                      id={field.name}
                      required={
                        field.required &&
                        field.name !== "taxablePrice" &&
                        field.name !== "finalPrice"
                      }
                      disabled={lockedToOwner}
                      type={field.type ?? "text"}
                      min={field.name === "gstRate" ? 0 : undefined}
                      max={field.name === "gstRate" ? 100 : undefined}
                      maxLength={field.maxLength}
                      inputMode={
                        field.name === "stateCode" ? "numeric" : undefined
                      }
                      step={field.type === "number" ? "0.01" : undefined}
                      value={values[field.name] ?? ""}
                      onChange={(event) =>
                        changeField(
                          field.name,
                          field.name === "stateCode"
                            ? event.target.value.replace(/\D/g, "").slice(0, 2)
                            : event.target.value,
                        )
                      }
                      className="h-10 w-full rounded-lg border border-slate-200 bg-white px-3 text-sm outline-none focus:border-indigo-400 focus:ring-4 focus:ring-indigo-100 disabled:cursor-not-allowed disabled:bg-slate-100"
                    />
                  )}
                  {field.name === "invoiceId" && invoiceLoadError && <p role="alert" className="mt-1 text-xs text-rose-700">{invoiceLoadError}</p>}
                  {sameName && (
                    <label className="mt-2 flex items-center gap-2 text-xs font-normal text-slate-600">
                      <input
                        type="checkbox"
                        checked={billingNameSameAsContact}
                        onChange={(event) => {
                          const checked = event.target.checked;
                          setBillingNameSameAsContact(checked);
                          if (checked)
                            setValues((current) => ({
                              ...current,
                              billingName: current.name ?? "",
                            }));
                        }}
                        className="size-4 rounded border-slate-300 text-indigo-600 focus:ring-indigo-500"
                      />
                      Same as owner / contact name
                    </label>
                  )}
                  {sameAddress && (
                    <label className="mt-2 flex items-center gap-2 text-xs font-normal text-slate-600">
                      <input
                        type="checkbox"
                        checked={billingAddressSameAsShop}
                        onChange={(event) => {
                          const checked = event.target.checked;
                          setBillingAddressSameAsShop(checked);
                          if (checked)
                            setValues((current) => ({
                              ...current,
                              billingAddress: current.shopAddress ?? "",
                            }));
                        }}
                        className="size-4 rounded border-slate-300 text-indigo-600 focus:ring-indigo-500"
                      />
                      Same as shop / delivery address
                    </label>
                  )}
                  {field.hint && (
                    <p className="mt-1.5 text-[11px] leading-4 text-slate-400">
                      {field.hint}
                    </p>
                  )}
                </div>
              );
            })}
          </div>
          {kind === "product" && (
            <section className="space-y-4 rounded-xl border border-slate-200 p-4">
              <div>
                <h3 className="text-sm font-semibold text-slate-800">
                  Quantity Configuration
                </h3>
                <p className="mt-1 text-xs text-slate-500">
                  Optional. Inventory is stored in the smallest unit.
                </p>
              </div>
              <label className="block max-w-xs text-xs font-medium text-slate-600">
                Number of units
                <select value={values.quantityLayerCount ?? "1"} onChange={(event) => changeField("quantityLayerCount", event.target.value)} className="mt-1.5 h-10 w-full rounded-lg border border-slate-200 px-3 text-sm">
                  <option value="1">1 unit</option><option value="2">2 units</option><option value="3">3 units</option>
                </select>
              </label>
              <div className="mt-4 grid gap-4 sm:grid-cols-3">
                {(
                  [
                    ...(Number(values.quantityLayerCount) === 3 ? [["layerAName", "Largest unit"]] : []),
                    ...(Number(values.quantityLayerCount) >= 2 ? [["layerBName", "Intermediate unit"]] : []),
                    ["layerCName", "Smallest unit"],
                  ] as const
                ).map(([name, label]) => (
                  <label
                    key={name}
                    className="text-xs font-medium text-slate-600"
                  >
                    {label}
                    <input
                      value={values[name] ?? ""}
                      onChange={(event) =>
                        changeField(name, event.target.value)
                      }
                      maxLength={40}
                      className="mt-1.5 h-10 w-full rounded-lg border border-slate-200 px-3 text-sm"
                      placeholder={label}
                    />
                  </label>
                ))}
              </div>
              <div className="mt-4 grid gap-4 sm:grid-cols-2">
                {(
                  [
                    ...(Number(values.quantityLayerCount) >= 2 ? [["layerCPerLayerB", "Smallest units per intermediate unit"]] : []),
                    ...(Number(values.quantityLayerCount) === 3 ? [["layerBPerLayerA", "Intermediate units per largest unit"]] : []),
                  ] as const
                ).map(([name, label]) => (
                  <label
                    key={name}
                    className="text-xs font-medium text-slate-600"
                  >
                    {label}
                    <input
                      type="number"
                      min="1"
                      step="1"
                      value={values[name] ?? ""}
                      onChange={(event) =>
                        changeField(name, event.target.value)
                      }
                      className="mt-1.5 h-10 w-full rounded-lg border border-slate-200 px-3 text-sm"
                    />
                  </label>
                ))}
              </div>
              {values.layerCName && (Number(values.quantityLayerCount) === 1 || values.layerCPerLayerB) && (Number(values.quantityLayerCount) < 3 || values.layerBPerLayerA) && (
                  <div className="rounded-lg bg-slate-50 p-3 text-xs text-slate-600">
                    <p className="font-semibold text-slate-700">
                      Conversion preview
                    </p>
                    {Number(values.quantityLayerCount) >= 2 && <p className="mt-1">
                      1 {values.layerBName} = {values.layerCPerLayerB}{" "}
                      {values.layerCName}
                    </p>}
                    {Number(values.quantityLayerCount) === 3 && <p>
                      1 {values.layerAName} = {values.layerBPerLayerA}{" "}
                      {values.layerBName} ={" "}
                      {Number(values.layerCPerLayerB) *
                        Number(values.layerBPerLayerA)}{" "}
                      {values.layerCName}
                    </p>}
                  </div>
                )}
            </section>
          )}
          {loadError && (
            <p role="alert" className="text-sm text-rose-700">
              {loadError}
            </p>
          )}
          {notice && (
            <div
              role="status"
              className="rounded-lg border border-amber-200 bg-amber-50 px-3 py-2.5 text-sm text-amber-900"
            >
              {notice}
              {createdPath && (
                <Link
                  href={createdPath}
                  className="ml-2 font-semibold underline"
                >
                  Open created record
                </Link>
              )}
            </div>
          )}
          {error && (
            <p
              role="alert"
              className="flex items-start gap-2 rounded-lg border border-rose-200 bg-rose-50 px-3 py-2.5 text-sm text-rose-700"
            >
              <AlertCircle className="mt-0.5 size-4 shrink-0" />
              {error}
            </p>
          )}
          <div className="flex justify-end gap-2 border-t border-slate-100 pt-5">
            <Link
              href={listPath}
              className="rounded-lg px-4 py-2.5 text-sm font-medium text-slate-600 hover:bg-slate-50"
            >
              Cancel
            </Link>
            <button
              disabled={
                busy ||
                Boolean(createdPath) ||
                (kind === "payment" && !choices.length)
              }
              className="inline-flex min-w-32 items-center justify-center gap-2 rounded-lg bg-indigo-600 px-4 py-2.5 text-sm font-medium text-white hover:bg-indigo-700 disabled:opacity-60"
            >
              {busy && <LoaderCircle className="size-4 animate-spin" />}
              {busy ? "Saving…" : createdPath ? "Created" : "Save record"}
            </button>
          </div>
        </form>
      </div>
    </div>
    {customerCredentials && (
      <CustomerCreationSuccessDialog
        data={customerCredentials}
        customerCode={createdCustomerCode}
        onClose={() => {
          setCustomerCredentials(null);
          setCreatedCustomerCode("");
          const destination = createdPath || listPath;
          router.replace(destination);
          router.refresh();
        }}
      />
    )}
    </>
  );
}

function isRecord(value: unknown): value is Record<string, unknown> {
  return typeof value === "object" && value !== null && !Array.isArray(value);
}
function string(value: unknown, fallback = ""): string {
  return typeof value === "string" ? value : fallback;
}
function readMessage(payload: unknown, fallback: string): string {
  if (isRecord(payload) && typeof payload.message === "string")
    return payload.message;
  if (isRecord(payload) && Array.isArray(payload.message))
    return payload.message
      .filter((item): item is string => typeof item === "string")
      .join(" ");
  return fallback;
}
function timeValue(value: unknown): string {
  return typeof value === "string" && /^\d{2}:\d{2}/.test(value)
    ? value.slice(0, 5)
    : "";
}
function localDateTime(date: Date): string {
  const pad = (part: number) => String(part).padStart(2, "0");
  return `${date.getFullYear()}-${pad(date.getMonth() + 1)}-${pad(date.getDate())}T${pad(date.getHours())}:${pad(date.getMinutes())}`;
}
