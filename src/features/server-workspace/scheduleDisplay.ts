import type { SlotTime } from "./types";

export function localTime(value: string) {
  const d = new Date(new Date(value).getTime() + 9 * 3600000);
  return d.toISOString().slice(0, 16);
}

export function displayDate(date: string) {
  return date ? date.replaceAll("-", ". ") + "." : "";
}

export function displayLocal(value: string) {
  const [date, time] = value.split("T");
  return time ? displayDate(date) + " " + time.slice(0, 5) : displayDate(date);
}

export const displayTime = (value: string) => displayLocal(localTime(value));

function slotLabel(slot: SlotTime, includeDate: boolean) {
  const start = localTime(slot.startsAt);
  const end = localTime(slot.endsAt);
  const date = start.slice(0, 10);
  const day = "일월화수목금토"[new Date(date).getUTCDay()];
  const until = end.startsWith(date) ? end.slice(11) : displayLocal(end);
  return (
    (includeDate ? displayDate(date) + " " : "") +
    day +
    "요일 " +
    start.slice(11) +
    " ~ " +
    until
  );
}

export const displaySlot = (slot: SlotTime) => slotLabel(slot, true);

export function selectionSummary(slots: SlotTime[]) {
  const times = new Set(slots.map((slot) => slotLabel(slot, false)));
  return [...times].join(", ") + " · 총 " + slots.length + "회";
}

// Both endpoints are inclusive. Track the first day still missing.
export function confirmationStatus(
  from: string,
  to: string,
  ranges: { dateFrom: string; dateTo: string }[],
) {
  if (from > to) return "기간을 확인해 주세요";
  let next = from;
  const overlaps = ranges.filter((r) => r.dateTo >= from && r.dateFrom <= to);
  for (const range of overlaps.sort((a, b) =>
    a.dateFrom.localeCompare(b.dateFrom),
  )) {
    if (range.dateFrom > next) break;
    if (range.dateTo >= to) return "확인 완료";
    if (range.dateTo >= next) {
      const day = new Date(range.dateTo);
      day.setUTCDate(day.getUTCDate() + 1);
      next = day.toISOString().slice(0, 10);
    }
  }
  return overlaps.length ? "부분 확인" : "미확인";
}
