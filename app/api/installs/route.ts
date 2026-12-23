import { getInstalls } from "@/lib/installs";

// Read live: the consumer (the portfolio CV) caches it, and a stale ISR copy hid whether counting worked.
export const dynamic = "force-dynamic";

export async function GET() {
  const { total, items } = await getInstalls();
  return Response.json(
    { total, items },
    { headers: { "Access-Control-Allow-Origin": "*" } },
  );
}
