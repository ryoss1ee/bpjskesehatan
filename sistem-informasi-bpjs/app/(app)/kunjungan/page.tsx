import { KunjunganManager } from "@/components/KunjunganManager";
import { requirePageRoles } from "@/lib/auth";

export default async function KunjunganPage() {
  const user = await requirePageRoles(["admin_faskes", "dokter"]);
  return <KunjunganManager role={user.role} />;
}
