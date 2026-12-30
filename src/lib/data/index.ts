import { APPLE_AND_SAMSUNG_PHONES } from "./phones-flagship";
import { GLOBAL_BRANDS_PHONES } from "./phones-global-brands";
import type { PhoneFullRecord } from "@/types/phone";

export * from "./brands-and-reference";
export * from "./guides";

export const VERIFIED_PHONES_SEED: PhoneFullRecord[] = [
  ...APPLE_AND_SAMSUNG_PHONES,
  ...GLOBAL_BRANDS_PHONES,
];
