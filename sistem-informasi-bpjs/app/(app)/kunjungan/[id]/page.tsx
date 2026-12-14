import { ExamDetail } from "@/components/ExamDetail";
import { requirePageRoles } from "@/lib/auth";

export default async function KunjunganDetailPage({
  params
}: {
  params: Promise<{ id: string }>;
}) {
  const { id } = await params;
  const user = await requirePageRoles(["admin_faskes", "dokter"]);
  const canExam = user.role === "superadmin" || user.role === "dokter";
  return <ExamDetail id={id} canExam={canExam} />;
}
