/** `?bookingSpeed=60` shortens guest stays and trainer arrivals (playtesting and browser tests). */
export function bookingTimeScale(search = typeof window === "undefined" ? "" : window.location.search): number {
  const v = Number(new URLSearchParams(search).get("bookingSpeed"));
  return v >= 1 ? v : 1;
}
