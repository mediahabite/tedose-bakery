import "server-only";

const PAYSTACK_BASE = "https://api.paystack.co";

function secretKey() {
  const key = process.env.PAYSTACK_SECRET_KEY;
  if (!key) {
    throw new Error(
      "PAYSTACK_SECRET_KEY is not set. Add it to .env.local (see .env.example).",
    );
  }
  return key;
}

type PaystackResponse<T> = { status: boolean; message: string; data: T };

async function paystack<T>(path: string, init?: RequestInit): Promise<PaystackResponse<T>> {
  const res = await fetch(`${PAYSTACK_BASE}${path}`, {
    ...init,
    headers: {
      Authorization: `Bearer ${secretKey()}`,
      "Content-Type": "application/json",
      ...init?.headers,
    },
    cache: "no-store",
  });
  const json = (await res.json()) as PaystackResponse<T>;
  if (!res.ok || !json.status) {
    throw new Error(json.message || `Paystack request failed (${res.status})`);
  }
  return json;
}

export type InitializeData = {
  authorization_url: string;
  access_code: string;
  reference: string;
};

export function initializeTransaction(body: {
  email: string;
  amount: number; // kobo
  reference: string;
  callback_url: string;
  metadata?: Record<string, unknown>;
}) {
  return paystack<InitializeData>("/transaction/initialize", {
    method: "POST",
    body: JSON.stringify({ ...body, currency: "NGN" }),
  });
}

export type VerifyData = {
  id: number;
  status: "success" | "failed" | "abandoned" | "ongoing" | "pending" | "reversed" | string;
  reference: string;
  amount: number; // kobo
  currency: string;
  paid_at: string | null;
  created_at: string;
  channel: string;
  gateway_response: string;
  customer: { email: string; first_name: string | null; last_name: string | null };
  metadata: OrderMetadata | "" | null;
};

export type OrderLine = {
  id: string;
  name: string;
  option?: string;
  qty: number;
  unitPrice: number;
};

export type OrderMetadata = {
  customer_name: string;
  phone: string;
  address: string;
  notes?: string;
  items: OrderLine[];
  subtotal: number;
  delivery: number;
};

export function verifyTransaction(reference: string) {
  return paystack<VerifyData>(`/transaction/verify/${encodeURIComponent(reference)}`);
}

export async function verifyWebhookSignature(rawBody: string, signature: string | null) {
  if (!signature) return false;
  const { createHmac, timingSafeEqual } = await import("node:crypto");
  const expected = createHmac("sha512", secretKey()).update(rawBody).digest("hex");
  const a = Buffer.from(expected);
  const b = Buffer.from(signature);
  return a.length === b.length && timingSafeEqual(a, b);
}
