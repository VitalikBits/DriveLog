import { describe, expect, jest, test } from '@jest/globals';
import { isMileageChronologicallyValid } from '../src/utils/mileage-chronology.js';

const fixture = (fuelPrior, fuelNext, servicePrior, serviceNext) => {
  const mock = (prior, next) => ({
    findFirst: jest.fn().mockResolvedValueOnce(prior === null ? null : { mileage: prior })
      .mockResolvedValueOnce(next === null ? null : { mileage: next }),
  });
  return { fuelLog: mock(fuelPrior, fuelNext), serviceLog: mock(servicePrior, serviceNext) };
};
const day = new Date('2026-11-23T00:00:00.000Z');

describe('T-7.3 regression: cross-module odometer chronology', () => {
  test('rejects historical service mileage greater than later fuel record', async () => {
    expect(await isMileageChronologicallyValid(fixture(100000, 100100, null, null), 'car', day, 100500)).toBe(false);
  });
  test('rejects historical fuel mileage greater than later service record', async () => {
    expect(await isMileageChronologicallyValid(fixture(null, null, 100000, 100100), 'car', day, 100500)).toBe(false);
  });
  test('rejects mileage lower than earlier service record', async () => {
    expect(await isMileageChronologicallyValid(fixture(null, null, 100050, 100100), 'car', day, 100000)).toBe(false);
  });
  test('accepts mileage within chronological interval', async () => {
    expect(await isMileageChronologicallyValid(fixture(100000, 100100, 100000, 100100), 'car', day, 100050)).toBe(true);
  });
  test('accepts equal readings across days', async () => {
    expect(await isMileageChronologicallyValid(fixture(100100, 100100, null, null), 'car', day, 100100)).toBe(true);
  });
  test('allows record when no other readings exist', async () => {
    expect(await isMileageChronologicallyValid(fixture(null, null, null, null), 'car', day, 100100)).toBe(true);
  });
});
