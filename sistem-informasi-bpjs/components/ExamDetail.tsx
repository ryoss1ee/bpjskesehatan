"use client";

import { useEffect, useMemo, useState } from "react";
import Link from "next/link";
import {
  ArrowLeft,
  CalendarClock,
  CheckCircle2,
  ClipboardList,
  FileText,
  Loader2,
  MapPin,
  Phone,
  Pill,
  Plus,
  Save,
  Send,
  ShieldCheck,
  Stethoscope,
  Trash2,
  TriangleAlert,
  UserRound
} from "lucide-react";
import { apiGet, apiSend } from "@/lib/api";
import { hitungMasaBerlakuRujukan } from "@/lib/bpjsRules";
import { formatDate, formatDateTime } from "@/lib/format";
import type { Options, VisitDetail } from "@/lib/types";
import {
  Badge,
  BiayaBadge,
  Card,
  EmptyState,
  FieldLabel,
  SectionCard,
  Spinner,
  buttonDanger,
  buttonGhost,
  buttonPrimary,
  cn,
  inputClass
} from "./ui";
import { POLI_OPTIONS, RS_OPTIONS } from "@/lib/referralOptions";

type DiagForm = {
  kode_icd10: string;
  jenis_diagnosis: "Primer" | "Sekunder";
  catatan_klinis: string;
};

type ItemForm = {
  kode_obat: string;
  jumlah_obat: string;
  dosis_aturan_pakai: string;
};

const EMPTY_OPTIONS: Options = {
  faskes: [],
  dokter: [],
  icd10: [],
  obat: [],
  peserta: []
};

export function ExamDetail({ id, canExam }: { id: string; canExam: boolean }) {
  const [detail, setDetail] = useState<VisitDetail | null>(null);
  const [options, setOptions] = useState<Options>(EMPTY_OPTIONS);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");
  const [notice, setNotice] = useState("");
  const [saving, setSaving] = useState(false);

  const [diagnoses, setDiagnoses] = useState<DiagForm[]>([
    { kode_icd10: "", jenis_diagnosis: "Primer", catatan_klinis: "" }
  ]);
  const [tindakLanjut, setTindakLanjut] = useState<"Selesai" | "Rujuk RS">("Selesai");
  const [catatanResep, setCatatanResep] = useState("");
  const [items, setItems] = useState<ItemForm[]>([
    { kode_obat: "", jumlah_obat: "", dosis_aturan_pakai: "" }
  ]);
  const [rujukan, setRujukan] = useState({
    kode_icd10_rujukan: "",
    nama_rs_tujuan: RS_OPTIONS[0],
    poli_tujuan: POLI_OPTIONS[0],
    tgl_rujukan: "",
    masa_berlaku: "",
    alasan_rujukan: ""
  });

  function hydrate(data: VisitDetail) {
    setDiagnoses(
      data.diagnoses.length
        ? data.diagnoses.map((row) => ({
            kode_icd10: row.kode_icd10,
            jenis_diagnosis: row.jenis_diagnosis,
            catatan_klinis: row.catatan_klinis ?? ""
          }))
        : [{ kode_icd10: "", jenis_diagnosis: "Primer", catatan_klinis: "" }]
    );
    setTindakLanjut(data.visit.tindak_lanjut);
    setCatatanResep(data.prescription?.catatan_resep ?? "");
    setItems(
      data.prescription?.items?.length
        ? data.prescription.items.map((item) => ({
            kode_obat: item.kode_obat,
            jumlah_obat: String(item.jumlah_obat),
            dosis_aturan_pakai: item.dosis_aturan_pakai
          }))
        : [{ kode_obat: "", jumlah_obat: "", dosis_aturan_pakai: "" }]
    );
    if (data.referral) {
      setRujukan({
        kode_icd10_rujukan: data.referral.kode_icd10_rujukan,
        nama_rs_tujuan: data.referral.nama_rs_tujuan,
        poli_tujuan: data.referral.poli_tujuan,
        tgl_rujukan: data.referral.tgl_rujukan.slice(0, 10),
        masa_berlaku: data.referral.masa_berlaku.slice(0, 10),
        alasan_rujukan: data.referral.alasan_rujukan
      });
    } else {
      const tgl = data.visit.tgl_kunjungan.slice(0, 10);
      setRujukan((prev) => ({
        ...prev,
        kode_icd10_rujukan: data.diagnoses[0]?.kode_icd10 ?? prev.kode_icd10_rujukan,
        tgl_rujukan: tgl,
        masa_berlaku: hitungMasaBerlakuRujukan(tgl)
      }));
    }
  }

  async function load() {
    setLoading(true);
    setError("");
    try {
      const data = await apiGet<VisitDetail>(`/api/kunjungan/${id}`);
      setDetail(data);
      hydrate(data);
    } catch (err) {
      setError((err as Error).message);
    } finally {
      setLoading(false);
    }
  }

  useEffect(() => {
    void load();
    if (canExam) {
      apiGet<Options>("/api/options").then(setOptions).catch(() => undefined);
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [id]);

  const prescriptionLocked = detail?.prescription?.status_serah === "Diserahkan";

  const totalStokKurang = useMemo(() => {
    return items.some((item) => {
      if (!item.kode_obat) return false;
      const obat = options.obat.find((row) => row.kode_obat === item.kode_obat);
      return obat ? Number(item.jumlah_obat || 0) > Number(obat.stok) : false;
    });
  }, [items, options.obat]);

  async function submit(event: React.FormEvent) {
    event.preventDefault();
    setSaving(true);
    setError("");
    setNotice("");
    try {
      const payload = {
        diagnoses: diagnoses
          .filter((row) => row.kode_icd10)
          .map((row) => ({
            kode_icd10: row.kode_icd10,
            jenis_diagnosis: row.jenis_diagnosis,
            catatan_klinis: row.catatan_klinis
          })),
        tindak_lanjut: tindakLanjut,
        resep: prescriptionLocked
          ? undefined
          : {
              catatan_resep: catatanResep,
              items: items
                .filter((item) => item.kode_obat)
                .map((item) => ({
                  kode_obat: item.kode_obat,
                  jumlah_obat: Number(item.jumlah_obat),
                  dosis_aturan_pakai: item.dosis_aturan_pakai
                }))
            },
        rujukan: tindakLanjut === "Rujuk RS" ? rujukan : undefined
      };

      const updated = await apiSend<VisitDetail>(`/api/kunjungan/${id}`, "POST", payload);
      setDetail(updated);
      hydrate(updated);
      setNotice("Pemeriksaan berhasil disimpan ke rekam medis.");
    } catch (err) {
      setError((err as Error).message);
    } finally {
      setSaving(false);
    }
  }

  if (loading) return <Spinner label="Memuat rekam medis…" />;

  if (error && !detail) {
    return (
      <Card className="p-6">
        <EmptyState
          title="Rekam medis tidak dapat dimuat"
          description={error}
          icon={<FileText size={28} />}
        />
        <div className="mt-4 flex justify-center">
          <Link href="/kunjungan" className={buttonGhost}>
            <ArrowLeft size={15} /> Kembali
          </Link>
        </div>
      </Card>
    );
  }

  if (!detail) return null;

  const visit = detail.visit;

  return (
    <div className="space-y-5">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div className="flex items-center gap-3">
          <Link
            href="/kunjungan"
            className="grid h-10 w-10 place-items-center rounded-xl border border-[#d6e5f2] bg-white text-[#3f5c75] transition hover:border-[#9ec9e8]"
            aria-label="Kembali"
          >
            <ArrowLeft size={18} />
          </Link>
          <div>
            <p className="text-xs font-semibold tracking-[0.02em] text-[#0b4d80]">
              Rekam Medis · #{visit.id_kunjungan}
            </p>
            <h1 className="text-xl font-bold tracking-tight text-[#0a2f52] sm:text-2xl">
              {visit.nama_peserta}
            </h1>
          </div>
        </div>
        <div className="flex flex-wrap items-center gap-2">
          <BiayaBadge value={visit.status_biaya} />
          {visit.jenis_pelayanan === "Darurat" ? (
            <Badge tone="rose">Darurat</Badge>
          ) : (
            <Badge tone="teal">Reguler</Badge>
          )}
          {visit.tindak_lanjut === "Rujuk RS" ? <Badge tone="deep">Rujuk RS</Badge> : null}
        </div>
      </div>

      {notice ? (
        <div className="flex items-center gap-2 rounded-2xl border border-[#a7e3c6] bg-[#ecfdf5] px-4 py-3 text-sm text-[#0b6b43]">
          <CheckCircle2 size={16} /> {notice}
        </div>
      ) : null}
      {error ? (
        <div className="rounded-2xl border border-[#e39d97] bg-[#fff5f5] px-4 py-3 text-sm text-[#b83227]">
          {error}
        </div>
      ) : null}

      <div className="grid gap-5 xl:grid-cols-[1fr_340px]">
        <div className="space-y-5">
          <SectionCard title="Identitas Peserta" subtitle="Data kepesertaan dan faskes terdaftar.">
            <div className="grid gap-4 sm:grid-cols-2">
              {[
                { label: "Nomor Kartu", value: visit.no_kartu_bpjs },
                { label: "Nomor Induk Kependudukan (NIK)", value: visit.nik },
                { label: "Status Kepesertaan", value: visit.status_kepesertaan },
                { label: "Kelas Rawat", value: visit.kelas_rawat },
                { label: "Faskes Terdaftar", value: visit.faskes_terdaftar_nama ?? "Tidak diisi" },
                { label: "Jenis Kelamin", value: visit.jenis_kelamin === "L" ? "Laki-laki" : "Perempuan" },
                { label: "Tanggal Lahir", value: formatDate(visit.tgl_lahir) },
                { label: "Telepon", value: visit.no_telp_peserta }
              ].map((row) => (
                <div key={row.label} className="rounded-xl bg-[#f7fafd] px-4 py-2.5">
                  <p className="text-[10px] tracking-[0.02em] text-[#4a6478]">{row.label}</p>
                  <p className="mt-0.5 text-xs font-semibold text-[#0b2d4d]">{row.value || "Tidak diisi"}</p>
                </div>
              ))}
            </div>
            <div className="mt-3 flex items-start gap-2 rounded-xl bg-[#f7fafd] px-4 py-2.5">
              <MapPin size={14} className="mt-0.5 shrink-0 text-[#4a6478]" />
              <p className="text-xs text-[#3f5c75]">{visit.alamat_peserta}</p>
            </div>
          </SectionCard>

          <SectionCard title="Data Kunjungan" subtitle="Ringkasan registrasi dan pemeriksaan.">
            <div className="grid gap-4 sm:grid-cols-2">
              {[
                { label: "Tanggal Kunjungan", value: formatDateTime(visit.tgl_kunjungan), icon: CalendarClock },
                { label: "Dokter", value: `${visit.nama_dokter} · ${visit.spesialisasi}`, icon: Stethoscope },
                { label: "NIP Dokter", value: visit.nip, icon: ClipboardList },
                { label: "SIP Dokter", value: visit.sip_dokter, icon: ClipboardList },
                { label: "Faskes Pelayanan", value: `${visit.nama_faskes} · ${visit.kota_kabupaten}`, icon: MapPin },
                { label: "No. Telepon Dokter", value: visit.no_telp_dokter || "Tidak diisi", icon: Phone }
              ].map((row) => (
                <div key={row.label} className="flex items-start gap-3 rounded-xl bg-[#f7fafd] px-4 py-3">
                  <row.icon size={16} className="mt-0.5 shrink-0 text-[#1668a8]" />
                  <div>
                    <p className="text-[10px] tracking-[0.02em] text-[#4a6478]">{row.label}</p>
                    <p className="mt-0.5 text-xs font-semibold text-[#0b2d4d]">{row.value || "Tidak diisi"}</p>
                  </div>
                </div>
              ))}
            </div>
            <div className="mt-4 rounded-xl border border-[#e1ecf7] bg-white px-4 py-3">
              <p className="text-[10px] font-semibold tracking-[0.02em] text-[#4a6478]">
                Keluhan Utama
              </p>
              <p className="mt-1 text-sm text-[#3f5c75]">{visit.keluhan_utama}</p>
            </div>
          </SectionCard>

          {canExam ? (
            <form onSubmit={submit} className="space-y-5">
              <SectionCard
                title="Diagnosis ICD-10"
                subtitle="Minimal satu diagnosis primer. Diagnosis sekunder bersifat opsional."
                action={<Badge tone="teal">{diagnoses.filter((row) => row.kode_icd10).length} dipilih</Badge>}
              >
                <div className="space-y-3">
                  {diagnoses.map((row, index) => (
                    <div key={index} className="rounded-2xl border border-[#e1ecf7] bg-[#f8fbfe] p-3.5">
                      <div className="grid gap-3 sm:grid-cols-[1.2fr_0.8fr_auto]">
                        <div>
                          <FieldLabel required={index === 0}>Kode diagnosis</FieldLabel>
                          <select
                            value={row.kode_icd10}
                            required={index === 0}
                            onChange={(event) =>
                              setDiagnoses((prev) =>
                                prev.map((item, i) =>
                                  i === index ? { ...item, kode_icd10: event.target.value } : item
                                )
                              )
                            }
                            className={inputClass}
                          >
                            <option value="">Pilih ICD-10…</option>
                            {options.icd10.map((icd) => (
                              <option key={icd.kode_icd10} value={icd.kode_icd10}>
                                {icd.kode_icd10}: {icd.nama_penyakit}
                              </option>
                            ))}
                          </select>
                        </div>
                        <div>
                          <FieldLabel>Jenis</FieldLabel>
                          <select
                            value={row.jenis_diagnosis}
                            onChange={(event) =>
                              setDiagnoses((prev) =>
                                prev.map((item, i) =>
                                  i === index
                                    ? {
                                        ...item,
                                        jenis_diagnosis: event.target.value as DiagForm["jenis_diagnosis"]
                                      }
                                    : item
                                )
                              )
                            }
                            className={inputClass}
                          >
                            <option value="Primer">Primer</option>
                            <option value="Sekunder">Sekunder</option>
                          </select>
                        </div>
                        <div className="flex items-end">
                          <button
                            type="button"
                            onClick={() =>
                              setDiagnoses((prev) =>
                                prev.length === 1 ? prev : prev.filter((_, i) => i !== index)
                              )
                            }
                            disabled={diagnoses.length === 1}
                            className={cn(buttonDanger, "h-[42px]")}
                            aria-label="Hapus diagnosis"
                          >
                            <Trash2 size={14} />
                          </button>
                        </div>
                      </div>
                      <div className="mt-3">
                        <FieldLabel>Catatan klinis</FieldLabel>
                        <input
                          value={row.catatan_klinis}
                          onChange={(event) =>
                            setDiagnoses((prev) =>
                              prev.map((item, i) =>
                                i === index ? { ...item, catatan_klinis: event.target.value } : item
                              )
                            )
                          }
                          placeholder="Catatan pemeriksaan (opsional)"
                          className={inputClass}
                        />
                      </div>
                    </div>
                  ))}
                </div>
                <button
                  type="button"
                  onClick={() =>
                    setDiagnoses((prev) => [
                      ...prev,
                      { kode_icd10: "", jenis_diagnosis: "Sekunder", catatan_klinis: "" }
                    ])
                  }
                  className={cn(buttonGhost, "mt-3")}
                >
                  <Plus size={15} /> Tambah diagnosis
                </button>
              </SectionCard>

              <SectionCard
                title="Resep Obat"
                subtitle={
                  prescriptionLocked
                    ? "Resep sudah diserahkan apotek sehingga tidak dapat diubah lagi."
                    : "Tambahkan item obat. Stok akan berkurang saat diserahkan apotek."
                }
                action={
                  prescriptionLocked ? <Badge tone="green">Diserahkan</Badge> : <Badge tone="amber">Menunggu</Badge>
                }
              >
                {prescriptionLocked ? (
                  <div className="space-y-2">
                    {detail.prescription?.items?.map((item) => (
                      <div key={item.id_detail_resep} className="flex items-center justify-between rounded-xl bg-[#f7fafd] px-4 py-2.5">
                        <div>
                          <p className="text-xs font-semibold text-[#0b2d4d]">{item.nama_obat}</p>
                          <p className="text-[10px] text-[#4a6478]">{item.dosis_aturan_pakai}</p>
                        </div>
                        <Badge tone="slate">{item.jumlah_obat} {item.satuan}</Badge>
                      </div>
                    ))}
                    {!detail.prescription?.items?.length ? (
                      <EmptyState title="Resep kosong" icon={<Pill size={24} />} />
                    ) : null}
                  </div>
                ) : (
                  <>
                    <div className="space-y-3">
                      {items.map((row, index) => {
                        const obat = options.obat.find((item) => item.kode_obat === row.kode_obat);
                        const over = obat && Number(row.jumlah_obat || 0) > Number(obat.stok);
                        return (
                          <div key={index} className="rounded-2xl border border-[#e1ecf7] bg-[#f8fbfe] p-3.5">
                            <div className="grid gap-3 sm:grid-cols-[1.4fr_0.6fr_auto]">
                              <div>
                                <FieldLabel>Obat</FieldLabel>
                                <select
                                  value={row.kode_obat}
                                  onChange={(event) =>
                                    setItems((prev) =>
                                      prev.map((item, i) =>
                                        i === index ? { ...item, kode_obat: event.target.value } : item
                                      )
                                    )
                                  }
                                  className={inputClass}
                                >
                                  <option value="">Pilih obat…</option>
                                  {options.obat.map((item) => (
                                    <option key={item.kode_obat} value={item.kode_obat}>
                                      {item.nama_obat} · stok {item.stok} {item.satuan}
                                    </option>
                                  ))}
                                </select>
                                {obat ? (
                                  <p className={cn("mt-1 text-[10px]", over ? "font-semibold text-[#b83227]" : "text-[#4a6478]")}>
                                    {over ? "Jumlah melebihi stok tersedia" : `Stok tersedia ${obat.stok} ${obat.satuan}`}
                                  </p>
                                ) : null}
                              </div>
                              <div>
                                <FieldLabel>Jumlah</FieldLabel>
                                <input
                                  type="number"
                                  min={1}
                                  value={row.jumlah_obat}
                                  onChange={(event) =>
                                    setItems((prev) =>
                                      prev.map((item, i) =>
                                        i === index ? { ...item, jumlah_obat: event.target.value } : item
                                      )
                                    )
                                  }
                                  className={inputClass}
                                />
                              </div>
                              <div className="flex items-end">
                                <button
                                  type="button"
                                  onClick={() =>
                                    setItems((prev) =>
                                      prev.length === 1 ? prev : prev.filter((_, i) => i !== index)
                                    )
                                  }
                                  disabled={items.length === 1}
                                  className={cn(buttonDanger, "h-[42px]")}
                                  aria-label="Hapus obat"
                                >
                                  <Trash2 size={14} />
                                </button>
                              </div>
                            </div>
                            <div className="mt-3">
                              <FieldLabel>Dosis / aturan pakai</FieldLabel>
                              <input
                                value={row.dosis_aturan_pakai}
                                onChange={(event) =>
                                  setItems((prev) =>
                                    prev.map((item, i) =>
                                      i === index
                                        ? { ...item, dosis_aturan_pakai: event.target.value }
                                        : item
                                    )
                                  )
                                }
                                placeholder="Contoh: 3x sehari 1 tablet setelah makan"
                                className={inputClass}
                              />
                            </div>
                          </div>
                        );
                      })}
                    </div>
                    <button
                      type="button"
                      onClick={() =>
                        setItems((prev) => [
                          ...prev,
                          { kode_obat: "", jumlah_obat: "", dosis_aturan_pakai: "" }
                        ])
                      }
                      className={cn(buttonGhost, "mt-3")}
                    >
                      <Plus size={15} /> Tambah obat
                    </button>
                    {totalStokKurang ? (
                      <p className="mt-3 flex items-center gap-2 rounded-xl bg-[#fffbeb] px-3.5 py-2.5 text-[11px] text-[#92400e]">
                        <TriangleAlert size={14} /> Ada jumlah obat yang melebihi stok. Kurangi jumlah
                        atau tambah stok terlebih dahulu.
                      </p>
                    ) : null}
                    <div className="mt-4">
                      <FieldLabel>Catatan resep</FieldLabel>
                      <textarea
                        value={catatanResep}
                        rows={2}
                        onChange={(event) => setCatatanResep(event.target.value)}
                        placeholder="Catatan untuk petugas apotek (opsional)"
                        className={inputClass}
                      />
                    </div>
                  </>
                )}
              </SectionCard>

              <SectionCard title="Tindak Lanjut" subtitle="Pilih selesai di faskes atau rujuk ke rumah sakit.">
                <div className="grid gap-3 sm:grid-cols-2">
                  {[
                    { value: "Selesai" as const, label: "Selesai di Faskes", desc: "Pelayanan tuntas di faskes tingkat 1." },
                    { value: "Rujuk RS" as const, label: "Rujuk ke Rumah Sakit", desc: "Terbitkan surat rujukan dengan masa berlaku 90 hari." }
                  ].map((option) => (
                    <button
                      key={option.value}
                      type="button"
                      onClick={() => setTindakLanjut(option.value)}
                      className={cn(
                        "rounded-2xl border px-4 py-3 text-left transition",
                        tindakLanjut === option.value
                          ? "border-[#1668a8] bg-[#edf4fb] ring-2 ring-[#b7d6ef]"
                          : "border-[#e1ecf7] bg-white hover:border-[#b9d4ea]"
                      )}
                    >
                      <p className="text-xs font-bold text-[#0b2d4d]">{option.label}</p>
                      <p className="mt-1 text-[10px] leading-relaxed text-[#3f5c75]">{option.desc}</p>
                    </button>
                  ))}
                </div>

                {tindakLanjut === "Rujuk RS" ? (
                  <div className="mt-4 space-y-4 rounded-2xl border border-[#dce9f5] bg-[#f8fbfe] p-4">
                    <div className="grid gap-4 sm:grid-cols-2">
                      <div>
                        <FieldLabel required>Rumah sakit tujuan</FieldLabel>
                        <input
                          list="rs-options"
                          value={rujukan.nama_rs_tujuan}
                          required
                          onChange={(event) =>
                            setRujukan((prev) => ({ ...prev, nama_rs_tujuan: event.target.value }))
                          }
                          className={inputClass}
                        />
                        <datalist id="rs-options">
                          {RS_OPTIONS.map((rs) => (
                            <option key={rs} value={rs} />
                          ))}
                        </datalist>
                      </div>
                      <div>
                        <FieldLabel required>Poli tujuan</FieldLabel>
                        <input
                          list="poli-options"
                          value={rujukan.poli_tujuan}
                          required
                          onChange={(event) =>
                            setRujukan((prev) => ({ ...prev, poli_tujuan: event.target.value }))
                          }
                          className={inputClass}
                        />
                        <datalist id="poli-options">
                          {POLI_OPTIONS.map((poli) => (
                            <option key={poli} value={poli} />
                          ))}
                        </datalist>
                      </div>
                      <div>
                        <FieldLabel required>Tanggal rujukan</FieldLabel>
                        <input
                          type="date"
                          value={rujukan.tgl_rujukan}
                          required
                          onChange={(event) => {
                            const tgl = event.target.value;
                            setRujukan((prev) => ({
                              ...prev,
                              tgl_rujukan: tgl,
                              masa_berlaku: tgl ? hitungMasaBerlakuRujukan(tgl) : ""
                            }));
                          }}
                          className={inputClass}
                        />
                      </div>
                      <div>
                        <FieldLabel>Masa berlaku</FieldLabel>
                        <input
                          type="date"
                          value={rujukan.masa_berlaku}
                          readOnly
                          className={cn(inputClass, "bg-[#f0f5fb] text-[#3f5c75]")}
                        />
                      </div>
                      <div className="sm:col-span-2">
                        <FieldLabel required>Diagnosis rujukan</FieldLabel>
                        <select
                          value={rujukan.kode_icd10_rujukan}
                          onChange={(event) =>
                            setRujukan((prev) => ({ ...prev, kode_icd10_rujukan: event.target.value }))
                          }
                          className={inputClass}
                        >
                          <option value="">Mengikuti diagnosis primer</option>
                          {diagnoses
                            .filter((row) => row.kode_icd10)
                            .map((row) => (
                              <option key={row.kode_icd10} value={row.kode_icd10}>
                                {row.kode_icd10}:{" "}
                                {options.icd10.find((icd) => icd.kode_icd10 === row.kode_icd10)
                                  ?.nama_penyakit ?? ""}
                              </option>
                            ))}
                        </select>
                      </div>
                    </div>
                    <div>
                      <FieldLabel required>Alasan rujukan</FieldLabel>
                      <textarea
                        value={rujukan.alasan_rujukan}
                        required
                        rows={2}
                        onChange={(event) =>
                          setRujukan((prev) => ({ ...prev, alasan_rujukan: event.target.value }))
                        }
                        className={inputClass}
                        placeholder="Alasan klinis mengapa pasien dirujuk…"
                      />
                    </div>
                  </div>
                ) : null}
              </SectionCard>

              <div className="flex flex-wrap items-center justify-end gap-2">
                <Link href="/kunjungan" className={buttonGhost}>
                  Kembali
                </Link>
                <button type="submit" disabled={saving} className={buttonPrimary}>
                  {saving ? <Loader2 size={16} className="animate-spin" /> : <Save size={16} />}
                  Simpan Pemeriksaan
                </button>
              </div>
            </form>
          ) : (
            <>
              <SectionCard title="Diagnosis Tercatat" subtitle="Rekam medis bersifat hanya baca untuk peran ini.">
                <div className="space-y-2.5">
                  {detail.diagnoses.map((row) => (
                    <div key={row.id_detail_diag} className="flex items-start justify-between gap-3 rounded-xl bg-[#f7fafd] px-4 py-3">
                      <div>
                        <p className="text-xs font-semibold text-[#0b2d4d]">
                          {row.kode_icd10}: {row.nama_penyakit}
                        </p>
                        <p className="text-[10px] text-[#4a6478]">
                          {row.kategori_penyakit}
                          {row.catatan_klinis ? ` · ${row.catatan_klinis}` : ""}
                        </p>
                      </div>
                      <Badge tone={row.jenis_diagnosis === "Primer" ? "teal" : "slate"}>
                        {row.jenis_diagnosis}
                      </Badge>
                    </div>
                  ))}
                  {!detail.diagnoses.length ? (
                    <EmptyState title="Belum ada diagnosis" icon={<ClipboardList size={24} />} />
                  ) : null}
                </div>
              </SectionCard>

              <SectionCard title="Resep" subtitle="Status penyerahan obat di apotek.">
                {detail.prescription ? (
                  <div className="space-y-2.5">
                    {detail.prescription.items?.map((item) => (
                      <div key={item.id_detail_resep} className="flex items-center justify-between gap-3 rounded-xl bg-[#f7fafd] px-4 py-3">
                        <div>
                          <p className="text-xs font-semibold text-[#0b2d4d]">{item.nama_obat}</p>
                          <p className="text-[10px] text-[#4a6478]">{item.dosis_aturan_pakai}</p>
                        </div>
                        <Badge tone="slate">{item.jumlah_obat} {item.satuan}</Badge>
                      </div>
                    ))}
                    <div className="flex items-center justify-between pt-1">
                      <span className="text-[11px] text-[#3f5c75]">Status serah</span>
                      <Badge tone={detail.prescription.status_serah === "Diserahkan" ? "green" : "amber"}>
                        {detail.prescription.status_serah}
                      </Badge>
                    </div>
                  </div>
                ) : (
                  <EmptyState title="Tidak ada resep" icon={<Pill size={24} />} />
                )}
              </SectionCard>

              <SectionCard title="Rujukan" subtitle="Surat rujukan rumah sakit terkait kunjungan ini.">
                {detail.referral ? (
                  <div className="space-y-2 text-xs text-[#3f5c75]">
                    <p className="font-semibold text-[#0b2d4d]">{detail.referral.no_rujukan}</p>
                    <p>{detail.referral.nama_rs_tujuan} · {detail.referral.poli_tujuan}</p>
                    <p>{formatDate(detail.referral.tgl_rujukan)} s.d. {formatDate(detail.referral.masa_berlaku)}</p>
                    <p className="text-[#3f5c75]">{detail.referral.alasan_rujukan}</p>
                    <Link href="/rujukan" className="inline-flex items-center gap-1.5 pt-1 font-semibold text-[#1668a8]">
                      <Send size={13} /> Buka daftar rujukan
                    </Link>
                  </div>
                ) : (
                  <EmptyState title="Tidak ada rujukan" icon={<FileText size={24} />} />
                )}
              </SectionCard>
            </>
          )}
        </div>

        <div className="space-y-5">
          <Card className="p-5">
            <div className="flex items-center gap-3">
              <span className="grid h-11 w-11 place-items-center rounded-2xl bg-[#e6f0fa] text-[#0b4d80]">
                <UserRound size={20} />
              </span>
              <div>
                <p className="text-sm font-bold text-[#0b2d4d]">{visit.nama_peserta}</p>
                <p className="text-[10px] text-[#4a6478]">{visit.no_kartu_bpjs}</p>
              </div>
            </div>
            <div className="mt-4 space-y-2.5 text-xs">
              {[
                ["Status", visit.status_kepesertaan],
                ["Kelas", `Kelas ${visit.kelas_rawat}`],
                ["Faskes", visit.nama_faskes],
                ["Dokter", visit.nama_dokter]
              ].map(([label, value]) => (
                <div key={label} className="flex items-center justify-between gap-3">
                  <span className="text-[#4a6478]">{label}</span>
                  <span className="text-right font-semibold text-[#0b2d4d]">{value}</span>
                </div>
              ))}
            </div>
            <div className="mt-4 flex items-start gap-2 rounded-xl bg-[#f0f5fb] px-3.5 py-2.5 text-[10px] leading-relaxed text-[#3f5c75]">
              <ShieldCheck size={14} className="mt-0.5 shrink-0 text-[#1668a8]" />
              Status biaya dihitung dari kepesertaan, faskes terdaftar, dan jenis pelayanan.
            </div>
          </Card>

          <Card className="p-5">
            <p className="text-xs font-bold text-[#0b2d4d]">Ringkasan</p>
            <div className="mt-3 space-y-3">
              <div className="flex items-center justify-between">
                <span className="text-[11px] text-[#3f5c75]">Diagnosis</span>
                <span className="text-sm font-bold text-[#0a2f52]">{detail.diagnoses.length}</span>
              </div>
              <div className="flex items-center justify-between">
                <span className="text-[11px] text-[#3f5c75]">Item resep</span>
                <span className="text-sm font-bold text-[#0a2f52]">
                  {detail.prescription?.items?.length ?? 0}
                </span>
              </div>
              <div className="flex items-center justify-between">
                <span className="text-[11px] text-[#3f5c75]">Rujukan</span>
                <span className="text-sm font-bold text-[#0a2f52]">
                  {detail.referral ? 1 : 0}
                </span>
              </div>
            </div>
            <div className="mt-4 rounded-xl bg-[#f7fafd] px-3.5 py-2.5">
              <p className="text-[10px] tracking-[0.02em] text-[#4a6478]">Tindak lanjut</p>
              <p className="mt-0.5 text-xs font-semibold text-[#0b2d4d]">{visit.tindak_lanjut}</p>
            </div>
          </Card>

          <Card className="p-5">
            <p className="text-xs font-bold text-[#0b2d4d]">Alur berikutnya</p>
            <div className="mt-3 space-y-2.5">
              {[
                { label: "Serah terima obat", href: "/apotek", icon: Pill },
                { label: "Cetak surat rujukan", href: "/rujukan", icon: Send },
                { label: "Kembali ke kunjungan", href: "/kunjungan", icon: ClipboardList }
              ].map((row) => (
                <Link
                  key={row.href}
                  href={row.href}
                  className="flex items-center gap-2.5 rounded-xl bg-[#f7fafd] px-3.5 py-2.5 text-[11px] font-semibold text-[#3f5c75] transition hover:bg-[#eaf1f9] hover:text-[#0b4d80]"
                >
                  <row.icon size={14} className="text-[#1668a8]" />
                  {row.label}
                </Link>
              ))}
            </div>
          </Card>
        </div>
      </div>
    </div>
  );
}
