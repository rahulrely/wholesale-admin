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
  hsnCodeSnapshot: string | null;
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
  layerA: { name: string; baseQuantity: number };
  layerB: { name: string; baseQuantity: number };
  layerC: { name: string; baseQuantity: 1 };
  layerCPerLayerB: number;
  layerBPerLayerA: number;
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
  hsnCode: string;
  stockQuantity: DecimalString;
  stockQuantityBase: DecimalString;
  lowStockThreshold: DecimalString;
  hsnDescription: string | null;
  hsnCategory: string | null;
  quantityConfiguration: ProductQuantityConfiguration | null;
  stockBreakdown: { layerA: number; layerB: number; layerC: number } | null;
  units: ProductUnit[];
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
