import { NextResponse } from "next/server";
import { jsonError, requireMember } from "@/lib/server/auth";
import { ambilKurs } from "@/lib/server/kurs";

/** Kurs USD→IDR harian untuk fitur tambahan "Nilai dalam rupiah" (US-14, BR-26). */
export async function GET() {
  try {
    await requireMember();
    return NextResponse.json(await ambilKurs());
  } catch (err) {
    return jsonError(err);
  }
}
