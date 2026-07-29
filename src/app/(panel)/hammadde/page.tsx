import { cookies } from "next/headers";
import { ROLE_COOKIE } from "@/lib/auth";
import { canShowStokDuzenle, normalizeRole } from "@/lib/roles";
import { HammaddeListClient } from "./HammaddeListClient";

export default async function HammaddeListPage() {
  const cookieStore = await cookies();
  const role = normalizeRole(cookieStore.get(ROLE_COOKIE)?.value) ?? "admin";

  return <HammaddeListClient showStokDuzenle={canShowStokDuzenle(role)} />;
}
