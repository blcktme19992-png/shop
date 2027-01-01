export type Role = "platform_admin" | "merchant" | "member";

export type Site = {
  id: string;
  code: string;
  name: string;
  kind: "shop" | "franchise";
  currency: string;
  fee_percent: number;
  fee_fixed: number;
  api_key_hash: string | null;
  api_key_prefix: string | null;
  status: "active" | "disabled";
  success_url: string | null;
  cancel_url: string | null;
  notify_email: string | null;
};

export type Profile = {
  id: string;
  role: Role;
  site_id: string | null;
  email: string;
  full_name: string | null;
};

export type Product = {
  id: string;
  site_id: string;
  slug: string;
  sku: string | null;
  name: string;
  description: string | null;
  price: number;
  currency: string;
  image_url: string | null;
  source_path: string | null;
  stock_unlimited: boolean;
  stock_qty: number;
  published: boolean;
};

export type Member = {
  id: string;
  site_id: string;
  auth_user_id: string;
  email: string;
  username: string | null;
  full_name: string | null;
};

export type Order = {
  id: string;
  order_no: string;
  site_id: string;
  member_id: string | null;
  status: "paying" | "paid" | "shipping" | "shipped" | "pending" | "failed" | "cancelled";
  currency: string;
  subtotal: number;
  fee_percent: number;
  fee_fixed: number;
  platform_fee: number;
  merchant_amount: number;
  success_url: string | null;
  cancel_url: string | null;
  source: string;
  customer_email: string | null;
  customer_name: string | null;
  customer_phone: string | null;
  billing: Record<string, string> | null;
  created_at: string;
  paid_at: string | null;
};
