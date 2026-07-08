import { NextRequest, NextResponse } from "next/server";
import { getSetting, setSetting } from "@/lib/db";

export async function GET(req: NextRequest) {
  const key = req.nextUrl.searchParams.get("key");
  if (!key) {
    return NextResponse.json({ error: "key parameter required" }, { status: 400 });
  }
  const value = getSetting(key);
  return NextResponse.json({ key, value });
}

export async function PATCH(req: NextRequest) {
  const body = await req.json() as { key: string; value: string };
  const { key, value } = body;
  if (!key || !value) {
    return NextResponse.json({ error: "key and value required" }, { status: 400 });
  }
  setSetting(key, value);
  return NextResponse.json({ key, value, success: true });
}
