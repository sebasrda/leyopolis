import { NextResponse } from "next/server";
import { prisma } from "@/lib/prisma";
import { requireSuperAdmin } from "@/lib/access";
import { audit, AUDIT_ACTIONS } from "@/lib/audit";
import { badRequest, apiError } from "@/lib/apiError";

export const dynamic = "force-dynamic";

export async function GET() {
  const auth = await requireSuperAdmin();
  if ("error" in auth) return auth.error;

  try {
    const setting = await prisma.systemSetting.findUnique({
      where: { key: "maintenanceMode" },
      select: { value: true },
    });

    return NextResponse.json(
      { enabled: setting?.value === "true" },
      { headers: { "Cache-Control": "no-store, max-age=0" } }
    );
  } catch (error) {
    return apiError(error, 500, "Error reading maintenance mode");
  }
}

export async function POST(req: Request) {
  const auth = await requireSuperAdmin();
  if ("error" in auth) return auth.error;

  try {
    const body = await req.json();
    if (typeof body?.enabled !== "boolean") {
      return badRequest("El campo 'enabled' debe ser booleano");
    }

    const enabled = body.enabled;

    await prisma.systemSetting.upsert({
      where: { key: "maintenanceMode" },
      update: { value: String(enabled) },
      create: { key: "maintenanceMode", value: String(enabled) },
    });

    await audit({
      actorId: auth.user.userId,
      actorRole: auth.user.role,
      action: AUDIT_ACTIONS.SYSTEM_SETTING_UPDATE,
      resource: "SystemSetting",
      resourceId: "maintenanceMode",
      request: req,
      metadata: { maintenanceMode: enabled },
    });

    return NextResponse.json(
      { enabled },
      { headers: { "Cache-Control": "no-store, max-age=0" } }
    );
  } catch (error) {
    return apiError(error, 500, "Error updating maintenance mode");
  }
}
