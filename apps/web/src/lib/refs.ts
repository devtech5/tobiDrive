const CHARS = "ABCDEFGHIJKLMNOPQRSTUVWXYZ0123456789";

function randomChars(n: number): string {
  return Array.from({ length: n }, () => CHARS[Math.floor(Math.random() * CHARS.length)]).join("");
}

export type BookingModule = "VTC" | "LIV" | "LOC";

export function generateBookingRef(module: BookingModule): string {
  return `TBD-${module}-${randomChars(7)}`;
}
