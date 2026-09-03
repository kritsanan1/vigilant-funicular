import { clsx, type ClassValue } from "clsx";

/** Tailwind class combiner used across all ClinicFlow components. */
export function cn(...inputs: ClassValue[]) {
  return clsx(inputs);
}
