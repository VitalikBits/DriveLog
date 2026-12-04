import { describe, expect, jest, test } from '@jest/globals';
import { isRecordDateChronologicallyValid } from '../src/utils/mileage-chronology.js';

const tx = (fuelDate, serviceDate) => ({
  fuelLog: { findFirst: jest.fn().mockResolvedValue(fuelDate ? { date:new Date(fuelDate+'T00:00:00Z') }:null) },
  serviceLog: { findFirst: jest.fn().mockResolvedValue(serviceDate ? { date:new Date(serviceDate+'T00:00:00Z') }:null) },
});
const today = new Date('2026-12-04T10:00:00Z');
const check = (db, day, module) => isRecordDateChronologicallyValid(db, 'car-1', new Date(day+'T00:00:00Z'), module, today);

describe('T-7.3 per-module date chronology', () => {
  test('fuel only checks last fuel date, not service', async () => {
    const db=tx('2026-11-24','2026-12-02');
    expect(await check(db,'2026-11-25','fuel')).toBe(true);
    expect(db.serviceLog.findFirst).not.toHaveBeenCalled();
    expect(await check(db,'2026-11-23','fuel')).toBe(false);
  });
  test('service only checks last service date, not fuel', async () => {
    const db=tx('2026-12-02','2026-11-24');
    expect(await check(db,'2026-11-25','service')).toBe(true);
    expect(db.fuelLog.findFirst).not.toHaveBeenCalled();
    expect(await check(db,'2026-11-23','service')).toBe(false);
  });
  test('multiple records on the same date allowed', async () => {
    expect(await check(tx('2026-12-02','2026-12-02'),'2026-12-02','fuel')).toBe(true);
    expect(await check(tx('2026-12-02','2026-12-02'),'2026-12-02','service')).toBe(true);
  });
  test('future dates blocked in either module', async () => {
    expect(await check(tx(null,null),'2026-12-05','fuel')).toBe(false);
    expect(await check(tx(null,null),'2026-12-05','service')).toBe(false);
  });
  test('new entry on current Kyiv day allowed', async () => {
    expect(await check(tx(null,null),'2026-12-04','fuel')).toBe(true);
  });
});
