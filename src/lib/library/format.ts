import { format } from "date-fns";
import { RULES } from "./config";

export const fmtDate = (value: string | Date) => format(new Date(value), "d MMM yyyy");
export const money = (amount: number) => `${amount} ${RULES.currency}`;
export const plural = (n: number, word: string) => `${n} ${word}${n === 1 ? "" : "s"}`;
export const initials = (name: string) =>
  name
    .split(/\s+/)
    .slice(0, 2)
    .map((p) => p.charAt(0).toUpperCase())
    .join("");
