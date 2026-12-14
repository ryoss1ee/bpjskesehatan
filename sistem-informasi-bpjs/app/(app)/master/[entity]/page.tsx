import { notFound } from "next/navigation";
import { MasterManager } from "@/components/MasterManager";
import { requirePageRoles } from "@/lib/auth";
import { MASTER_META, isMasterEntity } from "@/lib/master";
import { canAccess } from "@/lib/roles";

export default async function MasterEntityPage({
  params
}: {
  params: Promise<{ entity: string }>;
}) {
  const { entity } = await params;
  if (!isMasterEntity(entity)) notFound();

  const user = await requirePageRoles(["admin_faskes", "dokter", "apotek", "manajemen"]);
  const canWrite = canAccess(user.role, MASTER_META[entity].writeRoles);

  return <MasterManager entity={entity} canWrite={canWrite} />;
}
