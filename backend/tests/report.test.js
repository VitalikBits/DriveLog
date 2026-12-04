import { describe, test, expect } from '@jest/globals';
import { formatPdfMoney, formatPdfMonthLabel, formatPdfPercent } from '../src/utils/report-pdf.js';

describe('PDF formatting — whole hryvnias and Ukrainian labels', () => {
  test('rounds costs to whole hryvnias and separates thousands', () => {
    expect(formatPdfMoney(10501.75)).toBe('10 502 грн');
    expect(formatPdfMoney('16000.00 грн')).toBe('16 000 грн');
    expect(formatPdfMoney('1500.25 грн')).toBe('1 500 грн');
    expect(formatPdfMoney('999.99 грн')).toBe('1 000 грн');
  });
  test('shows zero as 0 without decimals', () => {
    expect(formatPdfMoney(0)).toBe('0 грн');
    expect(formatPdfMoney('0.00 грн')).toBe('0 грн');
    expect(formatPdfPercent(0)).toBe('0%');
  });
  test('formats percent and missing value', () => {
    expect(formatPdfPercent(0.347)).toBe('34,7%');
    expect(formatPdfPercent(1)).toBe('100%');
    expect(formatPdfMoney('—')).toBe('—');
  });
  test('uses Ukrainian three-letter months', () => {
    expect(formatPdfMonthLabel('11.26')).toBe('Лис');
    expect(formatPdfMonthLabel('01.27')).toBe('Січ');
    expect(formatPdfMonthLabel('07.26–08.26')).toBe('Лип–Сер');
  });
});
