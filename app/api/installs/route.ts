import { getInstalls } from "@/lib/installs";

export const revalidate = 600;

export async function GET() {
  const { total, items } = await getInstalls();
  return Response.json(
    { total, items },
    { headers: { "Access-Control-Allow-Origin": "*" } },
  );
}
