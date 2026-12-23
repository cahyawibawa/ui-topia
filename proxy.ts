import {
  type NextFetchEvent,
  type NextRequest,
  NextResponse,
} from "next/server";
import { recordInstall } from "@/lib/installs";

// Counts registry fetches from the shadcn CLI. It never blocks or fails the request itself.
export function proxy(request: NextRequest, event: NextFetchEvent) {
  const item = request.nextUrl.pathname
    .replace(/^\/r\//, "")
    .replace(/\.json$/, "");
  if (item && item !== "registry") {
    const visitor =
      request.headers.get("x-forwarded-for")?.split(",")[0]?.trim() ??
      "unknown";
    event.waitUntil(recordInstall(visitor, item).catch(() => {}));
  }
  return NextResponse.next();
}

export const config = {
  matcher: "/r/:path*",
};
