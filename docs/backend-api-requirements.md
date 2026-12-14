# Backend API requirements for notification and invoice payment flows

The admin frontend in this repository is a Next.js client. It only forwards authenticated requests through `/api/backend/*`; it cannot implement backend routes or deliver Android push notifications itself. The screenshots show `Cannot POST /api/v1/notifications/customers/:customerId`, so the deployed backend is not currently serving the documented notification POST route.

## Customer notification endpoint

Register the owner-authorized endpoint under the configured API prefix:

```http
POST /api/v1/notifications/customers/:customerId
Authorization: Bearer <owner-access-token>
Content-Type: application/json
```

`:customerId` is the customer UUID. Accept:

```json
{
  "type": "CREDIT_DUE | INVOICE_GENERATED | DELIVERY_UPDATE | PROMOTION | ACCOUNT_UPDATE",
  "title": "Payment due",
  "body": "Payment of ₹1,250.00 is due. Please arrange payment.",
  "data": {
    "event": "PAYMENT_DUE_REMINDER",
    "balanceDue": "1250.00"
  }
}
```

Validate the customer and owner role, persist an inbox notification for the customer’s Android account, and return a JSON success response. The frontend already sends `CREDIT_DUE` for ledger reminders and `DELIVERY_UPDATE` for route broadcasts. Include actionable context in `data` (customer-facing details stay in title/body). Use stable errors and non-2xx status codes, for example `404 CUSTOMER_NOT_FOUND`, `403 OWNER_REQUIRED`, and `400 INVALID_NOTIFICATION`.

The documented notification endpoint creates an Android **inbox** record only. If “Android notification” means an OS push notification, the backend must additionally dispatch through its configured push provider after persisting the inbox record. Return separate results such as `inboxCreated` and `pushSent`; do not claim push delivery when only the inbox record was saved.

## Payment allocation to an invoice

The admin payment form keeps customer selection and now offers an optional open-invoice selector. It submits the selected invoice UUID as `invoiceId` together with the existing customer/payment fields:

```http
POST /api/v1/payments
Authorization: Bearer <owner-access-token>
Content-Type: application/json
```

```json
{
  "customerId": "<customer-uuid>",
  "invoiceId": "<invoice-uuid>",
  "amount": 700,
  "method": "UPI",
  "paidAt": "2026-12-14T10:00:00.000Z",
  "externalReference": "optional",
  "notes": "optional"
}
```

`invoiceId` is optional for general customer-account payments. When supplied, atomically validate that the invoice belongs to `customerId`, is not void, and has a positive outstanding balance; reject an amount greater than its remaining balance. Apply the payment to the invoice and ledger in one transaction, update `amountPaid`/`balanceDue`, and set its payment status to `PAID` when the balance reaches zero or `PARTIALLY_PAID` while a balance remains. Return the payment and updated invoice/payment status. The frontend never computes or writes invoice status itself.

The invoice selector uses the existing documented filter:

```http
GET /api/v1/invoices?paymentStatus=DUE&customerId=<customer-uuid>
```

The response must include invoice `id`, `invoiceNumber`, customer relationship, and accurate `balanceDue` (or equivalent total and paid fields). Keep invoice/customer UUIDs for these relationships; display invoice number and billing name to admins.
