import { DashboardView } from "@/components/DashboardView";
import { requirePageRoles } from "@/lib/auth";

export default async function DashboardPage() {
  await requirePageRoles(["admin_faskes", "dokter", "apotek", "manajemen"]);
  return <DashboardView />;
}
