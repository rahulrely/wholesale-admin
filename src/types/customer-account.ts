export interface CustomerAccountCredentialsData {
  /** Identifier accepted by the customer authentication endpoint (phone/email). */
  loginId: string;
  temporaryPassword: string;
  outletName: string;
  shopAddress: string;
  billingName: string;
  billingAddress: string;
  mobileNumber: string;
  email: string | null;
  ownerName?: string;
}
