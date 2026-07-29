"use client";

import { Suspense, useEffect, useState } from "react";
import { useRouter, useSearchParams } from "next/navigation";
import { Button } from "@/components/ui/Button";
import { PageHeader } from "@/components/ui/PageHeader";
import {
  type DailyHammaddeRow,
  getDailyHammaddeler,
  postDailyGiris,
  postDailyHarc,
} from "@/lib/api/hammadde";

type Material = {
  id: string;
  name: string;
  colorClass: string;
};

const MATERIALS: Material[] = [
  { id: "clinker", name: "Klinker", colorClass: "bg-[#4cc3f3]" },
  { id: "cimento", name: "Çimento", colorClass: "bg-[#3ab8e8]" },
  { id: "alci", name: "Alçı", colorClass: "bg-[#2ecc71]" },
  { id: "demir", name: "Demir", colorClass: "bg-[#ff6b6b]" },
  { id: "boksit", name: "Boksit", colorClass: "bg-[#f59e0b]" },
  { id: "trass", name: "Tras", colorClass: "bg-[#a855f7]" },
  { id: "steamcoal", name: "Steamcoal", colorClass: "bg-[#9ca3af]" },
  { id: "demirCevheri", name: "Demir Cevheri", colorClass: "bg-[#fb923c]" },
];

function toYyyyMmDd(d: Date) {
  // UTC bazlı, SSR/CSR zaman dilimi farkından etkilenmez
  return `${d.getUTCFullYear()}-${String(d.getUTCMonth() + 1).padStart(2, "0")}-${String(d.getUTCDate()).padStart(2, "0")}`;
}

function formatDate(dateStr: string) {
  // YYYY-MM-DD -> DD.MM.YYYY (SSR/CSR deterministik)
  const [yyyy, mm, dd] = dateStr.split("-");
  if (!yyyy || !mm || !dd) return dateStr;
  return `${dd}.${mm}.${yyyy}`;
}

function formatTon(v: number) {
  if (!Number.isFinite(v)) return "—";
  const rounded = Math.round(v * 100) / 100;
  const sign = rounded < 0 ? "-" : "";
  const abs = Math.abs(rounded);

  const [intPart, fracPart] = abs.toFixed(2).split(".");
  const intWithSep = intPart.replace(/\B(?=(\d{3})+(?!\d))/g, ".");
  const fracTrim = fracPart.replace(/0+$/, "");

  return sign + (fracTrim ? `${intWithSep},${fracTrim}` : intWithSep);
}

function makeEmptyById(): Record<string, number> {
  return Object.fromEntries(MATERIALS.map((m) => [m.id, 0]));
}

function HammaddeDuzenleInner() {
  const router = useRouter();
  const searchParams = useSearchParams();
  const dateParam = searchParams.get("date") ?? toYyyyMmDd(new Date());

  const [stockById, setStockById] = useState<Record<string, number>>(makeEmptyById);
  const [harcananById, setHarcananById] = useState<Record<string, number>>(makeEmptyById);
  const [clinkerUretim, setClinkerUretim] = useState(0);
  const [cimentoUretim, setCimentoUretim] = useState(0);

  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    let cancelled = false;

    async function load() {
      setLoading(true);
      setError(null);
      try {
        const res = await getDailyHammaddeler(dateParam);
        if (cancelled) return;

        const nextStock = makeEmptyById();
        const nextHarc = makeEmptyById();

        for (const m of MATERIALS) {
          const row = res.find((x: DailyHammaddeRow) => x.key === m.id);
          if (!row) continue;
          nextStock[m.id] = row.stokTon;
          nextHarc[m.id] = row.harcananTon;
        }

        setStockById(nextStock);
        setHarcananById(nextHarc);

        const cr = res.find((x: DailyHammaddeRow) => x.key === "clinker");
        const ci = res.find((x: DailyHammaddeRow) => x.key === "cimento");
        setClinkerUretim(cr?.girisTon ?? 0);
        setCimentoUretim(ci?.girisTon ?? 0);
      } catch (err) {
        if (!cancelled) {
          setError(err instanceof Error ? err.message : "Veri yüklenemedi.");
        }
      } finally {
        if (!cancelled) setLoading(false);
      }
    }

    load();
    return () => { cancelled = true; };
  }, [dateParam]);

  function updateHarcanan(id: string, value: number) {
    setHarcananById((prev) => ({ ...prev, [id]: value }));
  }

  async function handleSave() {
    setSaving(true);
    setError(null);
    try {
      await postDailyGiris(dateParam, {
        clinker: clinkerUretim,
        cimento: cimentoUretim,
      });

      await postDailyHarc(dateParam, {
        harcanan: {
          clinker: harcananById["clinker"] ?? 0,
          cimento: harcananById["cimento"] ?? 0,
          alci: harcananById["alci"] ?? 0,
          demir: harcananById["demir"] ?? 0,
          boksit: harcananById["boksit"] ?? 0,
          trass: harcananById["trass"] ?? 0,
          steamcoal: harcananById["steamcoal"] ?? 0,
          demirCevheri: harcananById["demirCevheri"] ?? 0,
        },
      });

      router.push("/hammadde");
    } catch (err) {
      setError(err instanceof Error ? err.message : "Kaydetme başarısız.");
    } finally {
      setSaving(false);
    }
  }

  return (
    <div>
      <PageHeader
        title={`Hammadde — ${formatDate(dateParam)}`}
        description="Günlük üretim ve harcama girişi."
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

      {loading ? (
        <p className="py-12 text-center text-white/50">Yükleniyor...</p>
      ) : (
        <div className="grid gap-4 lg:grid-cols-[420px_1fr]">
          {/* Sol: Üretim */}
          <div className="rounded-xl border border-border bg-surface/80 p-5 backdrop-blur-sm">
            <div className="rounded-xl border border-border/60 bg-background/40 p-4">
              <p className="text-sm font-semibold text-white">Günlük Üretim</p>
              <div className="mt-4 grid gap-3">
                <div>
                  <label className="mb-1.5 block text-xs font-medium text-white/70" htmlFor="clinkerU">
                    Klinker Üretimi
                  </label>
                  <input
                    id="clinkerU"
                    type="number"
                    min={0}
                    step={0.01}
                    value={clinkerUretim}
                    onChange={(e) => setClinkerUretim(Number(e.target.value || 0))}
                    className="w-full rounded-xl border border-border bg-background/60 px-3 py-2.5 text-sm text-white outline-none focus:border-accent-light"
                  />
                </div>
                <div>
                  <label className="mb-1.5 block text-xs font-medium text-white/70" htmlFor="cimentoU">
                    Çimento Üretimi
                  </label>
                  <input
                    id="cimentoU"
                    type="number"
                    min={0}
                    step={0.01}
                    value={cimentoUretim}
                    onChange={(e) => setCimentoUretim(Number(e.target.value || 0))}
                    className="w-full rounded-xl border border-border bg-background/60 px-3 py-2.5 text-sm text-white outline-none focus:border-accent-light"
                  />
                </div>
              </div>
            </div>

            <div className="mt-6 flex gap-3">
              <Button onClick={handleSave} disabled={saving} className="flex-1">
                {saving ? "Kaydediliyor..." : "Kaydet"}
              </Button>
              <Button variant="ghost" onClick={() => router.push("/hammadde")}>
                İptal
              </Button>
            </div>
          </div>

          {/* Sağ: Stok / Harcanan tablosu */}
          <div className="rounded-xl border border-border bg-surface/80 p-5 backdrop-blur-sm">
            <p className="text-xs font-medium tracking-[0.22em] text-white/50">
              HAMMADDE STOK / GÜNLÜK HARCANAN
            </p>

            <div className="mt-4 overflow-hidden rounded-xl border border-border/60">
              <div className="grid grid-cols-[1.6fr_0.9fr_1fr] bg-surface/60 px-4 py-3 text-xs text-white/60">
                <div>Hammadde</div>
                <div className="text-center">Stok</div>
                <div className="text-center">Harcanan</div>
              </div>

              <div className="divide-y divide-border/30">
                {MATERIALS.map((m) => (
                  <div
                    key={m.id}
                    className="grid grid-cols-[1.6fr_0.9fr_1fr] items-center px-4 py-3 text-sm"
                  >
                    <div className="flex items-center gap-3">
                      <div className={`h-3.5 w-3.5 rounded-full ${m.colorClass}`} />
                      <span className="font-semibold text-white">{m.name}</span>
                    </div>
                    <div className="text-center text-white/40">
                      {formatTon(stockById[m.id] ?? 0)} ton
                    </div>
                    <div className="text-center">
                      <input
                        type="number"
                        min={0}
                        step={0.01}
                        value={harcananById[m.id] ?? 0}
                        onChange={(e) => updateHarcanan(m.id, Number(e.target.value || 0))}
                        className="w-28 rounded-xl border border-border bg-background/50 px-2.5 py-2 text-sm text-white outline-none focus:border-accent-light"
                      />
                    </div>
                  </div>
                ))}
              </div>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}

export default function HammaddeDuzenlePage() {
  return (
    <Suspense fallback={<p className="py-12 text-center text-white/50">Yükleniyor...</p>}>
      <HammaddeDuzenleInner />
    </Suspense>
  );
}
