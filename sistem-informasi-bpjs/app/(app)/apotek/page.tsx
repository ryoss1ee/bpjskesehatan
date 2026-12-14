import { ApotekManager } from "@/components/ApotekManager";
import { requirePageRoles } from "@/lib/auth";

export default async function ApotekPage() {
  const user = await requirePageRoles(["apotek"]);
  const canHandover = user.role === "superadmin" || user.role === "apotek";
  return <ApotekManager canHandover={canHandover} />;
}
