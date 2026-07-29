import { apiRequest } from "@/lib/api/client";

export type DailyHammaddeRow = {
  key: string;
  label: string;
  girisTon: number;
  harcananTon: number;
  stokTon: number;
};

export async function getDailyHammaddeler(date: string) {
  return apiRequest<DailyHammaddeRow[]>(
    `/hammaddeler/daily?date=${encodeURIComponent(date)}`,
  );
}

export type DailyListMaterial = {
  key: string;
  label: string;
  stokTon: number;
};

export type DailyListItem = {
  date: string;
  hasRecord: boolean;
  isToday: boolean;
  toplamStok: number;
  materials: DailyListMaterial[];
};

export async function getHammaddelerList(days = 30) {
  return apiRequest<DailyListItem[]>(
    `/hammaddeler/list?days=${days}`,
  );
}

export async function postSeedStok(
  date: string,
  body: Record<string, number>,
) {
  await apiRequest<void>(
    `/hammaddeler/seed?date=${encodeURIComponent(date)}`,
    { method: "POST", body },
  );
}

export async function postDailyGiris(
  date: string,
  body: { clinker: number; cimento: number },
) {
  // POST /hammaddeler/daily/giris?date=YYYY-MM-DD
  // Body: { clinker, cimento }
  await apiRequest<void>(
    `/hammaddeler/daily/giris?date=${encodeURIComponent(date)}`,
    { method: "POST", body },
  );
}

export async function postDailyHarc(
  date: string,
  body: {
    harcanan: Record<
      string,
      number
    >;
  },
) {
  // POST /hammaddeler/daily/harcanan?date=YYYY-MM-DD
  await apiRequest<void>(
    `/hammaddeler/daily/harcanan?date=${encodeURIComponent(date)}`,
    { method: "POST", body },
  );
}

