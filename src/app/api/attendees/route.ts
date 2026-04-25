import { NextResponse } from "next/server";

export async function POST() {
  return NextResponse.json({
    ok: true,
    message: "Attendees endpoint placeholder. Build in social step.",
  });
}
