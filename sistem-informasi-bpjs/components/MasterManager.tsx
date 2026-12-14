"use client";

import { useEffect, useMemo, useState } from "react";
import {
  Loader2,
  Pencil,
  Plus,
  Search,
  Trash2,
  X
} from "lucide-react";
import { apiGet, apiSend } from "@/lib/api";
import { formatDate } from "@/lib/format";
import {
  getMasterConfig,
  type MasterFieldConfig,
  type MasterUiConfig
} from "@/lib/master-ui";
import type { MasterEntityKey } from "@/lib/master";
import type { Options } from "@/lib/types";
import {
  Badge,
  Card,
  EmptyState,
  FieldLabel,
  Spinner,
  buttonDanger,
  buttonGhost,
  buttonPrimary,
  cn,
  inputClass
} from "./ui";

type Row = Record<string, unknown>;

const EMPTY_OPTIONS: Options = {
  faskes: [],
  dokter: [],
  icd10: [],
  obat: [],
  peserta: []
};

function defaultValue(field: MasterFieldConfig): string {
  if (field.type === "number") return "";
  if (field.type === "date") return "";
  if (field.type === "select" && field.options?.length) return field.options[0].value;
  return "";
}

function initialForm(config: MasterUiConfig, row: Row | null): Record<string, string> {
  const values: Record<string, string> = {};
  for (const field of config.fields) {
    if (row && row[field.key] !== undefined && row[field.key] !== null) {
      values[field.key] = String(row[field.key]);
    } else {
      values[field.key] = defaultValue(field);
    }
  }
  return values;
}

export function MasterManager({
  entity,
  canWrite
}: {
  entity: MasterEntityKey;
  canWrite: boolean;
}) {
  const config = getMasterConfig(entity);

  const [rows, setRows] = useState<Row[]>([]);
  const [loading, setLoading] = useState(true);
  const [query, setQuery] = useState("");
  const [search, setSearch] = useState("");
  const [error, setError] = useState("");
  const [notice, setNotice] = useState("");
  const [options, setOptions] = useState<Options>(EMPTY_OPTIONS);
  const [modalOpen, setModalOpen] = useState(false);
  const [editing, setEditing] = useState<Row | null>(null);
  const [form, setForm] = useState<Record<string, string>>(() =>
    initialForm(config, null)
  );
  const [saving, setSaving] = useState(false);
  const [formError, setFormError] = useState("");

  const needsOptions = useMemo(
    () => config.fields.some((field) => field.optionsFrom),
    [config]
  );

  async function load(q = search) {
    setLoading(true);
    setError("");
    try {
      const path = q
        ? `/api/master/${entity}?q=${encodeURIComponent(q)}`
        : `/api/master/${entity}`;
      setRows(await apiGet<Row[]>(path));
    } catch (err) {
      setError((err as Error).message);
    } finally {
      setLoading(false);
    }
  }

  useEffect(() => {
    void load("");
    if (needsOptions) {
      apiGet<Options>("/api/options").then(setOptions).catch(() => undefined);
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [entity]);

  useEffect(() => {
    if (!modalOpen) return;
    function onKeyDown(event: KeyboardEvent) {
      if (event.key === "Escape") {
        setModalOpen(false);
      }
    }
    window.addEventListener("keydown", onKeyDown);
    return () => window.removeEventListener("keydown", onKeyDown);
  }, [modalOpen]);

  function openCreate() {
    setEditing(null);
    setForm(initialForm(config, null));
    setFormError("");
    setModalOpen(true);
  }

  function openEdit(row: Row) {
    setEditing(row);
    setForm(initialForm(config, row));
    setFormError("");
    setModalOpen(true);
  }

  async function submit(event: React.FormEvent) {
    event.preventDefault();
    setSaving(true);
    setFormError("");
    try {
      const payload: Record<string, unknown> = {};
      for (const field of config.fields) {
        payload[field.key] = form[field.key] ?? "";
      }

      if (editing) {
        await apiSend(`/api/master/${entity}/${encodeURIComponent(String(editing[config.pk]))}`, "PATCH", payload);
        setNotice(`Data ${config.singular} berhasil diperbarui.`);
      } else {
        await apiSend(`/api/master/${entity}`, "POST", payload);
        setNotice(`Data ${config.singular} berhasil ditambahkan.`);
      }
      setModalOpen(false);
      await load();
    } catch (err) {
      setFormError((err as Error).message);
    } finally {
      setSaving(false);
    }
  }

  async function remove(row: Row) {
    const key = String(row[config.pk]);
    if (!window.confirm(`Hapus ${config.singular} "${key}"? Tindakan ini tidak dapat dibatalkan.`)) {
      return;
    }
    setNotice("");
    try {
      await apiSend(`/api/master/${entity}/${encodeURIComponent(key)}`, "DELETE");
      setNotice(`Data ${config.singular} berhasil dihapus.`);
      await load();
    } catch (err) {
      setError((err as Error).message);
    }
  }

  function fieldOptions(field: MasterFieldConfig) {
    if (field.optionsFrom === "faskes") {
      return options.faskes.map((faskes) => ({
        value: String(faskes.id_faskes),
        label: `${faskes.nama_faskes} · ${faskes.kota_kabupaten}`
      }));
    }
    return field.options ?? [];
  }

  function renderCell(row: Row, column: MasterUiConfig["columns"][number]) {
    const value = row[column.key];
    if (column.format === "badge" && column.badgeMap) {
      const mapped = column.badgeMap[String(value)];
      if (mapped) {
        return (
          <span
            className={cn(
              "inline-flex rounded-md px-2.5 py-1 text-xs font-medium ring-1 ring-inset",
              mapped.className
            )}
          >
            {mapped.label}
          </span>
        );
      }
      return <span className="text-xs text-[#3f5c75]">{String(value ?? "-")}</span>;
    }
    if (column.format === "date") {
      return <span className="text-xs text-[#3f5c75]">{formatDate(String(value ?? ""))}</span>;
    }
    if (column.format === "number") {
      return (
        <span className="text-xs font-semibold text-[#0b2d4d]">
          {Number(value ?? 0).toLocaleString("id-ID")}
        </span>
      );
    }
    if (column.key === config.pk) {
      return <span className="text-xs font-semibold text-[#0b4d80]">{String(value ?? "-")}</span>;
    }
    if (column.key === "nama_faskes" || column.key === "nama_peserta" || column.key === "nama_dokter") {
      return <span className="text-xs font-semibold text-[#0b2d4d]">{String(value ?? "Belum terdaftar")}</span>;
    }
    return <span className="text-xs text-[#3f5c75]">{String(value ?? "-")}</span>;
  }

  return (
    <div className="space-y-5">
      <div className="flex flex-wrap items-end justify-between gap-4">
        <div>
          <p className="text-xs font-semibold text-[#0b4d80]">
            Data Master
          </p>
          <h1 className="mt-1 text-2xl font-bold tracking-tight text-[#0a2f52] sm:text-3xl">
            {config.title}
          </h1>
          <p className="mt-1.5 max-w-2xl text-sm text-[#3f5c75]">{config.subtitle}</p>
        </div>
        {canWrite ? (
          <button type="button" onClick={openCreate} className={buttonPrimary}>
            <Plus size={16} aria-hidden="true" />
            Tambah {config.singular}
          </button>
        ) : (
          <Badge tone="slate">Hanya baca</Badge>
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
            <label htmlFor={`search-${entity}`} className="sr-only">
              {config.searchPlaceholder}
            </label>
            <Search size={16} aria-hidden="true" className="pointer-events-none absolute left-3.5 top-1/2 -translate-y-1/2 text-[#3f5c75]" />
            <input
              id={`search-${entity}`}
              value={query}
              onChange={(event) => setQuery(event.target.value)}
              placeholder={config.searchPlaceholder}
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
          <span className="ml-auto text-xs text-[#3f5c75]">
            {rows.length} data ditampilkan
          </span>
        </form>

        {loading ? (
          <div className="p-6">
            <Spinner />
          </div>
        ) : rows.length ? (
          <>
            <div className="hidden overflow-x-auto xl:block">
              <table className="w-full min-w-[760px] text-left">
                <thead>
                  <tr className="border-b border-[#e2edf7] bg-[#f7fafd] text-xs text-[#3f5c75]">
                    {config.columns.map((column) => (
                      <th key={column.key} className="px-5 py-3 font-semibold">
                        {column.label}
                      </th>
                    ))}
                    {canWrite ? <th className="px-5 py-3 text-right font-semibold">Aksi</th> : null}
                  </tr>
                </thead>
                <tbody>
                  {rows.map((row) => (
                    <tr
                      key={String(row[config.pk])}
                      className="border-b border-[#edf3fa] transition last:border-0 hover:bg-[#f8fbfe]"
                    >
                      {config.columns.map((column) => (
                        <td key={column.key} className="px-5 py-3.5">
                          {renderCell(row, column)}
                        </td>
                      ))}
                      {canWrite ? (
                        <td className="px-5 py-3.5">
                          <div className="flex items-center justify-end gap-2">
                            <button
                              type="button"
                              onClick={() => openEdit(row)}
                              className="grid h-11 w-11 place-items-center rounded-lg border border-[#cfe0ef] bg-[#eaf1f9] text-[#0b4d80] transition hover:border-[#0b4d80] hover:bg-[#dcebf9] active:bg-[#cedeef]"
                              aria-label={`Ubah data ${String(row[config.pk])}`}
                            >
                              <Pencil size={15} aria-hidden="true" />
                            </button>
                            <button
                              type="button"
                              onClick={() => void remove(row)}
                              className={cn(buttonDanger, "h-11 w-11 px-0")}
                              aria-label={`Hapus data ${String(row[config.pk])}`}
                            >
                              <Trash2 size={15} aria-hidden="true" />
                            </button>
                          </div>
                        </td>
                      ) : null}
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>

            <div className="space-y-3 p-4 xl:hidden">
              {rows.map((row) => {
                const [primary, secondary, ...rest] = config.columns;
                return (
                  <div
                    key={String(row[config.pk])}
                    className="rounded-xl border border-[#cfe0ef] bg-white p-4"
                  >
                    <div className="flex items-start justify-between gap-3">
                      <div className="min-w-0">
                        {primary ? (
                          <div>
                            <p className="text-xs font-medium text-[#4a6478]">
                              {primary.label}
                            </p>
                            <div className="mt-0.5">{renderCell(row, primary)}</div>
                          </div>
                        ) : null}
                        {secondary ? (
                          <div className="mt-2">
                            <p className="text-xs font-medium text-[#4a6478]">
                              {secondary.label}
                            </p>
                            <div className="mt-0.5">{renderCell(row, secondary)}</div>
                          </div>
                        ) : null}
                      </div>
                      {canWrite ? (
                        <div className="flex shrink-0 items-center gap-2">
                          <button
                            type="button"
                            onClick={() => openEdit(row)}
                            className="grid h-11 w-11 place-items-center rounded-lg border border-[#cfe0ef] bg-[#eaf1f9] text-[#0b4d80] transition hover:border-[#0b4d80] hover:bg-[#dcebf9]"
                            aria-label={`Ubah data ${String(row[config.pk])}`}
                          >
                            <Pencil size={15} aria-hidden="true" />
                          </button>
                          <button
                            type="button"
                            onClick={() => void remove(row)}
                            className={cn(buttonDanger, "h-11 w-11 px-0")}
                            aria-label={`Hapus data ${String(row[config.pk])}`}
                          >
                            <Trash2 size={15} aria-hidden="true" />
                          </button>
                        </div>
                      ) : null}
                    </div>
                    {rest.length ? (
                      <div className="mt-3 grid grid-cols-2 gap-3 border-t border-[#e2edf7] pt-3">
                        {rest.map((column) => (
                          <div key={column.key}>
                            <p className="text-xs font-medium text-[#4a6478]">
                              {column.label}
                            </p>
                            <div className="mt-0.5">{renderCell(row, column)}</div>
                          </div>
                        ))}
                      </div>
                    ) : null}
                  </div>
                );
              })}
            </div>
          </>
        ) : (
          <div className="p-6">
            <EmptyState
              title={search ? "Data tidak ditemukan" : `Belum ada data ${config.singular}`}
              description={
                search
                  ? "Coba kata kunci lain atau reset pencarian."
                  : "Tambahkan data baru untuk mulai mengisi master."
              }
              icon={<Search size={26} />}
            />
          </div>
        )}
      </Card>

      {modalOpen ? (
        <div
          role="dialog"
          aria-modal="true"
          aria-labelledby="master-modal-title"
          className="fixed inset-0 z-50 flex items-start justify-center overflow-y-auto bg-[#0a2f52]/50 p-4 sm:items-center"
        >
          <div className="my-auto w-full max-w-2xl rounded-2xl border border-[#cfe0ef] bg-white p-6 shadow-xl">
            <div className="flex items-start justify-between gap-4">
              <div>
                <h2 id="master-modal-title" className="text-lg font-bold text-[#0b2d4d]">
                  {editing ? `Ubah ${config.singular}` : `Tambah ${config.singular}`}
                </h2>
                <p className="mt-1 text-xs text-[#3f5c75]">
                  Kolom bertanda bintang (*) wajib diisi.
                </p>
              </div>
              <button
                type="button"
                onClick={() => setModalOpen(false)}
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

            <form onSubmit={submit} className="mt-5">
              <div className="grid gap-4 sm:grid-cols-2">
                {config.fields.map((field) => {
                  const locked = Boolean(
                    editing && (field.immutable || field.key === config.pk)
                  );
                  const list = fieldOptions(field);
                  const isWide = field.type === "textarea";
                  const inputId = `master-${entity}-${field.key}`;

                  return (
                    <div key={field.key} className={isWide ? "sm:col-span-2" : undefined}>
                      <FieldLabel htmlFor={inputId} required={field.required && !locked}>
                        {field.label}
                      </FieldLabel>
                      {field.type === "select" ? (
                        <select
                          id={inputId}
                          value={form[field.key] ?? ""}
                          disabled={locked}
                          required={field.required}
                          onChange={(event) =>
                            setForm((prev) => ({ ...prev, [field.key]: event.target.value }))
                          }
                          className={cn(inputClass, locked && "bg-[#f2f7fc] text-[#3f5c75]")}
                        >
                          <option value="">Pilih…</option>
                          {list.map((option) => (
                            <option key={option.value} value={option.value}>
                              {option.label}
                            </option>
                          ))}
                        </select>
                      ) : field.type === "textarea" ? (
                        <textarea
                          id={inputId}
                          value={form[field.key] ?? ""}
                          required={field.required}
                          rows={3}
                          placeholder={field.placeholder}
                          onChange={(event) =>
                            setForm((prev) => ({ ...prev, [field.key]: event.target.value }))
                          }
                          className={inputClass}
                        />
                      ) : (
                        <input
                          id={inputId}
                          type={field.type === "date" ? "date" : field.type === "number" ? "number" : "text"}
                          value={form[field.key] ?? ""}
                          disabled={locked}
                          required={field.required}
                          min={field.min}
                          max={field.max}
                          placeholder={field.placeholder}
                          onChange={(event) =>
                            setForm((prev) => ({ ...prev, [field.key]: event.target.value }))
                          }
                          className={cn(inputClass, locked && "bg-[#f2f7fc] text-[#3f5c75]")}
                        />
                      )}
                      {field.help ? (
                        <p className="mt-1 text-xs text-[#4a6478]">{field.help}</p>
                      ) : null}
                    </div>
                  );
                })}
              </div>

              <div className="mt-6 flex flex-wrap items-center justify-end gap-2">
                <button type="button" onClick={() => setModalOpen(false)} className={buttonGhost}>
                  Batal
                </button>
                <button type="submit" disabled={saving} className={buttonPrimary}>
                  {saving ? <Loader2 size={16} aria-hidden="true" className="animate-spin" /> : null}
                  {editing ? "Simpan Perubahan" : "Simpan Data"}
                </button>
              </div>
            </form>
          </div>
        </div>
      ) : null}
    </div>
  );
}
