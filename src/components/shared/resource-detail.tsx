import Link from "next/link";
import { cookies } from "next/headers";
import { ArrowLeft } from "lucide-react";
import { ACCESS_COOKIE, baseUrl } from "@/lib/auth";
import { OrderDecision } from "@/components/shared/order-decision";
import { PrintButton } from "@/components/shared/print-button";
import { InvoicePdfDownload } from "@/components/shared/invoice-pdf-download";
import { InvoiceAction } from "@/components/shared/invoice-action";
import { ProductActions } from "@/components/shared/product-actions";
import { DeliveryStatusActions } from "@/components/shared/delivery-status-actions";
import { EditRouteForm } from "@/components/forms/edit-route-form";
import { CustomerDetailView } from "@/components/shared/customer-detail-view";
import { EditProductForm } from "@/components/forms/edit-product-form";
import Image from "next/image";
import type { AdminOrderItem } from "@/lib/api-types";
import { RouteDeliveryNotification } from "@/components/shared/route-delivery-notification";

const endpoints: Record<string, (id: string) => string> = {
  customers: (id) => `customers/${id}`,
  products: (id) => `products/${id}`,
  orders: (id) => `orders/${id}`,
  invoices: (id) => `invoices/${id}`,
  payments: (id) => `payments/${id}`,
  deliveries: (id) => `deliveries/${id}`,
  routes: (id) => `routes/${id}`,
  notifications: () => `notifications`,
};
type JsonRecord = Record<string, unknown>;
function isRecord(value: unknown): value is JsonRecord {
  return typeof value === "object" && value !== null && !Array.isArray(value);
}
function isAdminOrderItem(value: unknown): value is AdminOrderItem {
  return (
    isRecord(value) &&
    typeof value.id === "string" &&
    typeof value.orderId === "string" &&
    typeof value.productId === "string" &&
    typeof value.productUnitId === "string" &&
    (typeof value.productCode === "string" || value.productCode === null) &&
    typeof value.productName === "string" &&
    typeof value.skuSnapshot === "string" &&
    typeof value.unitNameSnapshot === "string" &&
    (typeof value.quantityLayerSnapshot === "string" ||
      value.quantityLayerSnapshot === null) &&
    typeof value.quantityLayer === "string" &&
    typeof value.conversionSnapshot === "string" &&
    typeof value.quantity === "string" &&
    typeof value.estimatedUnitPrice === "string" &&
    typeof value.estimatedLineTotal === "string" &&
    (typeof value.confirmedQuantity === "string" ||
      value.confirmedQuantity === null) &&
    (typeof value.confirmedUnitPrice === "string" ||
      value.confirmedUnitPrice === null) &&
    (typeof value.confirmedLineTotal === "string" ||
      value.confirmedLineTotal === null) &&
    typeof value.regularUnitPrice === "string" &&
    (typeof value.customerSpecialPrice === "string" ||
      value.customerSpecialPrice === null) &&
    typeof value.suggestedUnitPrice === "string" &&
    typeof value.hasCustomerSpecialPrice === "boolean" &&
    (typeof value.gstRateSnapshot === "string" ||
      value.gstRateSnapshot === null) &&
    typeof value.createdAt === "string" &&
    typeof value.updatedAt === "string"
  );
}
function asText(value: unknown): string {
  return typeof value === "string" ? value : "";
}
function firstValue(...values: unknown[]): unknown {
  return values.find(
    (value) => value !== null && value !== undefined && value !== "",
  );
}
function valueText(value: unknown): string {
  return value === null || value === undefined || value === ""
    ? "—"
    : typeof value === "boolean"
      ? value
        ? "Yes"
        : "No"
      : String(value);
}
function money(value: unknown): string {
  const amount = Number(value);
  return Number.isFinite(amount)
    ? new Intl.NumberFormat("en-IN", {
        style: "currency",
        currency: "INR",
        minimumFractionDigits: 2,
      }).format(amount)
    : "—";
}
function address(value: unknown): string {
  if (typeof value === "string") return value.trim() || "—";
  if (isRecord(value))
    return (
      Object.values(value)
        .filter((v) => typeof v === "string" && v.trim())
        .join(", ") || "—"
    );
  return "—";
}
function Field({ label, value }: { label: string; value: unknown }) {
  return (
    <div className="rounded-xl border border-slate-200/80 bg-white px-4 py-3.5">
      <p className="text-[11px] font-medium uppercase tracking-wide text-slate-400">
        {label}
      </p>
      <p className="mt-1.5 break-words whitespace-pre-line text-sm font-medium text-slate-800">
        {valueText(value)}
      </p>
    </div>
  );
}
async function load(
  kind: string,
  id: string,
): Promise<{ data: JsonRecord | null; failed: boolean }> {
  const endpoint = endpoints[kind];
  if (!endpoint) return { data: null, failed: false };
  try {
    const token = (await cookies()).get(ACCESS_COOKIE)?.value;
    if (!token) return { data: null, failed: true };
    const response = await fetch(`${baseUrl()}/${endpoint(id)}`, {
      headers: { Authorization: `Bearer ${token}` },
      cache: "no-store",
    });
    if (!response.ok) return { data: null, failed: true };
    const payload: unknown = await response.json();
    if (kind === "notifications" && Array.isArray(payload))
      return {
        data:
          (payload.find(
            (item) => isRecord(item) && item.id === id,
          ) as JsonRecord) ?? null,
        failed: false,
      };
    if (!isRecord(payload)) return { data: null, failed: false };
    if (kind === "customers" && typeof payload.defaultRouteId === "string") {
      const routesResponse = await fetch(`${baseUrl()}/routes`, {
        headers: { Authorization: `Bearer ${token}` },
        cache: "no-store",
      });
      if (routesResponse.ok) {
        const routes: unknown = await routesResponse.json();
        if (Array.isArray(routes)) {
          const route = routes.find(
            (item) => isRecord(item) && item.id === payload.defaultRouteId,
          );
          if (isRecord(route))
            payload.defaultRoute = {
              id: route.id,
              routeNumber: route.routeNumber,
              name: route.name,
            };
        }
      }
    }
    if (kind === "orders" && typeof payload.customerId === "string") {
      const customerResponse = await fetch(
        `${baseUrl()}/customers/${encodeURIComponent(payload.customerId)}`,
        { headers: { Authorization: `Bearer ${token}` }, cache: "no-store" },
      );
      if (customerResponse.ok) {
        const customer: unknown = await customerResponse.json();
        if (isRecord(customer)) payload.customerCode = customer.customerCode;
      }
    }
    const relatedOrder = payload.order;
    if (
      kind === "deliveries" &&
      isRecord(relatedOrder) &&
      typeof relatedOrder.customerId === "string"
    ) {
      const customersResponse = await fetch(`${baseUrl()}/customers`, {
        headers: { Authorization: `Bearer ${token}` },
        cache: "no-store",
      });
      if (customersResponse.ok) {
        const customers: unknown = await customersResponse.json();
        if (Array.isArray(customers)) {
          const customer = customers.find(
            (item) => isRecord(item) && item.id === relatedOrder.customerId,
          );
          if (isRecord(customer)) payload.customerCode = customer.customerCode;
        }
      }
    }
    return { data: payload, failed: false };
  } catch {
    return { data: null, failed: true };
  }
}

export async function ResourceDetail({
  kind,
  id,
}: {
  kind: string;
  id: string;
}) {
  const { data, failed } = await load(kind, id);
  const title = String(
    data?.outletName ??
      data?.name ??
      data?.orderCode ??
      data?.productCode ??
      data?.customerCode ??
      data?.invoiceNumber ??
      data?.title ??
      `${kind.slice(0, -1)} details`,
  );
  const invoice = kind === "invoices";
  const items = Array.isArray(data?.items) ? data.items.filter(isRecord) : [];
  const orderItems = Array.isArray(data?.items)
    ? data.items.filter(isAdminOrderItem)
    : [];
  if (kind === "customers") {
    const route = isRecord(data?.defaultRoute) ? data.defaultRoute : {};
    const user = isRecord(data?.user) ? data.user : {};
    const phone = asText(
      data?.phone ??
        data?.mobileNumber ??
        data?.mobileNo ??
        user.phone ??
        user.mobileNumber,
    );
    const email = asText(data?.email ?? user.email);
    return failed || !data ? (
      <main className="space-y-5">
        <div className="rounded-2xl border border-slate-200 bg-white p-10 text-center">
          <p className="font-medium text-slate-800">
            {failed ? "Could not load this record" : "Record not found"}
          </p>
          <p className="mt-1 text-sm text-slate-500">
            {failed
              ? "The backend request failed. Please return and retry."
              : "This record may have been removed."}
          </p>
        </div>
      </main>
    ) : (
      <main className="space-y-5">
        <CustomerDetailView
          id={id}
          customerCode={asText(data.customerCode)}
          billingName={asText(data.billingName)}
          outletName={asText(data.outletName)}
          defaultRouteId={asText(data.defaultRouteId)}
          routeNumber={asText(route.routeNumber)}
          routeName={asText(route.name)}
          isActive={data.isActive === true}
          shopAddress={asText(data.shopAddress)}
          billingAddress={asText(data.billingAddress)}
          state={asText(data.state)}
          stateCode={asText(data.stateCode)}
          createdAt={asText(data.createdAt)}
          updatedAt={asText(data.updatedAt)}
          phone={phone}
          email={email}
          edit={{
            outletName: asText(data.outletName),
            billingName: asText(data.billingName),
            shopAddress: asText(data.shopAddress),
            billingAddress: asText(data.billingAddress),
            state: asText(data.state),
            stateCode: asText(data.stateCode),
            defaultRouteId: asText(data.defaultRouteId),
            deliveryWindowStart: asText(data.deliveryWindowStart),
            deliveryWindowEnd: asText(data.deliveryWindowEnd),
            notes: asText(data.notes),
          }}
        />
      </main>
    );
  }
  return (
    <main className={`space-y-5 ${invoice ? "invoice-print-root" : ""}`}>
      <div className="print:hidden">
        <Link
          href={`/${kind}`}
          className="inline-flex items-center gap-2 text-sm text-slate-500 hover:text-indigo-600"
        >
          <ArrowLeft className="size-4" />
          Back to {kind}
        </Link>
      </div>
      {failed || !data ? (
        <div className="rounded-2xl border border-slate-200 bg-white p-10 text-center">
          <p className="font-medium text-slate-800">
            {failed ? "Could not load this record" : "Record not found"}
          </p>
          <p className="mt-1 text-sm text-slate-500">
            {failed
              ? "The backend request failed. Please return and retry."
              : "This record may have been removed."}
          </p>
        </div>
      ) : invoice ? (
        <>
          <header className="flex flex-wrap items-start justify-between gap-4">
            <div>
              <p className="text-xs font-medium uppercase tracking-wider text-indigo-600">
                Invoice
              </p>
              <h1 className="mt-1 text-2xl font-semibold tracking-tight text-slate-900">
                {valueText(data.invoiceNumber)}
              </h1>
              <p className="mt-1 text-sm text-slate-500">
                {valueText(data.status)} ·{" "}
                {valueText(
                  firstValue(data.invoiceDate, data.issuedAt, data.createdAt),
                )}
              </p>
            </div>
            <div className="print:hidden flex flex-wrap items-start gap-2">
              <PrintButton />
              <InvoicePdfDownload invoiceId={id} />
            </div>
          </header>
          <section className="grid gap-4 lg:grid-cols-3">
            <article className="rounded-2xl border border-slate-200 bg-white p-5">
              <h2 className="font-semibold text-slate-900">Supplier</h2>
              <div className="mt-3 space-y-1 text-sm text-slate-600">
                <p className="font-medium text-slate-900">
                  {valueText(
                    firstValue(data.supplierNameSnapshot, data.ownerName),
                  )}
                </p>
                <p>
                  {valueText(
                    firstValue(data.supplierAddressSnapshot, data.ownerAddress),
                  )}
                </p>
                <p>
                  {valueText(
                    firstValue(data.supplierStateSnapshot, data.supplierState),
                  )}{" "}
                  {valueText(
                    firstValue(
                      data.supplierStateCodeSnapshot,
                      data.supplierStateCode,
                    ),
                  )}
                </p>
                <p>
                  GSTIN: {valueText(firstValue(data.supplierGstin, data.gstin))}
                </p>
              </div>
            </article>
            <article className="rounded-2xl border border-slate-200 bg-white p-5">
              <h2 className="font-semibold text-slate-900">Bill to</h2>
              <div className="mt-3 space-y-1 text-sm text-slate-600">
                <p className="font-medium text-slate-900">
                  {valueText(
                    firstValue(
                      data.billingNameSnapshot,
                      data.billingName,
                      isRecord(data.customer)
                        ? data.customer.billingName
                        : null,
                    ),
                  )}
                </p>
                <p>
                  Customer code:{" "}
                  {valueText(
                    firstValue(
                      data.customerCodeSnapshot,
                      data.customerCode,
                      isRecord(data.customer)
                        ? data.customer.customerCode
                        : null,
                    ),
                  )}
                </p>
                <p>
                  {address(
                    firstValue(
                      data.billingAddressSnapshot,
                      data.billingAddress,
                      isRecord(data.customer)
                        ? data.customer.billingAddress
                        : null,
                    ),
                  )}
                </p>
                <p>
                  {valueText(
                    firstValue(
                      data.customerPhoneSnapshot,
                      data.customerPhone,
                      isRecord(data.customer) ? data.customer.phone : null,
                    ),
                  )}
                </p>
                <p>
                  {valueText(
                    firstValue(
                      data.customerEmailSnapshot,
                      data.customerEmail,
                      isRecord(data.customer) ? data.customer.email : null,
                    ),
                  )}
                </p>
                <p>GSTIN: {valueText(data.customerGstin)}</p>
              </div>
            </article>
            <article className="rounded-2xl border border-slate-200 bg-white p-5">
              <h2 className="font-semibold text-slate-900">Shop & delivery</h2>
              <div className="mt-3 space-y-1 text-sm text-slate-600">
                <p className="font-medium text-slate-900">
                  {valueText(firstValue(data.shopNameSnapshot, data.shopName))}
                </p>
                <p>
                  Shop address:{" "}
                  {address(
                    firstValue(
                      data.shopAddressSnapshot,
                      data.shopAddress,
                      data.deliveryAddressSnapshot,
                      data.deliveryAddress,
                    ),
                  )}
                </p>
                <p>
                  Delivery address:{" "}
                  {address(
                    firstValue(
                      data.deliveryAddressSnapshot,
                      data.deliveryAddress,
                      data.shopAddress,
                    ),
                  )}
                </p>
                <p>
                  Order code:{" "}
                  {valueText(
                    firstValue(
                      data.orderCodeSnapshot,
                      data.orderCode,
                      isRecord(data.order) ? data.order.orderCode : null,
                    ),
                  )}
                </p>
                <p>
                  Place of supply:{" "}
                  {valueText(
                    firstValue(data.placeOfSupplyState, data.placeOfSupply),
                  )}{" "}
                  {valueText(data.placeOfSupplyStateCode)}
                </p>
                <p>Due date: {valueText(data.dueDate)}</p>
              </div>
            </article>
          </section>
          <section className="overflow-hidden rounded-2xl border border-slate-200 bg-white p-5">
            <h2 className="font-semibold text-slate-900">Invoice items</h2>
            {items.length ? (
              <div className="mt-4 overflow-x-auto">
                <table className="w-full min-w-[820px] text-left text-sm">
                  <thead className="border-b border-slate-200 text-xs text-slate-500">
                    <tr>
                      {[
                        "Product",
                        "Product code",
                        "Quantity",
                        "Unit",
                        "Unit price",
                        "GST %",
                        "Taxable",
                        "Tax",
                        "Line total",
                      ].map((label) => (
                        <th key={label} className="px-3 py-3">
                          {label}
                        </th>
                      ))}
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-slate-100">
                    {items.map((item, index) => (
                      <tr key={String(item.id ?? index)}>
                        <td className="px-3 py-3 font-medium">
                          {valueText(item.productName)}
                        </td>
                        <td className="px-3 py-3">
                          {valueText(
                            firstValue(
                              item.productCodeSnapshot,
                              item.productCode,
                            ),
                          )}
                        </td>
                        <td className="px-3 py-3">
                          {valueText(item.quantity)}
                        </td>
                        <td className="px-3 py-3">
                          {valueText(item.unitNameSnapshot)}
                        </td>
                        <td className="px-3 py-3">{money(item.unitPrice)}</td>
                        <td className="px-3 py-3">{valueText(item.gstRate)}</td>
                        <td className="px-3 py-3">
                          {money(item.taxableAmount)}
                        </td>
                        <td className="px-3 py-3">{money(item.taxAmount)}</td>
                        <td className="px-3 py-3 font-medium">
                          {money(item.lineTotal)}
                        </td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            ) : (
              <p className="mt-4 text-sm text-slate-500">
                No invoice items were returned.
              </p>
            )}
            <dl className="ml-auto mt-5 grid max-w-sm grid-cols-2 gap-x-6 gap-y-2 text-sm">
              <dt>Subtotal</dt>
              <dd className="text-right">{money(data.subtotal)}</dd>
              <dt>Discount</dt>
              <dd className="text-right">
                {money(firstValue(data.discountAmount, data.discount))}
              </dd>
              <dt>Delivery charges</dt>
              <dd className="text-right">{money(data.deliveryCharges)}</dd>
              <dt>CGST</dt>
              <dd className="text-right">{money(data.cgstAmount)}</dd>
              <dt>SGST</dt>
              <dd className="text-right">{money(data.sgstAmount)}</dd>
              <dt>IGST</dt>
              <dd className="text-right">{money(data.igstAmount)}</dd>
              <dt>Total tax</dt>
              <dd className="text-right">
                {money(firstValue(data.totalTax, data.taxAmount))}
              </dd>
              <dt>Amount paid</dt>
              <dd className="text-right">{money(data.amountPaid)}</dd>
              <dt>Balance due</dt>
              <dd className="text-right">{money(data.balanceDue)}</dd>
              <dt className="border-t border-slate-200 pt-2 font-semibold">
                Grand total
              </dt>
              <dd className="border-t border-slate-200 pt-2 text-right font-semibold">
                {money(firstValue(data.grandTotal, data.totalAmount))}
              </dd>
              <dt>Payment method</dt>
              <dd className="text-right">{valueText(data.paymentMethod)}</dd>
            </dl>
          </section>
        </>
      ) : (
        <>
          <div className="flex items-start justify-between">
            <div>
              <p className="text-xs font-medium uppercase tracking-wider text-indigo-600">
                {kind}
              </p>
              <h2 className="mt-1 text-2xl font-semibold tracking-tight text-slate-900">
                {title}
              </h2>
            </div>
          </div>
          {kind === "products" && (
            <section className="grid gap-4 rounded-2xl border border-slate-200 bg-white p-5 sm:grid-cols-[180px_1fr]">
              <div className="relative grid min-h-40 place-items-center overflow-hidden rounded-xl bg-slate-100 text-sm text-slate-400">
                {typeof data.imageUrl === "string" && data.imageUrl ? (
                  <Image
                    src={data.imageUrl}
                    alt={asText(data.name) || "Product"}
                    fill
                    unoptimized
                    sizes="180px"
                    className="object-cover"
                  />
                ) : (
                  "No product image"
                )}
              </div>
              <div>
                <p className="text-sm text-slate-500">
                  Product code: {valueText(data.productCode)}
                </p>
                <p className="mt-1 text-sm text-slate-500">
                  SKU: {valueText(data.sku)}
                </p>
                <p className="mt-3 text-sm text-slate-600 whitespace-pre-line">
                  {valueText(data.description)}
                </p>
                {isRecord(data.stockBreakdown) && (
                  <p className="mt-3 text-sm text-slate-600">
                    Stock breakdown: {valueText(data.stockBreakdown.layerA)}{" "}
                    {isRecord(data.quantityConfiguration) &&
                    isRecord(data.quantityConfiguration.layerA)
                      ? valueText(data.quantityConfiguration.layerA.name)
                      : "largest unit"}
                    , {valueText(data.stockBreakdown.layerB)}{" "}
                    {isRecord(data.quantityConfiguration) &&
                    isRecord(data.quantityConfiguration.layerB)
                      ? valueText(data.quantityConfiguration.layerB.name)
                      : "intermediate unit"}
                    , {valueText(data.stockBreakdown.layerC)}{" "}
                    {isRecord(data.quantityConfiguration) &&
                    isRecord(data.quantityConfiguration.layerC)
                      ? valueText(data.quantityConfiguration.layerC.name)
                      : "smallest unit"}
                  </p>
                )}
              </div>
            </section>
          )}
          <div className="grid gap-3 sm:grid-cols-2 xl:grid-cols-3">
            {Object.entries(data)
              .filter(
                ([key, value]) =>
                  !/(^id$|Id$|password|token|orderNumber|quantityLayer)/i.test(
                    key,
                  ) &&
                  !(
                    kind === "customers" && ["state", "stateCode"].includes(key)
                  ) &&
                  !(kind === "routes" && key === "description") &&
                  !(
                    kind === "products" &&
                    [
                      "imageUrl",
                      "stockBreakdown",
                      "quantityConfiguration",
                    ].includes(key)
                  ) &&
                  typeof value !== "object",
              )
              .map(([key, value]) => (
                <Field
                  key={key}
                  label={
                    key === "customerCode"
                      ? "Customer code"
                      : key.replace(/([A-Z])/g, " $1")
                  }
                  value={value}
                />
              ))}
          </div>
          {kind === "customers" && (
            <div className="grid gap-3 sm:grid-cols-2 xl:grid-cols-3">
              <Field label="State" value={data.state} />
              <Field label="State code" value={data.stateCode} />
            </div>
          )}
          {kind === "routes" && (
            <Field label="Route description" value={data.description} />
          )}
          {kind === "routes" && (
            <EditRouteForm
              routeId={id}
              routeNumber={asText(data.routeNumber)}
              name={asText(data.name)}
              deliveryWindowStart={asText(data.deliveryWindowStart)}
              deliveryWindowEnd={asText(data.deliveryWindowEnd)}
              description={asText(data.description)}
            />
          )}
          {kind === "routes" && (
            <RouteDeliveryNotification
              routeId={id}
              routeNumber={asText(data.routeNumber)}
              routeName={asText(data.name)}
            />
          )}
          {kind === "deliveries" && isRecord(data.order) && (
            <Field label="Order code" value={data.order.orderCode} />
          )}
          {kind === "products" && Array.isArray(data.units) && (
            <section className="overflow-hidden rounded-2xl border border-slate-200 bg-white p-5">
              <h3 className="font-semibold text-slate-900">
                Product units and retailer availability
              </h3>
              {data.units.length ? (
                <div className="mt-4 overflow-x-auto">
                  <table className="w-full min-w-[600px] text-left text-sm">
                    <thead className="border-b border-slate-200 text-xs text-slate-500">
                      <tr>
                        {[
                          "Unit",
                          "Conversion",
                          "Price (₹)",
                          "Orderable",
                          "Active",
                        ].map((label) => (
                          <th key={label} className="px-3 py-3">
                            {label}
                          </th>
                        ))}
                      </tr>
                    </thead>
                    <tbody className="divide-y divide-slate-100">
                      {data.units.filter(isRecord).map((unit, index) => (
                        <tr key={String(unit.id ?? index)}>
                          <td className="px-3 py-3 font-medium">
                            {valueText(unit.unitName)}
                          </td>
                          <td className="px-3 py-3">
                            {valueText(unit.conversionFactor)}
                          </td>
                          <td className="px-3 py-3">
                            {money(unit.sellingPrice)}
                          </td>
                          <td className="px-3 py-3">
                            {valueText(unit.isOrderable)}
                          </td>
                          <td className="px-3 py-3">
                            {valueText(unit.isActive)}
                          </td>
                        </tr>
                      ))}
                    </tbody>
                  </table>
                </div>
              ) : (
                <p className="mt-4 text-sm text-slate-500">
                  No product units are configured.
                </p>
              )}
            </section>
          )}
          {kind === "products" &&
            isRecord(data.quantityConfiguration) &&
            isRecord(data.quantityConfiguration.layerA) &&
            isRecord(data.quantityConfiguration.layerB) &&
            isRecord(data.quantityConfiguration.layerC) && (
              <section className="rounded-2xl border border-slate-200 bg-white p-5">
                <h3 className="font-semibold text-slate-900">
                  Quantity Configuration
                </h3>
                <div className="mt-3 grid gap-3 sm:grid-cols-3">
                  <Field
                    label="Largest unit"
                    value={data.quantityConfiguration.layerA.name}
                  />
                  <Field
                    label="Intermediate unit"
                    value={data.quantityConfiguration.layerB.name}
                  />
                  <Field
                    label="Smallest unit"
                    value={data.quantityConfiguration.layerC.name}
                  />
                </div>
                <div className="mt-3 text-sm text-slate-600">
                  1 {valueText(data.quantityConfiguration.layerB.name)} ={" "}
                  {valueText(data.quantityConfiguration.layerCPerLayerB)}{" "}
                  {valueText(data.quantityConfiguration.layerC.name)}
                  <br />1 {valueText(
                    data.quantityConfiguration.layerA.name,
                  )} = {valueText(data.quantityConfiguration.layerBPerLayerA)}{" "}
                  {valueText(data.quantityConfiguration.layerB.name)} ={" "}
                  {Number(data.quantityConfiguration.layerCPerLayerB) *
                    Number(data.quantityConfiguration.layerBPerLayerA)}{" "}
                  {valueText(data.quantityConfiguration.layerC.name)}
                </div>
              </section>
            )}
          {kind === "products" && data.quantityConfiguration === null && (
            <p className="rounded-xl border border-slate-200 bg-white p-4 text-sm text-slate-500">
              This legacy product has no quantity configuration. Unit names and
              conversions have not been guessed.
            </p>
          )}
          {orderItems.length > 0 && (
            <div className="rounded-2xl border border-slate-200 bg-white p-5">
              <h3 className="font-semibold text-slate-900">Order items</h3>
              <div className="mt-4 space-y-3">
                {orderItems.map((item) => (
                  <article
                    key={item.id}
                    className="rounded-xl border border-slate-100 p-4"
                  >
                    <div className="flex flex-wrap items-start justify-between gap-2">
                      <div>
                        <p className="text-sm font-semibold text-slate-900">
                          {item.productName}
                        </p>
                        <p className="mt-1 text-xs text-slate-500">
                          Product code: {valueText(item.productCode)} · SKU:{" "}
                          {item.skuSnapshot}
                        </p>
                      </div>
                      <p className="text-sm font-medium">
                        {item.quantity} {item.unitNameSnapshot}
                      </p>
                    </div>
                    <div className="mt-3 grid gap-2 text-xs text-slate-600 sm:grid-cols-2 lg:grid-cols-4">
                      <p>Regular unit price: {money(item.regularUnitPrice)}</p>
                      <p>
                        Customer special price:{" "}
                        {money(item.customerSpecialPrice)}
                      </p>
                      <p>
                        Suggested unit price: {money(item.suggestedUnitPrice)}
                      </p>
                      <p>
                        Accepted unit price: {money(item.confirmedUnitPrice)}
                      </p>
                      <p>
                        Estimated line total: {money(item.estimatedLineTotal)}
                      </p>
                      <p>
                        Confirmed line total: {money(item.confirmedLineTotal)}
                      </p>
                      <p>GST: {valueText(item.gstRateSnapshot)}%</p>
                    </div>
                    {item.hasCustomerSpecialPrice && (
                      <p className="mt-2 text-xs font-medium text-emerald-700">
                        Saved customer price was used as the suggestion.
                      </p>
                    )}
                  </article>
                ))}
              </div>
            </div>
          )}
          {kind === "orders" && data.status === "PLACED" && (
            <OrderDecision id={id} items={orderItems} />
          )}
          {kind === "orders" && data.status === "CONFIRMED" && (
            <InvoiceAction orderId={id} />
          )}
          {kind === "products" && (
            <>
              <EditProductForm
                product={{
                  id,
                  sku: asText(data.sku),
                  name: asText(data.name),
                  company:
                    typeof data.company === "string" ? data.company : null,
                  description:
                    typeof data.description === "string"
                      ? data.description
                      : null,
                  category:
                    typeof data.category === "string" ? data.category : null,
                  subcategory:
                    typeof data.subcategory === "string"
                      ? data.subcategory
                      : null,
                  sellingPrice: asText(data.sellingPrice),
                  gstRate: asText(data.gstRate),
                  lowStockThreshold: asText(data.lowStockThreshold),
                  imageUrl:
                    typeof data.imageUrl === "string" ? data.imageUrl : null,
                  quantityConfiguration:
                    isRecord(data.quantityConfiguration) &&
                    isRecord(data.quantityConfiguration.layerA) &&
                    isRecord(data.quantityConfiguration.layerB) &&
                    isRecord(data.quantityConfiguration.layerC) &&
                    typeof data.quantityConfiguration.layerA.name ===
                      "string" &&
                    typeof data.quantityConfiguration.layerA.baseQuantity ===
                      "number" &&
                    typeof data.quantityConfiguration.layerB.name ===
                      "string" &&
                    typeof data.quantityConfiguration.layerB.baseQuantity ===
                      "number" &&
                    typeof data.quantityConfiguration.layerC.name ===
                      "string" &&
                    data.quantityConfiguration.layerC.baseQuantity === 1 &&
                    typeof data.quantityConfiguration.layerCPerLayerB ===
                      "number" &&
                    typeof data.quantityConfiguration.layerBPerLayerA ===
                      "number"
                      ? {
                          layerA: {
                            name: data.quantityConfiguration.layerA.name,
                            baseQuantity:
                              data.quantityConfiguration.layerA.baseQuantity,
                          },
                          layerB: {
                            name: data.quantityConfiguration.layerB.name,
                            baseQuantity:
                              data.quantityConfiguration.layerB.baseQuantity,
                          },
                          layerC: {
                            name: data.quantityConfiguration.layerC.name,
                            baseQuantity: 1,
                          },
                          layerCPerLayerB:
                            data.quantityConfiguration.layerCPerLayerB,
                          layerBPerLayerA:
                            data.quantityConfiguration.layerBPerLayerA,
                        }
                      : null,
                }}
              />
              <ProductActions id={id} active={data.isActive === true} />
            </>
          )}
          {kind === "deliveries" && <DeliveryStatusActions id={id} />}
        </>
      )}
    </main>
  );
}
