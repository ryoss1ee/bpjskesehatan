import { RujukanManager } from "@/components/RujukanManager";
import { requirePageRoles } from "@/lib/auth";

export default async function RujukanPage() {
  const user = await requirePageRoles(["dokter", "manajemen"]);
  const canCancel = user.role === "superadmin" || user.role === "manajemen";
  return <RujukanManager canCancel={canCancel} />;
}
