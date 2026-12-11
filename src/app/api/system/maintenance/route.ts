import { NextResponse } from "next/server";
import { prisma } from "@/lib/prisma";

export const dynamic = "force-dynamic";

export async function GET() {
  try {
    const setting = await prisma.systemSetting.findUnique({
      where: { key: "maintenanceMode" },
      select: { value: true },
    });

    return NextResponse.json(
      { enabled: setting?.value === "true" },
      { headers: { "Cache-Control": "no-store, max-age=0" } }
    );
  } catch {
    return NextResponse.json(
      { enabled: false },
      { headers: { "Cache-Control": "no-store, max-age=0" } }
    );
  }
}
