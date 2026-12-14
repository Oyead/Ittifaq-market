import { apiFetch } from "./api";

export type MockPaymentMethod = "card" | "instapay" | "wallet" | "fawry" | "cashondelivery";

export type MockCheckoutInput = {
  listing: number;
  fulfillment_method?: "pickup" | "delivery" | "shipping";
  location?: string;
  payment_method: MockPaymentMethod;
  name?: string;
  phone?: string;
  address?: string;
  city?: string;
  note?: string;
};

export type Order = {
  order_id: number;
  listing: number;
  price: string;
  seller: number;
  buyer: number;
  status: "pending" | "paid" | "fulfilled" | "completed" | "cancelled" | "refunded";
  location: string | null;
  created_at: string;
  updated_at: string;
  completed_at: string | null;
  cancelled_at: string | null;
  fulfillment_method: "pickup" | "delivery" | "shipping" | null;
};

export type Payment = {
  id: number;
  order: number;
  type: "payment" | "refund";
  method: "card" | "bank_transfer" | "cash" | "wallet" | null;
  price: string;
  status: "pending" | "authorized" | "captured" | "failed" | "refunded";
  provider: string | null;
  provider_ref: string | null;
  currency: string;
  created_at: string;
};

export type MockCheckoutResponse = {
  order: Order;
  payment: Payment;
  mock_checkout_url: string;
};

export type MockWebhookResponse = {
  order: Order;
  payment: Payment;
};

export function createMockCheckout(input: MockCheckoutInput) {
  return apiFetch<MockCheckoutResponse>("/orders/mock-checkout/", {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify(input),
  });
}

export function sendMockWebhook(input: {
  order_id: number;
  payment_id: number;
  result: "success" | "failure";
  provider_ref?: string;
}) {
  return apiFetch<MockWebhookResponse>("/orders/mock-webhook/", {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify(input),
  });
}

export function getOrder(orderId: number) {
  return apiFetch<Order>(`/orders/${orderId}/`);
}

export function getPayment(paymentId: number) {
  return apiFetch<Payment>(`/payments/${paymentId}/`);
}
