import { getCurrentCustomer } from "@/lib/customer-session";

/** The signed-in customer's checkout details, or null. Used to pre-fill checkout. */
export async function GET() {
  const c = await getCurrentCustomer();
  if (!c) return Response.json(null, { headers: { "Cache-Control": "private, no-store" } });
  return Response.json(
    {
      name: c.name ?? "",
      phone: c.phone ? `+${c.phone}` : "",
      email: c.email ?? "",
      address: c.address ?? "",
      zoneId: c.zoneId ?? "",
    },
    { headers: { "Cache-Control": "private, no-store" } },
  );
}
