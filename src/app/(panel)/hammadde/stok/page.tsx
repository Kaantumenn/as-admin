"use client";

import { useEffect, useState } from "react";
import { useRouter } from "next/navigation";
import { Button } from "@/components/ui/Button";
import { PageHeader } from "@/components/ui/PageHeader";
import { getDailyHammaddeler, postSeedStok } from "@/lib/api/hammadde";

type Material = {
  id: string;
  name: string;
  colorClass: string;
};

const MATERIALS: Material[] = [
  { id: "clinker", name: "Klinker", colorClass: "bg-[#4cc3f3]" },
  { id: "cimento", name: "Çimento", colorClass: "bg-[#3ab8e8]" },
  { id: "alci", name: "Alçı", colorClass: "bg-[#2ecc71]" },
  { id: "boksit", name: "Boksit", colorClass: "bg-[#f59e0b]" },
  { id: "trass", name: "Tras", colorClass: "bg-[#a855f7]" },
  { id: "steamcoal", name: "Steamcoal", colorClass: "bg-[#9ca3af]" },
  { id: "demirCevheri", name: "Demir Cevheri", colorClass: "bg-[#fb923c]" },
];

function toYyyyMmDd(d: Date) {
  // UTC bazlı, SSR/CSR zaman dilimi farkından etkilenmez
  return `${d.getUTCFullYear()}-${String(d.getUTCMonth() + 1).padStart(2, "0")}-${String(d.getUTCDate()).padStart(2, "0")}`;
}

function formatNumForInput(n: number) {
  if (!n) return "";
  return String(n);
}

function parseNum(value: string) {
  const trimmed = value.trim().replace(",", ".");
  if (!trimmed) return 0;
  const n = Number(trimmed);
  return Number.isFinite(n) ? n : 0;
}

export default function StokDuzenlePage() {
  const router = useRouter();
  const [selectedDate, setSelectedDate] = useState(toYyyyMmDd(new Date()));
  const [values, setValues] = useState<Record<string, string>>(
    () => Object.fromEntries(MATERIALS.map((m) => [m.id, ""])),
  );
  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [success, setSuccess] = useState(false);

  useEffect(() => {
    let cancelled = false;
    async function load() {
      setLoading(true);
      setError(null);
      setSuccess(false);
      try {
        const rows = await getDailyHammaddeler(selectedDate);
        if (cancelled) return;
        const next: Record<string, string> = {};
        for (const m of MATERIALS) {
          const row = Array.isArray(rows) ? rows.find((r) => r.key === m.id) : undefined;
          next[m.id] = formatNumForInput(row?.stokTon ?? 0);
        }
        setValues(next);
      } catch (err) {
        if (!cancelled) setError(err instanceof Error ? err.message : "Stok verisi yüklenemedi.");
      } finally {
        if (!cancelled) setLoading(false);
      }
    }
    load();
    return () => { cancelled = true; };
  }, [selectedDate]);

  function update(id: string, v: string) {
    setValues((prev) => ({ ...prev, [id]: v }));
  }

  async function handleSave() {
    setSaving(true);
    setError(null);
    setSuccess(false);
    try {
      const payload = Object.fromEntries(
        MATERIALS.map((m) => [m.id, parseNum(values[m.id] ?? "")]),
      );
      await postSeedStok(selectedDate, payload);
      setSuccess(true);
    } catch (err) {
      setError(err instanceof Error ? err.message : "Stok güncelleme başarısız.");
    } finally {
      setSaving(false);
    }
  }

  return (
    <div>
      <PageHeader
        title="Stok Düzenleme"
        description="Seçilen tarih için hammadde stoklarını manuel olarak güncelleyin."
        action={
          <Button variant="ghost" onClick={() => router.push("/hammadde")}>
            Listeye Dön
          </Button>
        }
      />

      {error && (
        <div className="mb-4 rounded-xl border border-red-500/30 bg-red-500/10 px-4 py-3 text-sm text-red-300">
          {error}
        </div>
      )}
      {success && (
        <div className="mb-4 rounded-xl border border-emerald-500/30 bg-emerald-500/10 px-4 py-3 text-sm text-emerald-300">
          Stoklar başarıyla güncellendi.
        </div>
      )}

      <div className="max-w-xl rounded-xl border border-border bg-surface/80 p-5 backdrop-blur-sm">
        <div className="flex items-end justify-between gap-4">
          <div>
            <p className="text-xs font-medium tracking-[0.22em] text-white/50">TARİH</p>
          </div>
          <input
            type="date"
            value={selectedDate}
            onChange={(e) => setSelectedDate(e.target.value)}
            className="rounded-xl border border-border bg-background/50 px-3 py-2 text-sm text-white outline-none focus:border-accent-light"
          />
        </div>

        <div className="mt-6 space-y-3">
          {MATERIALS.map((m) => (
            <div key={m.id} className="flex items-center gap-4">
              <div className="flex w-40 items-center gap-2.5">
                <div className={`h-3 w-3 rounded-full ${m.colorClass}`} />
                <span className="text-sm font-medium text-white">{m.name}</span>
              </div>
              <input
                type="text"
                inputMode="decimal"
                value={values[m.id] ?? ""}
                onChange={(e) => update(m.id, e.target.value)}
                onFocus={(e) => e.target.select()}
                className="flex-1 rounded-xl border border-border bg-background/50 px-3 py-2.5 text-sm text-white outline-none focus:border-accent-light"
                placeholder="ton"
              />
            </div>
          ))}
        </div>

        <div className="mt-6 flex gap-3">
          <Button onClick={handleSave} disabled={saving} className="flex-1">
            {saving ? "Kaydediliyor..." : "Stokları Güncelle"}
          </Button>
          <Button variant="ghost" onClick={() => router.push("/hammadde")}>
            İptal
          </Button>
        </div>
      </div>
    </div>
  );
}
