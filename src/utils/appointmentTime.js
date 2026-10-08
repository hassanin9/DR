export const APPOINTMENT_TIME_ZONE = "Africa/Cairo";

const formatter = new Intl.DateTimeFormat("en-CA", {
  timeZone: APPOINTMENT_TIME_ZONE,
  year: "numeric",
  month: "2-digit",
  day: "2-digit",
  hour: "2-digit",
  minute: "2-digit",
  second: "2-digit",
  hourCycle: "h23",
});

export function cairoParts(value) {
  const date = value instanceof Date ? value : new Date(value);
  return Object.fromEntries(
    formatter
      .formatToParts(date)
      .filter(({ type }) => type !== "literal")
      .map(({ type, value: part }) => [type, Number(part)]),
  );
}

export function cairoDateKey(value) {
  const parts = cairoParts(value);
  return `${parts.year}-${String(parts.month).padStart(2, "0")}-${String(parts.day).padStart(2, "0")}`;
}

export function cairoTime24(value) {
  const parts = cairoParts(value);
  return `${String(parts.hour).padStart(2, "0")}:${String(parts.minute).padStart(2, "0")}`;
}

export function cairoDateTimePayload(date, time) {
  return {
    appointmentDate: date,
    appointmentTime: time,
    timeZone: APPOINTMENT_TIME_ZONE,
  };
}

export function cairoDateFormatter(value, options = {}) {
  return new Intl.DateTimeFormat("ar-EG", {
    timeZone: APPOINTMENT_TIME_ZONE,
    ...options,
  }).format(new Date(value));
}

export function cairoTimeFormatter(value) {
  const parts = cairoParts(value);
  const h = parts.hour;
  const m = parts.minute;
  const period = (h >= 12 && h < 24) ? "م" : "ص";
  const h12 = h % 12 || 12;
  return `${String(h12).padStart(2, "0")}:${String(m).padStart(2, "0")} ${period}`;
}

// Date-only calendar arithmetic is performed in UTC so it cannot depend on the visitor's runtime timezone.
export function cairoAddCalendarDays(dateKey, days) {
  const [year, month, day] = String(dateKey).split("-").map(Number);
  const date = new Date(Date.UTC(year, month - 1, day + Number(days || 0)));
  return `${date.getUTCFullYear()}-${String(date.getUTCMonth() + 1).padStart(2, "0")}-${String(date.getUTCDate()).padStart(2, "0")}`;
}

export function cairoCalendarParts(dateKey) {
  const [year, month, day] = String(dateKey).split("-").map(Number);
  return { year, month, day };
}

export function cairoCalendarWeekday(dateKey) {
  const [year, month, day] = String(dateKey).split("-").map(Number);
  return new Date(Date.UTC(year, month - 1, day)).getUTCDay();
}

// Resolve a Cairo wall-clock value to an instant without relying on the browser timezone.
export function cairoDateTimeToDate(dateKey, time = "00:00") {
  const [year, month, day] = String(dateKey).split("-").map(Number);
  const [hour = 0, minute = 0, second = 0] = String(time).split(":").map(Number);
  const desiredAsUtc = Date.UTC(year, month - 1, day, hour, minute, second);
  let candidate = desiredAsUtc;

  for (let attempt = 0; attempt < 3; attempt += 1) {
    const actual = cairoParts(new Date(candidate));
    const actualAsUtc = Date.UTC(
      actual.year,
      actual.month - 1,
      actual.day,
      actual.hour,
      actual.minute,
      actual.second,
    );
    candidate += desiredAsUtc - actualAsUtc;
  }

  return new Date(candidate);
}

export function cairoStartOfDay(value = new Date()) {
  const dateKey = typeof value === "string" && /^\d{4}-\d{2}-\d{2}$/.test(value)
    ? value
    : cairoDateKey(value);
  return cairoDateTimeToDate(dateKey, "00:00:00");
}
