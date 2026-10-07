const BUSINESS_TIME_ZONE = process.env.APPOINTMENT_TIME_ZONE || 'Africa/Cairo';

const localDateTimePattern = /^(\d{4})-(\d{2})-(\d{2})[T ](\d{2}):(\d{2})(?::(\d{2}))?$/;
const dateFormatter = new Intl.DateTimeFormat('en-US', {
  timeZone: BUSINESS_TIME_ZONE,
  year: 'numeric',
  month: '2-digit',
  day: '2-digit',
  hour: '2-digit',
  minute: '2-digit',
  second: '2-digit',
  hourCycle: 'h23',
});

function partsFor(date) {
  return Object.fromEntries(
    dateFormatter.formatToParts(date)
      .filter(({ type }) => type !== 'literal')
      .map(({ type, value }) => [type, Number(value)]),
  );
}

function parseLocalWallTime(value) {
  const match = localDateTimePattern.exec(String(value || '').trim());
  if (!match) return null;

  const [, year, month, day, hour, minute, second = '0'] = match;
  const desired = {
    year: Number(year), month: Number(month), day: Number(day),
    hour: Number(hour), minute: Number(minute), second: Number(second),
  };
  const calendarCheck = new Date(Date.UTC(desired.year, desired.month - 1, desired.day));
  if (
    desired.month < 1 || desired.month > 12 || desired.day < 1 || desired.day > 31 ||
    desired.hour > 23 || desired.minute > 59 || desired.second > 59 ||
    calendarCheck.getUTCFullYear() !== desired.year ||
    calendarCheck.getUTCMonth() !== desired.month - 1 ||
    calendarCheck.getUTCDate() !== desired.day
  ) return null;

  // Iteratively resolve the Cairo wall time to an instant. This uses IANA timezone
  // rules, including any historical/future offset changes, instead of a fixed +2/+3.
  const desiredAsUtc = Date.UTC(desired.year, desired.month - 1, desired.day, desired.hour, desired.minute, desired.second);
  let candidate = desiredAsUtc;
  for (let attempt = 0; attempt < 3; attempt += 1) {
    const actual = partsFor(new Date(candidate));
    const actualAsUtc = Date.UTC(actual.year, actual.month - 1, actual.day, actual.hour, actual.minute, actual.second);
    candidate += desiredAsUtc - actualAsUtc;
  }

  const resolved = partsFor(new Date(candidate));
  const matches = ['year', 'month', 'day', 'hour', 'minute', 'second'].every((key) => resolved[key] === desired[key]);
  return matches ? new Date(candidate) : null;
}

export function parseAppointmentDate({ appointmentAt, appointmentDate, appointmentTime, timeZone } = {}) {
  if (appointmentDate || appointmentTime) {
    if (timeZone && timeZone !== BUSINESS_TIME_ZONE) {
      const error = new Error(`التوقيت المدعوم للحجوزات هو ${BUSINESS_TIME_ZONE}.`);
      error.status = 400;
      throw error;
    }
    const normalizedTime = String(appointmentTime || '').trim();
    const localValue = `${appointmentDate || ''}T${normalizedTime.length === 5 ? `${normalizedTime}:00` : normalizedTime}`;
    const parsed = parseLocalWallTime(localValue);
    if (!parsed) {
      const error = new Error('تاريخ أو وقت الموعد غير صالح أو غير موجود في توقيت القاهرة.');
      error.status = 400;
      throw error;
    }
    return parsed;
  }

  if (!appointmentAt) return null;
  const legacyLocal = parseLocalWallTime(appointmentAt);
  if (legacyLocal) return legacyLocal;
  const parsed = new Date(appointmentAt);
  return Number.isNaN(parsed.getTime()) ? null : parsed;
}

export function cairoParts(value) {
  return partsFor(value instanceof Date ? value : new Date(value));
}

export function cairoStartOfDay(value = new Date()) {
  const parts = cairoParts(value);
  return parseLocalWallTime(`${parts.year}-${String(parts.month).padStart(2, '0')}-${String(parts.day).padStart(2, '0')}T00:00:00`);
}

export function cairoLocalDateTime(parts) {
  const value = `${parts.year}-${String(parts.month).padStart(2, '0')}-${String(parts.day).padStart(2, '0')}T${String(parts.hour || 0).padStart(2, '0')}:${String(parts.minute || 0).padStart(2, '0')}:${String(parts.second || 0).padStart(2, '0')}`;
  return parseLocalWallTime(value);
}

export function cairoAddDays(value, days, time = {}) {
  const parts = cairoParts(value);
  const calendarDate = new Date(Date.UTC(parts.year, parts.month - 1, parts.day + days));
  return cairoLocalDateTime({
    year: calendarDate.getUTCFullYear(),
    month: calendarDate.getUTCMonth() + 1,
    day: calendarDate.getUTCDate(),
    hour: time.hour ?? parts.hour,
    minute: time.minute ?? parts.minute,
    second: time.second ?? parts.second,
  });
}

export function cairoAddHours(value, hours) {
  return new Date((value instanceof Date ? value : new Date(value)).getTime() + hours * 60 * 60 * 1000);
}

export const appointmentTimeZone = BUSINESS_TIME_ZONE;
