import type { NextRequest } from "next/server";
import { NextResponse } from "next/server";
import { SESSION_COOKIE } from "@/lib/auth";

export const dynamic = "force-dynamic";

export async function POST(request: NextRequest) {
  const response = NextResponse.json({
    success: true,
    message: "Anda telah keluar dari sistem.",
    data: null
  });

  response.cookies.set({
    name: SESSION_COOKIE,
    value: "",
    httpOnly: true,
    sameSite: "lax",
    secure: request.nextUrl.protocol === "https:",
    path: "/",
    maxAge: 0
  });

  // Bersihkan cookie peran versi lama bila masih tersimpan di browser.
  response.cookies.set({
    name: "demo_role",
    value: "",
    path: "/",
    maxAge: 0
  });

  return response;
}
