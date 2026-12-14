import { LaporanManager } from "@/components/LaporanManager";
import { requirePageRoles } from "@/lib/auth";

export default async function LaporanPage() {
  await requirePageRoles(["manajemen", "admin_faskes"]);
  return <LaporanManager />;
}
