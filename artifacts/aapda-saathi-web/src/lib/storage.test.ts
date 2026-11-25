import { test } from 'node:test';
import assert from 'node:assert/strict';
import { readPlanRecord, StorageFail } from './storage.ts';

const profile = { adults: 2, children: 1, elderly: 0, disabled: 0, pets: 0, floor: 0, hazard: 'both' };
const plan = {
  id: 'fixture-plan', language: 'ps', hazard: 'both',
  createdAt: '2026-11-25T00:00:00Z',
  sections: [{ key: 'goBag', title: 'Saved checklist', items: ['Water', 'Torch'] }],
};

function seed(value: unknown, legacyProfile?: unknown) {
  const data = new Map([['as.plan', JSON.stringify(value)], ['as.checks', '{"goBag:0":true}']]);
  if (legacyProfile) data.set('as.profile', JSON.stringify(legacyProfile));
  const before = [...data];
  Object.defineProperty(globalThis, 'window', {
    configurable: true,
    value: { localStorage: {
      getItem: (key: string) => data.get(key) ?? null,
      setItem: () => assert.fail('Reading must not overwrite saved data'),
      removeItem: () => assert.fail('Reading must not delete saved data'),
    } },
  });
  return () => assert.deepEqual([...data], before);
}

test('opens current web records without changing storage', () => {
  const unchanged = seed({ profile: { ...profile, language: 'ps' }, plan });
  assert.equal(readPlanRecord()?.plan.id, plan.id);
  unchanged();
});

test('opens original mobile atomic records without profile language', () => {
  const unchanged = seed({ profile, plan });
  assert.equal(readPlanRecord()?.profile.language, 'ps');
  unchanged();
});

test('opens legacy separate plan and profile without profile language', () => {
  const unchanged = seed(plan, profile);
  assert.equal(readPlanRecord()?.profile.language, 'ps');
  unchanged();
});

test('does not replace an explicitly invalid language', () => {
  const unchanged = seed({ profile: { ...profile, language: 'invalid' }, plan });
  assert.throws(() => readPlanRecord(), StorageFail);
  unchanged();
});

test('preserves unreadable data and reports the error', () => {
  const unchanged = seed({ profile, plan: { ...plan, sections: null } });
  assert.throws(() => readPlanRecord(), StorageFail);
  unchanged();
});
