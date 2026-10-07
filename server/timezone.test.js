import assert from 'node:assert/strict';
import test from 'node:test';
import { cairoParts, parseAppointmentDate } from './timezone.js';

test('resolves Cairo morning appointments to the correct instant', () => {
  const appointment = parseAppointmentDate({
    appointmentDate: '2026-10-07',
    appointmentTime: '06:00',
    timeZone: 'Africa/Cairo',
  });

  assert.equal(appointment.toISOString(), '2026-10-07T03:00:00.000Z');
  assert.equal(cairoParts(appointment).hour, 6);
});

test('preserves seconds when an appointment time includes them', () => {
  const appointment = parseAppointmentDate({
    appointmentDate: '2026-10-07',
    appointmentTime: '16:30:15',
    timeZone: 'Africa/Cairo',
  });

  assert.equal(cairoParts(appointment).hour, 16);
  assert.equal(cairoParts(appointment).minute, 30);
  assert.equal(cairoParts(appointment).second, 15);
});

test('rejects invalid and unsupported appointment input', () => {
  assert.throws(
    () => parseAppointmentDate({
      appointmentDate: '2026-10-07',
      appointmentTime: '25:00',
      timeZone: 'Africa/Cairo',
    }),
    (error) => error.status === 400,
  );

  assert.throws(
    () => parseAppointmentDate({
      appointmentDate: '2026-10-07',
      appointmentTime: '06:00',
      timeZone: 'UTC',
    }),
    (error) => error.status === 400,
  );
});
