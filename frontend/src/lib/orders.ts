import { apiFetch } from "./api";

export type ApiOrder = {
  order_id: number;
  listing: number;
  price: string;
  seller: number;
  buyer: number;
  status: string;
  location: string | null;
  created_at: string;
  updated_at: string;
  completed_at: string | null;
  cancelled_at: string | null;
  fulfillment_method: string | null;
};

type OrderPage = {
  results?: ApiOrder[];
};

export async function getMyOrders(limit = 4): Promise<ApiOrder[]> {
  const response = await apiFetch<OrderPage | ApiOrder[]>(
    `/orders/?page_size=${limit}`,
  );
  return Array.isArray(response) ? response : (response.results ?? []);
}
