import { createSteadfastOrder, steadfastConfigured, checkSteadfast } from "./steadfast";
import { createPathaoOrder, pathaoConfigured, checkPathao } from "./pathao";
import type { CourierId, ParcelInput, ParcelResult } from "./types";

export { COURIERS } from "./types";
export type { CourierId, ParcelInput, ParcelResult } from "./types";

export function configuredCouriers(): CourierId[] {
  const list: CourierId[] = [];
  if (steadfastConfigured()) list.push("steadfast");
  if (pathaoConfigured()) list.push("pathao");
  return list;
}

export async function createParcel(
  id: CourierId,
  input: ParcelInput
): Promise<ParcelResult> {
  if (id === "steadfast") return createSteadfastOrder(input);
  return createPathaoOrder(input);
}

export async function checkCourier(id: CourierId): Promise<string> {
  if (id === "steadfast") return checkSteadfast();
  return checkPathao();
}