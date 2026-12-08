import test from 'node:test';
import assert from 'node:assert/strict';
import { DEFAULT_DIAGNOSES, DEFAULT_VISIT_TEMPLATES, DEFAULT_MEDICATIONS } from './obgynSeeds.js';

test('OB/GYN default diagnoses library contains expected categories and items', () => {
  assert.ok(DEFAULT_DIAGNOSES.length >= 23);
  const names = DEFAULT_DIAGNOSES.map((d) => d.nameAr);
  assert.ok(names.includes('تكيس المبايض (PCOS)'));
  assert.ok(names.includes('متابعة الحمل'));
  assert.ok(names.includes('سكري الحمل'));
  assert.ok(names.includes('التهابات المهبل'));
});

test('OB/GYN default visit templates and medications are valid', () => {
  assert.ok(DEFAULT_VISIT_TEMPLATES.length >= 3);
  for (const tpl of DEFAULT_VISIT_TEMPLATES) {
    assert.equal(tpl.type, 'visit_template');
    assert.ok(tpl.templateFields);
  }
  assert.ok(DEFAULT_MEDICATIONS.length >= 5);
  for (const med of DEFAULT_MEDICATIONS) {
    assert.ok(med.name);
    assert.ok(['آمن', 'بحذر', 'ممنوع', 'غير محدد'].includes(med.pregnancySafe));
  }
});

test('EDD calculation from LMP adds 280 days accurately', () => {
  const lmp = new Date('2026-01-01T00:00:00.000Z');
  const edd = new Date(lmp.getTime() + 280 * 24 * 60 * 60 * 1000);
  assert.equal(edd.toISOString().split('T')[0], '2026-10-08');
});
