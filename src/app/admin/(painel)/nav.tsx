import { adminLogout } from "@/app/actions/admin-auth";
import { canSee, getAdmin, NAV, ROLE_LABEL } from "@/lib/admin";
import { db } from "@/lib/db";
import { AdminShell } from "./shell";

export async function AdminNav() {
  const admin = await getAdmin();
  if (!admin) return null;
  const items = NAV.filter((n) => canSee(admin.role, n.roles)).map(({ href, label, icon, group }) => ({ href, label, icon, group }));
  const pending = canSee(admin.role, ["MODERATOR"]) ? await db.rewardClaim.count({ where: { status: "REQUESTED" } }) : 0;
  return (
    <AdminShell
      items={items}
      badges={{ "/admin/resgates": pending }}
      user={{ name: admin.name, role: ROLE_LABEL[admin.role] }}
      logout={adminLogout}
    />
  );
}
