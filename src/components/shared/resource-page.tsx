import Link from "next/link";
import { cookies } from "next/headers";
import { ArrowLeft, ArrowRight, Plus } from "lucide-react";
import { ACCESS_COOKIE, baseUrl } from "@/lib/auth";
import {
  ResourceTable,
  type RecordRow,
} from "@/components/shared/resource-table";
import { MarkAllNotificationsRead } from "@/components/shared/notification-actions";
import {
  BulkPaymentDueNotifications,
  type DueRecipient,
} from "@/components/shared/payment-due-notifications";

type SearchParams = Record<string, string | string[] | undefined>;
type FilterOption = { id: string; label: string };

const configs: Record<
  string,
  {
    title: string;
    description: string;
    endpoint: string;
    key?: string;
    columns: { key: string; label: string }[];
    action?: { href: string; label: string };
  }
> = {
  customers: {
    title: "Customers",
    description: "Retail accounts, outlet details, and customer activity.",
    endpoint: "customers",
    columns: [
      { key: "customerCode", label: "Customer code" },
      { key: "outletName", label: "Outlet" },
      { key: "billingName", label: "Name (billing name)" },
      { key: "phone", label: "Mobile number" },
      { key: "isActive", label: "Status" },
    ],
    action: { href: "/customers/new", label: "Add customer" },
  },
  products: {
    title: "Products & stock",
    description: "Your catalog, selling prices, and on-hand quantities.",
    endpoint: "products",
    columns: [
      { key: "productCode", label: "Product code" },
      { key: "name", label: "Product" },
      { key: "company", label: "Brand" },
      { key: "sellingPrice", label: "Price" },
      { key: "stockQuantity", label: "Stock" },
      { key: "isActive", label: "Status" },
    ],
    action: { href: "/products/new", label: "Add product" },
  },
  orders: {
    title: "Orders",
    description: "Review incoming orders and track their fulfillment status.",
    endpoint: "orders",
    columns: [
      { key: "orderCode", label: "Order code" },
      { key: "billingName", label: "Billing name" },
      { key: "createdAt", label: "Received" },
      { key: "estimatedTotal", label: "Estimate (₹)" },
      { key: "status", label: "Status" },
    ],
  },
  invoices: {
    title: "Invoices",
    description: "Invoices generated from confirmed orders.",
    endpoint: "invoices",
    columns: [
      { key: "invoiceNumber", label: "Invoice" },
      { key: "billingName", label: "Billing name" },
      { key: "orderCode", label: "Order code" },
      { key: "issuedAt", label: "Issued" },
      { key: "totalAmount", label: "Total (₹)" },
      { key: "status", label: "Status" },
    ],
  },
  payments: {
    title: "Payments",
    description: "Collections recorded against customer accounts.",
    endpoint: "payments",
    columns: [
      { key: "externalReference", label: "Reference" },
      { key: "billingName", label: "Billing name" },
      { key: "paidAt", label: "Date" },
      { key: "amount", label: "Amount (₹)" },
      { key: "method", label: "Method" },
    ],
    action: { href: "/payments/new", label: "Record payment" },
  },
  ledger: {
    title: "Khata / outstanding credit",
    description: "Customer balances derived by the backend ledger service.",
    endpoint: "ledger/outstanding",
    key: "customers",
    columns: [
      { key: "customer.outletName", label: "Outlet" },
      { key: "customer.customerCode", label: "Customer code" },
      { key: "outstandingBalance", label: "Outstanding (₹)" },
      { key: "ledgerEntryCount", label: "Transactions" },
    ],
  },
  deliveries: {
    title: "Deliveries",
    description: "Scheduled drops and their latest delivery status.",
    endpoint: "deliveries",
    columns: [
      { key: "order.orderCode", label: "Order code" },
      { key: "billingName", label: "Billing name" },
      { key: "scheduledAt", label: "Scheduled" },
      { key: "status", label: "Status" },
    ],
    action: { href: "/deliveries/new", label: "Schedule delivery" },
  },
  routes: {
    title: "Routes",
    description: "Delivery areas and configured delivery windows.",
    endpoint: "routes",
    columns: [
      { key: "routeNumber", label: "Route" },
      { key: "name", label: "Name" },
      { key: "deliveryWindowStart", label: "From" },
      { key: "deliveryWindowEnd", label: "Until" },
      { key: "isActive", label: "Status" },
    ],
    action: { href: "/routes/new", label: "Create route" },
  },
  notifications: {
    title: "Notifications",
    description: "In-app updates for your merchant account.",
    endpoint: "notifications",
    columns: [
      { key: "title", label: "Notification" },
      { key: "type", label: "Type" },
      { key: "createdAt", label: "Received" },
      { key: "isRead", label: "Read" },
    ],
  },
};
function rows(data: unknown, key?: string): RecordRow[] {
  if (Array.isArray(data)) return data as RecordRow[];
  if (
    data &&
    typeof data === "object" &&
    key &&
    Array.isArray((data as Record<string, unknown>)[key])
  )
    return (data as Record<string, unknown>)[key] as RecordRow[];
  return [];
}
function dueRecipients(records: RecordRow[]): DueRecipient[] {
  return records.flatMap((row) => {
    const customer =
      row.customer &&
      typeof row.customer === "object" &&
      !Array.isArray(row.customer)
        ? (row.customer as Record<string, unknown>)
        : {};
    const id =
      typeof customer.id === "string"
        ? customer.id
        : typeof row.customerId === "string"
          ? row.customerId
          : "";
    const balanceDue = Number(
      row.outstandingBalance ?? row.balanceDue ?? customer.outstandingBalance,
    );
    if (!id || !Number.isFinite(balanceDue) || balanceDue <= 0) return [];
    return [
      {
        id,
        customerCode:
          typeof customer.customerCode === "string"
            ? customer.customerCode
            : "Customer code unavailable",
        name: String(customer.outletName ?? customer.billingName ?? "Customer"),
        balanceDue,
      },
    ];
  });
}
function queryValues(
  params: SearchParams,
  kind: string,
): Record<string, string> {
  const allowed: Record<string, string[]> = {
    customers: ["isActive", "routeId", "paymentDue", "undelivered", "search"],
    invoices: ["status", "paymentStatus", "customerId", "search"],
    orders: ["status", "customerId", "routeId", "paymentStatus", "search"],
    products: ["stockMin", "stockMax", "search"],
  };
  const values: Record<string, string> = {};
  for (const key of allowed[kind] ?? []) {
    const value = params[key];
    if (typeof value === "string" && value.trim()) values[key] = value.trim();
  }
  return values;
}
async function readOptions(
  path: string,
  token: string | null | undefined,
): Promise<RecordRow[]> {
  if (!token) return [];
  try {
    const response = await fetch(`${baseUrl()}/${path}`, {
      headers: { Authorization: `Bearer ${token}` },
      cache: "no-store",
    });
    return response.ok ? rows(await response.json()) : [];
  } catch {
    return [];
  }
}

export async function ResourcePage({
  kind,
  searchParams,
}: {
  kind: string;
  searchParams?: Promise<SearchParams>;
}) {
  const config = configs[kind];
  if (!config) return <GapPage kind={kind} />;
  const token = (await cookies()).get(ACCESS_COOKIE)?.value;
  const params = searchParams ? await searchParams : {};
  const filters = queryValues(params, kind);
  const query = new URLSearchParams(filters).toString();
  let failed = false;
  let data: unknown = null;
  try {
    if (token) {
      const res = await fetch(
        `${baseUrl()}/${config.endpoint}${query ? `?${query}` : ""}`,
        { headers: { Authorization: `Bearer ${token}` }, cache: "no-store" },
      );
      failed = !res.ok;
      data = res.ok ? await res.json() : null;
    } else failed = true;
  } catch {
    failed = true;
  }
  let records = rows(data, config.key);
  if (kind === "customers") {
    records = records.map((row) => {
      const user =
        row.user && typeof row.user === "object"
          ? (row.user as Record<string, unknown>)
          : null;
      return {
        ...row,
        phone:
          row.phone ??
          row.mobileNumber ??
          row.mobileNo ??
          user?.phone ??
          user?.mobileNumber ??
          null,
      };
    });
  }
  if (kind === "invoices") {
    records = records.map((row) => ({
      ...row,
      billingName:
        row.billingNameSnapshot ??
        row.billingName ??
        (row.customer && typeof row.customer === "object"
          ? (row.customer as Record<string, unknown>).billingName
          : null),
      orderCode:
        row.orderCodeSnapshot ??
        row.orderCode ??
        (row.order && typeof row.order === "object"
          ? (row.order as Record<string, unknown>).orderCode
          : null),
      issuedAt: row.invoiceDate ?? row.issuedAt ?? row.createdAt,
      totalAmount: row.grandTotal ?? row.totalAmount,
    }));
  }
  if (["customers", "products", "invoices", "payments"].includes(kind)) {
    const dateFor = (row: RecordRow) => {
      const raw = kind === "invoices"
        ? row.createdAt ?? row.issuedAt ?? row.invoiceDate
        : kind === "payments"
          ? row.createdAt ?? row.paidAt
          : row.createdAt;
      const time = typeof raw === "string" ? Date.parse(raw) : NaN;
      return Number.isFinite(time) ? time : 0;
    };
    records = [...records].sort((left, right) => dateFor(right) - dateFor(left));
  }
  if (["orders", "deliveries"].includes(kind) && token && !failed) {
    try {
      const res = await fetch(`${baseUrl()}/customers`, {
        headers: { Authorization: `Bearer ${token}` },
        cache: "no-store",
      });
      if (res.ok) {
        const customerDetails = new Map(
          rows(await res.json()).map((customer) => [
            String(customer.id),
            { customerCode: customer.customerCode, billingName: customer.billingName },
          ]),
        );
        records = records.map((row) => {
          const customerId =
            kind === "orders"
              ? row.customerId
              : row.order && typeof row.order === "object"
                ? (row.order as Record<string, unknown>).customerId
                : undefined;
          return {
            ...row,
            customerCode: customerDetails.get(String(customerId))?.customerCode ?? null,
            billingName: customerDetails.get(String(customerId))?.billingName ?? null,
          };
        });
      }
    } catch {
      /* Keep the records visible when customer-code lookup is unavailable. */
    }
  }
  const [customerRows, routeRows] = await Promise.all([
    ["invoices", "orders", "ledger", "payments"].includes(kind)
      ? readOptions("customers", token)
      : Promise.resolve([]),
    ["customers", "orders"].includes(kind)
      ? readOptions("routes", token)
      : Promise.resolve([]),
  ]);
  if (kind === "ledger" && customerRows.length) {
    const customersById = new Map(
      customerRows
        .filter((row) => typeof row.id === "string")
        .map((row) => [String(row.id), row]),
    );
    records = records.map((row) => {
      const related =
        row.customer &&
        typeof row.customer === "object" &&
        !Array.isArray(row.customer)
          ? (row.customer as Record<string, unknown>)
          : {};
      const full = customersById.get(String(related.id ?? row.customerId));
      if (!full) return row;
      const user =
        full.user && typeof full.user === "object"
          ? (full.user as Record<string, unknown>)
          : {};
      return {
        ...row,
        customer: {
          ...related,
          ...full,
          phone:
            full.phone ??
            full.mobileNumber ??
            full.mobileNo ??
            user.phone ??
            user.mobileNumber,
        },
      };
    });
  }
  if (["invoices", "payments"].includes(kind) && customerRows.length) {
    const customersById = new Map(
      customerRows
        .filter((row) => typeof row.id === "string")
        .map((row) => [String(row.id), row]),
    );
    records = records.map((row) => {
      const related =
        row.customer && typeof row.customer === "object" && !Array.isArray(row.customer)
          ? (row.customer as Record<string, unknown>)
          : {};
      const customerId = related.id ?? row.customerId;
      const customer = customersById.get(String(customerId));
      return {
        ...row,
        billingName:
          row.billingNameSnapshot ?? row.billingName ?? related.billingName ?? customer?.billingName ?? null,
      };
    });
  }
  const customers: FilterOption[] = customerRows
    .filter((row) => typeof row.id === "string")
    .map((row) => ({
      id: String(row.id),
      label:
        [row.customerCode, row.outletName ?? row.billingName]
          .filter((value) => typeof value === "string" && value)
          .join(" · ") || "Customer",
    }));
  const routes: FilterOption[] = routeRows
    .filter((row) => typeof row.id === "string")
    .map((row) => ({
      id: String(row.id),
      label:
        [row.routeNumber, row.name]
          .filter((value) => typeof value === "string" && value)
          .join(" · ") || "Route",
    }));
  const hasFilters = ["customers", "invoices", "orders", "products"].includes(
    kind,
  );
  return (
    <div className="space-y-6">
      <div className="flex flex-col justify-between gap-4 sm:flex-row sm:items-end">
        <div>
          <p className="text-xs font-medium uppercase tracking-wider text-indigo-600">
            Operations
          </p>
          <h2 className="mt-1 text-2xl font-semibold tracking-tight text-slate-900">
            {config.title}
          </h2>
          <p className="mt-1.5 text-sm text-slate-500">{config.description}</p>
        </div>
        <div className="flex flex-wrap items-center gap-2">
          {kind === "notifications" &&
            records.some((row) => row.isRead !== true) && (
              <MarkAllNotificationsRead />
            )}
          {config.action && (
            <Link
              href={config.action.href}
              className="inline-flex h-10 items-center justify-center gap-2 rounded-lg bg-indigo-600 px-4 text-sm font-medium text-white shadow-sm hover:bg-indigo-700"
            >
              <Plus className="size-4" />
              {config.action.label}
            </Link>
          )}
        </div>
      </div>
      {hasFilters && (
        <ResourceFilters
          kind={kind}
          values={filters}
          customers={customers}
          routes={routes}
        />
      )}
      {kind === "ledger" && !failed && (
        <BulkPaymentDueNotifications recipients={dueRecipients(records)} />
      )}
      <ResourceTable
        kind={kind}
        rows={records}
        columns={config.columns}
        error={failed}
        linkDetails
        hideSearch={hasFilters}
      />
    </div>
  );
}

function ResourceFilters({
  kind,
  values,
  customers,
  routes,
}: {
  kind: string;
  values: Record<string, string>;
  customers: FilterOption[];
  routes: FilterOption[];
}) {
  const inputClass =
    "h-10 w-full rounded-lg border border-slate-200 bg-white px-3 text-sm outline-none focus:border-indigo-400 focus:ring-4 focus:ring-indigo-100";
  const select = (
    name: string,
    label: string,
    options: FilterOption[] | string[],
  ) => (
    <label key={name} className="block text-xs font-medium text-slate-600">
      {label}
      <select
        name={name}
        defaultValue={values[name] ?? ""}
        className={`${inputClass} mt-1.5`}
      >
        <option value="">
          {kind === "customers" && name === "isActive"
            ? "All customers"
            : `Any ${label.toLowerCase()}`}
        </option>
        {options.map((option) =>
          typeof option === "string" ? (
            <option key={option} value={option}>
              {kind === "customers" && name === "isActive"
                ? option === "true"
                  ? "Active customers"
                  : "Archived customers"
                : option.replaceAll("_", " ")}
            </option>
          ) : (
            <option key={option.id} value={option.id}>
              {option.label}
            </option>
          ),
        )}
      </select>
    </label>
  );
  return (
    <form
      method="get"
      action={`/${kind}`}
      className="rounded-2xl border border-slate-200/80 bg-white p-4 shadow-sm"
    >
      <div className="grid gap-3 sm:grid-cols-2 xl:grid-cols-4">
        {values.search !== undefined ||
        ["customers", "invoices", "orders", "products"].includes(kind) ? (
          <label className="block text-xs font-medium text-slate-600">
            Search
            <input
              name="search"
              defaultValue={values.search ?? ""}
              placeholder="Name, code, phone…"
              className={`${inputClass} mt-1.5`}
            />
          </label>
        ) : null}
        {kind === "customers" && (
          <>
            {select("isActive", "Customer status", ["true", "false"])}
            {select("routeId", "Route", routes)}
            {select("paymentDue", "Payment due", ["true"])}
            {select("undelivered", "Undelivered", ["true"])}
          </>
        )}
        {kind === "invoices" && (
          <>
            {select("status", "Status", [
              "ISSUED",
              "PARTIALLY_PAID",
              "PAID",
              "VOID",
            ])}
            {select("paymentStatus", "Payment status", [
              "DUE",
              "PAID",
              "ISSUED",
              "PARTIALLY_PAID",
              "VOID",
            ])}
            {select("customerId", "Customer", customers)}
          </>
        )}
        {kind === "orders" && (
          <>
            {select("status", "Status", [
              "PLACED",
              "CONFIRMED",
              "PROCESSING",
              "DISPATCHED",
              "DELIVERED",
            ])}
            {select("customerId", "Customer", customers)}
            {select("routeId", "Route", routes)}
            {select("paymentStatus", "Payment status", [
              "DUE",
              "PAID",
              "ISSUED",
              "PARTIALLY_PAID",
              "VOID",
            ])}
          </>
        )}
        {kind === "products" && (
          <>
            <label className="block text-xs font-medium text-slate-600">
              Minimum stock
              <input
                name="stockMin"
                type="number"
                min="0"
                step="any"
                defaultValue={values.stockMin ?? ""}
                className={`${inputClass} mt-1.5`}
              />
            </label>
            <label className="block text-xs font-medium text-slate-600">
              Maximum stock
              <input
                name="stockMax"
                type="number"
                min="0"
                step="any"
                defaultValue={values.stockMax ?? ""}
                className={`${inputClass} mt-1.5`}
              />
            </label>
          </>
        )}
      </div>
      <div className="mt-4 flex justify-end gap-2 border-t border-slate-100 pt-3">
        <Link
          href={`/${kind}`}
          className="rounded-lg px-4 py-2 text-sm font-medium text-slate-600 hover:bg-slate-50"
        >
          Clear
        </Link>
        <button className="rounded-lg bg-indigo-600 px-4 py-2 text-sm font-semibold text-white hover:bg-indigo-700">
          Apply filters
        </button>
      </div>
    </form>
  );
}
export function GapPage({ kind }: { kind: string }) {
  const returns = kind === "returns";
  const title = returns ? "Returns & damage" : "Promotions";
  return (
    <div className="mx-auto max-w-2xl py-12">
      <Link
        href="/dashboard"
        className="inline-flex items-center gap-2 text-sm text-slate-500 hover:text-indigo-600"
      >
        <ArrowLeft className="size-4" />
        Dashboard
      </Link>
      <div className="mt-7 rounded-2xl border border-amber-200 bg-white p-7 shadow-sm">
        <span className="rounded-full bg-amber-50 px-3 py-1 text-xs font-semibold text-amber-700">
          Backend integration needed
        </span>
        <h2 className="mt-5 text-2xl font-semibold text-slate-900">{title}</h2>
        <p className="mt-3 text-sm leading-6 text-slate-600">
          The current backend has no{" "}
          {returns
            ? "returns or damage request"
            : "promotion or special pricing"}{" "}
          module, endpoint, or storage model. This section is intentionally
          unavailable until the backend defines the supported workflow and
          business rules.
        </p>
        <p className="mt-4 text-sm text-slate-500">
          No records are being fabricated or stored in the browser.
        </p>
        <Link
          href="/dashboard"
          className="mt-6 inline-flex items-center gap-2 rounded-lg bg-indigo-600 px-4 py-2.5 text-sm font-medium text-white hover:bg-indigo-700"
        >
          Back to overview <ArrowRight className="size-4" />
        </Link>
      </div>
    </div>
  );
}
