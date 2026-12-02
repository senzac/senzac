export type CourierId = "steadfast" | "pathao";

export const COURIERS: { id: CourierId; label: string }[] = [
  { id: "steadfast", label: "Steadfast" },
  { id: "pathao", label: "Pathao" },
];

export type ParcelInput = {
  invoice: string;
  name: string;
  phone: string;
  address: string;
  district: string;
  area: string;
  codAmount: number;
  weight: number;
  quantity: number;
  note: string;
  description: string;
};

export type ParcelResult = {
  consignmentId: string;
  trackingCode: string | null;
  trackingUrl: string | null;
  status: string | null;
};