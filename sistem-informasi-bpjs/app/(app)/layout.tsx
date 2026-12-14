import { AppShell, type PesertaMenuFlags } from "@/components/AppShell";
import { SmoothScroll } from "@/components/motion/SmoothScroll";
import { getSession } from "@/lib/auth";
import { getPesertaPortal } from "@/lib/peserta";
import { redirect } from "next/navigation";

export default async function AppLayout({
  children
}: {
  children: React.ReactNode;
}) {
  const user = await getSession();
  if (!user) redirect("/login");

  let pesertaFlags: PesertaMenuFlags | undefined;
  if (user.role === "peserta") {
    const peserta = await getPesertaPortal(user);
    if (peserta) {
      pesertaFlags = {
        isNonAktif: peserta.status_kepesertaan === "Non-Aktif",
        hasTunggakan: Number(peserta.tunggakan_bulan ?? 0) > 0,
        noFaskes: peserta.id_faskes_terdaftar === null
      };
    }
  }

  const isPortal = user.role === "peserta";

  return (
    <>
      {!isPortal && <SmoothScroll />}
      <AppShell
        role={user.role}
        user={{ name: user.name, title: user.title }}
        pesertaFlags={pesertaFlags}
      >
        {children}
      </AppShell>
    </>
  );
}
