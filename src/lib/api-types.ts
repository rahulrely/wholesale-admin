/** Types for the owner-facing API contract documented in the integration guide. */
export type DecimalString = string;

export interface AdminOrderListItem {
  id: string;
  orderCode: string;
  orderNumber: string;
  customerId: string;
  billingName: string | null;
  routeId: string | null;
  status: string;
  estimatedSubtotal: DecimalString;
  estimatedTax: DecimalString;
  estimatedTotal: DecimalString;
  confirmedSubtotal: DecimalString | null;
  confirmedTax: DecimalString | null;
  confirmedTotal: DecimalString | null;
  customerNote: string | null;
  merchantNote: string | null;
  estimatePdfUrl: string | null;
  requestedDeliveryAt: string | null;
  confirmedAt: string | null;
  createdAt: string;
  updatedAt: string;
}

export interface AdminOrderItem {
  id: string;
  orderId: string;
  productId: string;
  productUnitId: string;
  productCode: string | null;
  productName: string;
  skuSnapshot: string;
  unitNameSnapshot: string;
  quantityLayerSnapshot: string | null;
  quantityLayer: string;
  conversionSnapshot: DecimalString;
  quantity: DecimalString;
  estimatedUnitPrice: DecimalString;
  estimatedLineTotal: DecimalString;
  confirmedQuantity: DecimalString | null;
  confirmedUnitPrice: DecimalString | null;
  confirmedLineTotal: DecimalString | null;
  regularUnitPrice: DecimalString;
  customerSpecialPrice: DecimalString | null;
  suggestedUnitPrice: DecimalString;
  hasCustomerSpecialPrice: boolean;
  gstRateSnapshot: DecimalString | null;
  createdAt: string;
  updatedAt: string;
}

export interface AcceptedOrderItemPrice {
  orderItemId: string;
  acceptedUnitPrice: DecimalString;
  saveAsCustomerSpecialPrice: boolean;
}

export interface ConfirmOrderRequest {
  decision: "CONFIRM";
  note?: string;
  items?: AcceptedOrderItemPrice[];
}

export interface ProductUnit {
  id: string;
  productId: string;
  unitName: string;
  conversionFactor: DecimalString;
  isBaseUnit: boolean;
  isOrderable: boolean;
  isActive: boolean;
  sellingPrice: DecimalString;
  createdAt: string;
  updatedAt: string;
}

export interface ProductQuantityConfiguration {
  layerCount: 1 | 2 | 3;
  layerA: { name: string; baseQuantity: number } | null;
  layerB: { name: string; baseQuantity: number } | null;
  layerC: { name: string; baseQuantity: 1 };
  layerCPerLayerB: number | null;
  layerBPerLayerA: number | null;
}

export interface ProductWithQuantityAndImage {
  id: string;
  productCode: string;
  sku: string;
  name: string;
  company: string | null;
  description: string | null;
  category: string | null;
  subcategory: string | null;
  imageUrl: string | null;
  sellingPrice: DecimalString;
  gstRate: DecimalString;
  stockQuantity: DecimalString;
  stockQuantityBase: DecimalString;
  lowStockThreshold: DecimalString;
  quantityLayerCount: 1 | 2 | 3 | null;
  quantityConfiguration: ProductQuantityConfiguration | null;
  stockBreakdown: { layerA: number | null; layerB: number | null; layerC: number } | null;
  units: ProductUnit[];
}

export interface ProductTaxFields {
  gstRate: DecimalString;
  sellingPrice: DecimalString;
}

export interface ProductCatalogItem extends ProductWithQuantityAndImage {
  retailerPrice: DecimalString | null;
}

export interface CustomerRecord {
  id: string;
  customerCode: string;
  userId: string;
  outletName: string;
  billingName: string;
  shopAddress: string;
  billingAddress: string;
  defaultRouteId: string | null;
  deliveryWindowStart: string | null;
  deliveryWindowEnd: string | null;
  isActive: boolean;
  createdAt: string;
  updatedAt: string;
}

export interface CustomerSpecialPrice {
  id: string;
  customerId: string;
  productId: string;
  productUnitId: string;
  unitPrice: DecimalString;
  isActive: boolean;
  createdAt: string;
  updatedAt: string;
  productCode: string | null;
  productName: string | null;
  unitName: string | null;
}

export interface UpdateCustomerSpecialPriceRequest {
  unitPrice?: number;
  isActive?: boolean;
}

export interface CustomerPasswordResetChallenge {
  success: true;
  resetRequestId: string;
  otp: string;
  expiresAt: string;
  deliveryMethod: string;
  deliveryTarget: string;
  message: string;
}
