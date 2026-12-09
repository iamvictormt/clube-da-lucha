import "server-only";
import { db } from "./db";

export async function audit(adminId: string | null, action: string, targetType: string, targetId: string, details?: Record<string, unknown>) {
  await db.auditLog.create({
    data: { adminId, action, targetType, targetId, details: details ? JSON.stringify(details) : "" },
  });
}

/** Ação feita por alguém da loja (gerente ou vendedor). */
export async function storeAudit(storeUserId: string, action: string, targetType: string, targetId: string, details?: Record<string, unknown>) {
  await db.auditLog.create({
    data: { storeUserId, action, targetType, targetId, details: details ? JSON.stringify(details) : "" },
  });
}
