"use client";

import { useEffect, useState } from "react";
import { useRouter } from "next/navigation";
import { Button } from "@/components/ui/Button";
import { PageHeader } from "@/components/ui/PageHeader";
import { getHammaddelerList, type DailyListItem } from "@/lib/api/hammadde";

const MATERIAL_KEYS = [
  "clinker",
  "cimento",
  "alci",
  "boksit",
  "trass",
  "steamcoal",
  "demirCevheri",
] as const;

const MATERIAL_LABELS: Record<string, string> = {
  clinker: "Klinker",
  cimento: "Çimento",
  alci: "Alçı",
  boksit: "Boksit",
  trass: "Trass",
  steamcoal: "Steamcoal",
  demirCevheri: "D.Cevheri",
};

function formatDate(dateStr: string) {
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

const DEFAULT_DAYS = 30;

function toYyyyMmDd(d: Date) {
  return `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, "0")}-${String(d.getDate()).padStart(2, "0")}`;
}

function daysFromUntilToday(fromDate: string) {
  const from = new Date(`${fromDate}T00:00:00`);
  const today = new Date();
  today.setHours(0, 0, 0, 0);
  from.setHours(0, 0, 0, 0);
  const diff = Math.floor((today.getTime() - from.getTime()) / (1000 * 60 * 60 * 24));
  return Math.max(diff + 1, 1);
}

export function HammaddeListClient({
  showStokDuzenle,
}: {
  showStokDuzenle: boolean;
}) {
  const router = useRouter();
  const todayStr = toYyyyMmDd(new Date());

  const [items, setItems] = useState<DailyListItem[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [untilDate, setUntilDate] = useState<string | null>(null);

  useEffect(() => {
    let cancelled = false;
    async function load() {
      setLoading(true);
      setError(null);
      try {
        const days = untilDate ? daysFromUntilToday(untilDate) : DEFAULT_DAYS;
        const data = await getHammaddelerList(days);
        if (!cancelled) setItems(data);
      } catch (err) {
        if (!cancelled) setError(err instanceof Error ? err.message : "Liste yüklenemedi.");
      } finally {
        if (!cancelled) setLoading(false);
      }
    }
    load();
    return () => { cancelled = true; };
  }, [untilDate]);

  function getStok(item: DailyListItem, key: string) {
    const m = item.materials?.find((x) => x.key === key);
    return m?.stokTon ?? 0;
  }

  return (
    <div>
      <PageHeader
        title="Hammadde"
        description={
          untilDate
            ? `${formatDate(untilDate)} tarihine kadar hammadde stokları.`
            : "Son 30 günlük hammadde stokları."
        }
        action={
          <div className="flex flex-wrap items-center gap-2">
            <label className="flex items-center gap-2 rounded-xl border border-border bg-surface/60 px-3 py-2 text-sm text-white/80">
              <span className="whitespace-nowrap text-white/60">Tarihe kadar</span>
              <input
                type="date"
                max={todayStr}
                value={untilDate ?? ""}
                onChange={(e) => setUntilDate(e.target.value || null)}
                className="rounded-lg border border-border bg-background/50 px-2 py-1 text-sm text-white outline-none focus:border-accent-light"
              />
            </label>
            {untilDate && (
              <Button variant="ghost" onClick={() => setUntilDate(null)}>
                Sıfırla
              </Button>
            )}
            {showStokDuzenle ? (
              <Button onClick={() => router.push("/hammadde/stok")}>
                Stok Düzenle
              </Button>
            ) : null}
          </div>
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
        <div className="-mx-4 overflow-x-auto px-4 md:mx-0 md:overflow-x-visible md:px-0">
          <div className="min-w-[900px] rounded-xl border border-border bg-surface/80 backdrop-blur-sm md:min-w-0">
            <table className="w-full table-auto text-xs md:table-fixed md:text-sm">
              <colgroup>
                <col className="md:w-[9%]" />
                {MATERIAL_KEYS.map((k) => (
                  <col key={k} className="md:w-[9%]" />
                ))}
                <col className="md:w-[10%]" />
              </colgroup>
              <thead>
                <tr className="border-b border-border/60 bg-surface/60 text-xs font-medium tracking-wide text-white/60">
                  <th className="whitespace-nowrap px-4 py-3 text-left">Tarih</th>
                  {MATERIAL_KEYS.map((k) => (
                    <th key={k} className="whitespace-nowrap px-3 py-3 text-right">
                      {MATERIAL_LABELS[k]}
                    </th>
                  ))}
                  <th className="whitespace-nowrap px-4 py-3 text-right">İşlem</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-border/30">
                {items.map((item) => {
                  const showCreate = item.isToday && !item.hasRecord;

                  return (
                    <tr key={item.date} className="hover:bg-white/[0.02]">
                      <td className="whitespace-nowrap px-4 py-3 font-medium text-white/90">
                        {formatDate(item.date)}
                      </td>
                      {MATERIAL_KEYS.map((k) => {
                        const val = getStok(item, k);
                        return (
                          <td key={k} className="whitespace-nowrap px-3 py-3 text-right text-white/60">
                            {val > 0 ? formatTon(val) : "—"}
                          </td>
                        );
                      })}
                      <td className="whitespace-nowrap px-4 py-3 text-right">
                        {showCreate ? (
                          <Button
                            onClick={() => router.push(`/hammadde/duzenle?date=${item.date}`)}
                            className="!bg-emerald-600 hover:!bg-emerald-500"
                          >
                            Oluştur
                          </Button>
                        ) : (
                          <Button
                            variant="ghost"
                            onClick={() => router.push(`/hammadde/duzenle?date=${item.date}`)}
                          >
                            Düzenle
                          </Button>
                        )}
                      </td>
                    </tr>
                  );
                })}
              </tbody>
            </table>
          </div>
        </div>
      )}
    </div>
  );
}
