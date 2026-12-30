import { NextResponse } from "next/server";
import { getBackendMode, getCurrentUser } from "@/lib/auth/session";

export async function GET() {
  const user = await getCurrentUser();
  return NextResponse.json({
    user,
    backend_mode: getBackendMode(),
  });
}
