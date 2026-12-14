"use client";

import { useEffect, useMemo, useState } from "react";
import Link from "next/link";
import {
  CalendarPlus,
  ClipboardList,
  Loader2,
  Search,
  ShieldCheck,
  Stethoscope,
  X
} from "lucide-react";
import { apiGet, apiSend } from "@/lib/api";
import { tentukanStatusBiaya, type JenisPelayanan } from "@/lib/bpjsRules";
import { formatDateTime } from "@/lib/format";
import type { Options, VisitRow } from "@/lib/types";
import {
  Badge,
  BiayaBadge,
  Card,
  EmptyState,
  FieldLabel,
  Spinner,
  buttonGhost,
  buttonPrimary,
  cn,
  inputClass
} from "./ui";

function nowLocalInput(): string {
  const now = new Date();
  const offset = now.getTimezoneOffset();
  const local = new Date(now.getTime() - offset * 60_000);
  return local.toISOString().slice(0, 16);
}

const EMPTY_OPTIONS: Options = {
  faskes: [],
  dokter: [],
  icd10: [],
  obat: [],
  peserta: []
};

export function KunjunganManager({
  role
}: {
  role: string;
}) {
  const canCreate = role === "superadmin" || role === "admin_faskes";
  const canExam = role === "superadmin" || role === "dokter";

  const [rows, setRows] = useState<VisitRow[]>([]);
  const [options, setOptions] = useState<Options>(EMPTY_OPTIONS);
  const [loading, setLoading] = useState(true);
  const [query, setQuery] = useState("");
  const [search, setSearch] = useState("");
  const [error, setError] = useState("");
  const [notice, setNotice] = useState("");
  const [open, setOpen] = useState(false);
  const [saving, setSaving] = useState(false);
  const [formError, setFormError] = useState("");
  const [form, setForm] = useState({
    no_kartu_bpjs: "",
    id_dokter: "",
    tgl_kunjungan: nowLocalInput(),
    jenis_pelayanan: "Reguler" as JenisPelayanan,
    keluhan_utama: ""
  });

  async function load(q = search) {
    setLoading(true);
    setError("");
    try {
      const path = q ? `/api/kunjungan?q=${encodeURIComponent(q)}` : "/api/kunjungan";
      setRows(await apiGet<VisitRow[]>(path));
    } catch (err) {
      setError((err as Error).message);
    } finally {
      setLoading(false);
    }
  }

  useEffect(() => {
    void load("");
    apiGet<Options>("/api/options").then(setOptions).catch(() => undefined);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  useEffect(() => {
    if (!open) return;
    function onKeyDown(event: KeyboardEvent) {
      if (event.key === "Escape") {
        setOpen(false);
      }
    }
    window.addEventListener("keydown", onKeyDown);
    return () => window.removeEventListener("keydown", onKeyDown);
  }, [open]);

  const selectedPeserta = options.peserta.find(
    (item) => item.no_kartu_bpjs === form.no_kartu_bpjs
  );
  const selectedDokter = options.dokter.find(
    (item) => String(item.id_dokter) === form.id_dokter
  );

  const preview = useMemo(() => {
    if (!selectedPeserta || !selectedDokter) return null;
    return tentukanStatusBiaya({
      statusKepesertaan: selectedPeserta.status_kepesertaan,
      idFaskesTerdaftar:
        selectedPeserta.id_faskes_terdaftar === null
          ? null
          : Number(selectedPeserta.id_faskes_terdaftar),
      idFaskesPelayanan: Number(selectedDokter.id_faskes),
      jenisPelayanan: form.jenis_pelayanan
    });
  }, [selectedPeserta, selectedDokter, form.jenis_pelayanan]);

  function openCreate() {
    setForm({
      no_kartu_bpjs: options.peserta[0]?.no_kartu_bpjs ?? "",
      id_dokter: options.dokter[0] ? String(options.dokter[0].id_dokter) : "",
      tgl_kunjungan: nowLocalInput(),
      jenis_pelayanan: "Reguler",
      keluhan_utama: ""
    });
    setFormError("");
    setOpen(true);
  }

  async function submit(event: React.FormEvent) {
    event.preventDefault();
    setSaving(true);
    setFormError("");
    try {
      const created = await apiSend<VisitRow>("/api/kunjungan", "POST", form);
      setOpen(false);
      setNotice(
        `Kunjungan ${created?.nama_peserta ?? ""} tersimpan · status ${created?.status_biaya ?? ""}.`
      );
      await load();
    } catch (err) {
      setFormError((err as Error).message);
    } finally {
      setSaving(false);
    }
  }

  const stats = useMemo(() => {
    const gratis = rows.filter((row) => row.status_biaya === "Gratis BPJS").length;
    const darurat = rows.filter((row) => row.jenis_pelayanan === "Darurat").length;
    const rujuk = rows.filter((row) => row.tindak_lanjut === "Rujuk RS").length;
    return { gratis, darurat, rujuk };
  }, [rows]);

  return (
    <div className="space-y-5">
      <div className="flex flex-wrap items-end justify-between gap-4">
        <div>
          <p className="text-xs font-semibold text-[#0b4d80]">
            Layanan
          </p>
          <h1 className="mt-1 text-2xl font-bold tracking-tight text-[#0a2f52] sm:text-3xl">
            Kunjungan Berobat
          </h1>
          <p className="mt-1.5 max-w-2xl text-sm text-[#3f5c75]">
            Registrasi peserta, penentuan status biaya otomatis, lalu lanjutkan ke
            pemeriksaan dokter.
          </p>
        </div>
        {canCreate ? (
          <button type="button" onClick={openCreate} className={buttonPrimary}>
            <CalendarPlus size={16} aria-hidden="true" />
            Kunjungan Baru
          </button>
        ) : (
          <Badge tone="slate">Registrasi oleh Admin Faskes</Badge>
        )}
      </div>

      {notice ? (
        <div role="status" className="rounded-xl border border-[#a7e3c6] bg-[#ecfdf5] px-4 py-3 text-sm font-medium text-[#0b6b43]">
          {notice}
        </div>
      ) : null}
      {error ? (
        <div role="alert" className="rounded-xl border border-[#e39d97] bg-[#fff5f5] px-4 py-3 text-sm font-medium text-[#b83227]">
          {error}
        </div>
      ) : null}

      <div className="grid gap-3 sm:grid-cols-3">
        {[
          { label: "Gratis BPJS", value: stats.gratis, tone: "text-[#0b6b43]" },
          { label: "Pelayanan Darurat", value: stats.darurat, tone: "text-[#b83227]" },
          { label: "Dirujuk ke RS", value: stats.rujuk, tone: "text-[#0a2f52]" }
        ].map((item) => (
          <Card key={item.label} className="flex items-center justify-between px-5 py-3.5">
            <span className="text-xs font-medium text-[#3f5c75]">{item.label}</span>
            <span className={cn("text-lg font-bold", item.tone)}>{item.value}</span>
          </Card>
        ))}
      </div>

      <Card className="overflow-hidden">
        <form
          onSubmit={(event) => {
            event.preventDefault();
            setSearch(query.trim());
            void load(query.trim());
          }}
          className="flex flex-wrap items-center gap-3 border-b border-[#e2edf7] px-5 py-4"
        >
          <div className="relative min-w-[200px] flex-1">
            <label htmlFor="search-kunjungan" className="sr-only">
              Cari nama peserta, nomor kartu, atau dokter
            </label>
            <Search size={16} aria-hidden="true" className="pointer-events-none absolute left-3.5 top-1/2 -translate-y-1/2 text-[#3f5c75]" />
            <input
              id="search-kunjungan"
              value={query}
              onChange={(event) => setQuery(event.target.value)}
              placeholder="Cari nama peserta, nomor kartu, atau dokter…"
              className={cn(inputClass, "pl-10")}
            />
          </div>
          <button type="submit" className={buttonGhost}>
            Cari
          </button>
          {search ? (
            <button
              type="button"
              onClick={() => {
                setQuery("");
                setSearch("");
                void load("");
              }}
              className={buttonGhost}
            >
              <X size={14} aria-hidden="true" /> Reset
            </button>
          ) : null}
          <span className="ml-auto text-xs text-[#3f5c75]">{rows.length} kunjungan</span>
        </form>

        {loading ? (
          <div className="p-6">
            <Spinner />
          </div>
        ) : rows.length ? (
          <>
            <div className="hidden overflow-x-auto xl:block">
              <table className="w-full min-w-[900px] text-left">
                <thead>
                  <tr className="border-b border-[#e2edf7] bg-[#f7fafd] text-xs text-[#3f5c75]">
                    <th className="px-5 py-3 font-semibold">Peserta</th>
                    <th className="px-4 py-3 font-semibold">Dokter / Faskes</th>
                    <th className="px-4 py-3 font-semibold">Waktu</th>
                    <th className="px-4 py-3 font-semibold">Layanan</th>
                    <th className="px-4 py-3 font-semibold">Biaya</th>
                    <th className="px-4 py-3 font-semibold">Rekam Medis</th>
                    <th className="px-5 py-3 text-right font-semibold">Aksi</th>
                  </tr>
                </thead>
                <tbody>
                  {rows.map((row) => (
                    <tr key={row.id_kunjungan} className="border-b border-[#edf3fa] transition last:border-0 hover:bg-[#f8fbfe]">
                      <td className="px-5 py-3.5">
                        <p className="text-xs font-semibold text-[#0b2d4d]">{row.nama_peserta}</p>
                        <p className="font-mono text-xs text-[#3f5c75]">{row.no_kartu_bpjs}</p>
                      </td>
                      <td className="px-4 py-3.5">
                        <p className="text-xs font-medium text-[#0b2d4d]">{row.nama_dokter}</p>
                        <p className="text-xs text-[#3f5c75]">{row.nama_faskes}</p>
                      </td>
                      <td className="px-4 py-3.5 text-xs text-[#3f5c75]">
                        {formatDateTime(row.tgl_kunjungan)}
                      </td>
                      <td className="px-4 py-3.5">
                        {row.jenis_pelayanan === "Darurat" ? (
                          <Badge tone="rose">Darurat</Badge>
                        ) : (
                          <Badge tone="teal">Reguler</Badge>
                        )}
                      </td>
                      <td className="px-4 py-3.5">
                        <BiayaBadge value={row.status_biaya} />
                      </td>
                      <td className="px-4 py-3.5">
                        <div className="flex flex-wrap gap-1">
                          <Badge tone="slate">{row.total_diagnosis} diagnosis</Badge>
                          {Number(row.total_rujukan) > 0 ? <Badge tone="deep">Rujuk</Badge> : null}
                        </div>
                      </td>
                      <td className="px-5 py-3.5">
                        <div className="flex justify-end">
                          <Link
                            href={`/kunjungan/${row.id_kunjungan}`}
                            className="inline-flex min-h-[44px] items-center gap-1.5 rounded-lg border border-[#cfe0ef] bg-[#eaf1f9] px-3.5 py-2 text-xs font-semibold text-[#0b4d80] transition hover:border-[#0b4d80] hover:bg-[#dcebf9]"
                          >
                            <Stethoscope size={14} aria-hidden="true" />
                            {canExam ? "Periksa" : "Detail"}
                          </Link>
                        </div>
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>

            <div className="grid gap-3 p-4 xl:hidden">
              {rows.map((row) => (
                <div
                  key={row.id_kunjungan}
                  className="rounded-xl border border-[#cfe0ef] bg-white p-4"
                >
                  <div className="flex items-start justify-between gap-3">
                    <div>
                      <p className="text-sm font-bold text-[#0b2d4d]">{row.nama_peserta}</p>
                      <p className="font-mono text-xs text-[#3f5c75]">
                        {row.no_kartu_bpjs} · Kelas {row.kelas_rawat}
                      </p>
                    </div>
                    <BiayaBadge value={row.status_biaya} />
                  </div>

                  <div className="mt-3 grid grid-cols-2 gap-2 text-xs">
                    <div>
                      <p className="text-xs text-[#4a6478]">Dokter</p>
                      <p className="font-semibold text-[#0b2d4d]">{row.nama_dokter}</p>
                    </div>
                    <div>
                      <p className="text-xs text-[#4a6478]">Waktu</p>
                      <p className="text-[#3f5c75]">{formatDateTime(row.tgl_kunjungan)}</p>
                    </div>
                    <div>
                      <p className="text-xs text-[#4a6478]">Faskes</p>
                      <p className="text-[#3f5c75]">{row.nama_faskes}</p>
                    </div>
                    <div>
                      <p className="text-xs text-[#4a6478]">Layanan</p>
                      {row.jenis_pelayanan === "Darurat" ? (
                        <Badge tone="rose">Darurat</Badge>
                      ) : (
                        <Badge tone="teal">Reguler</Badge>
                      )}
                    </div>
                  </div>

                  <div className="mt-3 flex flex-wrap items-center justify-between gap-2 border-t border-[#e2edf7] pt-3">
                    <div className="flex flex-wrap gap-1">
                      <Badge tone="slate">{row.total_diagnosis} diagnosis</Badge>
                      {Number(row.total_rujukan) > 0 ? <Badge tone="deep">Rujuk</Badge> : null}
                    </div>
                    <Link
                      href={`/kunjungan/${row.id_kunjungan}`}
                      className="inline-flex min-h-[44px] items-center gap-1.5 rounded-lg bg-[#1668a8] px-4 py-2 text-xs font-semibold text-white transition hover:bg-[#0b4d80]"
                    >
                      <Stethoscope size={14} aria-hidden="true" />
                      {canExam ? "Periksa" : "Detail"}
                    </Link>
                  </div>
                </div>
              ))}
            </div>
          </>
        ) : (
          <div className="p-6">
            <EmptyState
              title={search ? "Kunjungan tidak ditemukan" : "Belum ada kunjungan"}
              description={
                canCreate
                  ? "Buat kunjungan baru untuk memulai alur pelayanan."
                  : "Kunjungan akan muncul setelah admin faskes melakukan registrasi."
              }
              icon={<ClipboardList size={26} />}
            />
          </div>
        )}
      </Card>

      {open ? (
        <div
          role="dialog"
          aria-modal="true"
          aria-labelledby="kunjungan-modal-title"
          className="fixed inset-0 z-50 flex items-start justify-center overflow-y-auto bg-[#0a2f52]/50 p-4 sm:items-center"
        >
          <div className="my-auto w-full max-w-2xl rounded-2xl border border-[#cfe0ef] bg-white p-6 shadow-xl">
            <div className="flex items-start justify-between gap-4">
              <div>
                <h2 id="kunjungan-modal-title" className="text-lg font-bold text-[#0b2d4d]">
                  Registrasi Kunjungan
                </h2>
                <p className="mt-1 text-xs text-[#3f5c75]">
                  Status biaya dihitung otomatis saat data disimpan.
                </p>
              </div>
              <button
                type="button"
                onClick={() => setOpen(false)}
                className="grid h-11 w-11 place-items-center rounded-lg text-[#3f5c75] transition hover:bg-[#f0f5fb] hover:text-[#0b4d80]"
                aria-label="Tutup dialog"
              >
                <X size={18} aria-hidden="true" />
              </button>
            </div>

            {formError ? (
              <div role="alert" className="mt-4 rounded-lg border border-[#e39d97] bg-[#fff5f5] px-3.5 py-2.5 text-xs font-medium text-[#b83227]">
                {formError}
              </div>
            ) : null}

            <form onSubmit={submit} className="mt-5 space-y-4">
              <div>
                <FieldLabel htmlFor="kunjungan-peserta" required>Peserta BPJS</FieldLabel>
                <select
                  id="kunjungan-peserta"
                  value={form.no_kartu_bpjs}
                  required
                  onChange={(event) =>
                    setForm((prev) => ({ ...prev, no_kartu_bpjs: event.target.value }))
                  }
                  className={inputClass}
                >
                  <option value="">Pilih peserta…</option>
                  {options.peserta.map((peserta) => (
                    <option key={peserta.no_kartu_bpjs} value={peserta.no_kartu_bpjs}>
                      {peserta.nama_peserta} · {peserta.status_kepesertaan} ·{" "}
                      {peserta.nama_faskes ?? "Belum terdaftar"}
                    </option>
                  ))}
                </select>
                {selectedPeserta ? (
                  <p className="mt-1.5 text-xs text-[#3f5c75]">
                    NIK: {selectedPeserta.nik} · Faskes terdaftar:{" "}
                    {selectedPeserta.nama_faskes ?? "Belum terdaftar"} · Kelas{" "}
                    {selectedPeserta.kelas_rawat}
                  </p>
                ) : null}
              </div>

              <div className="grid gap-4 sm:grid-cols-2">
                <div>
                  <FieldLabel htmlFor="kunjungan-dokter" required>Dokter pemeriksa</FieldLabel>
                  <select
                    id="kunjungan-dokter"
                    value={form.id_dokter}
                    required
                    onChange={(event) =>
                      setForm((prev) => ({ ...prev, id_dokter: event.target.value }))
                    }
                    className={inputClass}
                  >
                    <option value="">Pilih dokter…</option>
                    {options.dokter.map((dokter) => (
                      <option key={dokter.id_dokter} value={dokter.id_dokter}>
                        {dokter.nama_dokter} · {dokter.spesialisasi}
                      </option>
                    ))}
                  </select>
                  {selectedDokter ? (
                    <p className="mt-1.5 text-xs text-[#3f5c75]">
                      NIP: {selectedDokter.nip} · Bertugas di {selectedDokter.nama_faskes}
                    </p>
                  ) : null}
                </div>

                <div>
                  <FieldLabel htmlFor="kunjungan-jenis" required>Jenis pelayanan</FieldLabel>
                  <select
                    id="kunjungan-jenis"
                    value={form.jenis_pelayanan}
                    onChange={(event) =>
                      setForm((prev) => ({
                        ...prev,
                        jenis_pelayanan: event.target.value as JenisPelayanan
                      }))
                    }
                    className={inputClass}
                  >
                    <option value="Reguler">Reguler</option>
                    <option value="Darurat">Darurat</option>
                  </select>
                </div>
              </div>

              <div>
                <FieldLabel htmlFor="kunjungan-tgl" required>Tanggal &amp; jam kunjungan</FieldLabel>
                <input
                  id="kunjungan-tgl"
                  type="datetime-local"
                  value={form.tgl_kunjungan}
                  required
                  onChange={(event) =>
                    setForm((prev) => ({ ...prev, tgl_kunjungan: event.target.value }))
                  }
                  className={inputClass}
                />
              </div>

              <div>
                <FieldLabel htmlFor="kunjungan-keluhan" required>Keluhan utama</FieldLabel>
                <textarea
                  id="kunjungan-keluhan"
                  value={form.keluhan_utama}
                  required
                  rows={3}
                  placeholder="Contoh: Demam dan batuk sejak tiga hari…"
                  onChange={(event) =>
                    setForm((prev) => ({ ...prev, keluhan_utama: event.target.value }))
                  }
                  className={inputClass}
                />
              </div>

              {preview ? (
                <div className="flex items-start gap-3 rounded-xl border border-[#cfe0ef] bg-[#f2f7fc] px-4 py-3">
                  <ShieldCheck size={18} aria-hidden="true" className="mt-0.5 shrink-0 text-[#1668a8]" />
                  <div>
                    <p className="text-xs font-semibold text-[#0b2d4d]">
                      Perkiraan status biaya:{" "}
                      <span className={preview === "Gratis BPJS" ? "text-[#0b6b43]" : "text-[#92400e]"}>
                        {preview}
                      </span>
                    </p>
                    <p className="mt-0.5 text-xs text-[#3f5c75]">
                      Aktif di faskes terdaftar atau darurat = Gratis BPJS.
                    </p>
                  </div>
                </div>
              ) : null}

              <div className="flex flex-wrap items-center justify-end gap-2 pt-1">
                <button type="button" onClick={() => setOpen(false)} className={buttonGhost}>
                  Batal
                </button>
                <button type="submit" disabled={saving} className={buttonPrimary}>
                  {saving ? <Loader2 size={16} aria-hidden="true" className="animate-spin" /> : null}
                  Simpan Kunjungan
                </button>
              </div>
            </form>
          </div>
        </div>
      ) : null}
    </div>
  );
}
