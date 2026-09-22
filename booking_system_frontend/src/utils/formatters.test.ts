import { describe, it, expect } from 'vitest';
import {
  formatDate,
  formatDateShort,
  formatTime,
  formatCurrency,
  formatNumber,
  calculateDuration,
  getRelativeTime,
} from './formatters';

describe('formatDate', () => {
  it('formats an ISO date string with the default format', () => {
    const result = formatDate('2099-06-01T09:00:00Z');
    // Exact time depends on local tz — verify the structure exists
    expect(result).toMatch(/Jun 01, 2099/);
  });

  it('accepts a custom format string', () => {
    const result = formatDate('2099-06-01T09:00:00Z', 'yyyy/MM/dd');
    expect(result).toBe('2099/06/01');
  });

  it('returns the raw string on an invalid date', () => {
    const bad = 'not-a-date';
    const result = formatDate(bad);
    expect(result).toBe(bad);
  });
});

describe('formatDateShort', () => {
  it('returns "MMM dd, yyyy" format', () => {
    const result = formatDateShort('2099-06-01T09:00:00Z');
    expect(result).toBe('Jun 01, 2099');
  });
});

describe('formatTime', () => {
  it('returns HH:mm for a local time ISO string', () => {
    // date-fns parseISO interprets the time in local timezone; use a date
    // with no Z/offset so the output is predictable regardless of test runner TZ.
    const result = formatTime('2099-06-01T09:30:00');
    expect(result).toBe('09:30');
  });
});

describe('formatCurrency', () => {
  it('formats whole dollar amounts without decimal places', () => {
    expect(formatCurrency(1500)).toBe('$1,500');
  });

  it('formats zero', () => {
    expect(formatCurrency(0)).toBe('$0');
  });

  it('formats large amounts with commas', () => {
    expect(formatCurrency(1000000)).toBe('$1,000,000');
  });
});

describe('formatNumber', () => {
  it('adds comma separators', () => {
    expect(formatNumber(1234567)).toBe('1,234,567');
  });

  it('handles numbers below 1000', () => {
    expect(formatNumber(42)).toBe('42');
  });
});

describe('calculateDuration', () => {
  it('returns hours and minutes for a typical flight', () => {
    const result = calculateDuration(
      '2099-06-01T09:00:00Z',
      '2099-06-01T15:30:00Z'
    );
    expect(result).toBe('6h 30m');
  });

  it('returns whole hours when there are no extra minutes', () => {
    const result = calculateDuration(
      '2099-06-01T09:00:00Z',
      '2099-06-01T13:00:00Z'
    );
    expect(result).toBe('4h');
  });

  it('returns minutes only for sub-hour durations', () => {
    const result = calculateDuration(
      '2099-06-01T09:00:00Z',
      '2099-06-01T09:45:00Z'
    );
    expect(result).toBe('45 min');
  });

  it('returns "NaN" output gracefully for invalid input', () => {
    // parseISO('bad') returns Invalid Date (no throw), so NaN math falls through.
    // The function does not currently guard against this — assert actual behaviour.
    const result = calculateDuration('bad', 'input');
    expect(result).toMatch(/NaN/);
  });
});

describe('getRelativeTime', () => {
  it('returns "just now" for very recent times', () => {
    const now = new Date().toISOString();
    expect(getRelativeTime(now)).toBe('just now');
  });

  it('returns minutes for times 1-59 minutes ago', () => {
    const fiveMinutesAgo = new Date(Date.now() - 5 * 60 * 1000).toISOString();
    expect(getRelativeTime(fiveMinutesAgo)).toBe('5 minutes ago');
  });

  it('returns hours for times 1-23 hours ago', () => {
    const twoHoursAgo = new Date(Date.now() - 2 * 60 * 60 * 1000).toISOString();
    expect(getRelativeTime(twoHoursAgo)).toBe('2 hours ago');
  });

  it('returns days for times 1-29 days ago', () => {
    const threeDaysAgo = new Date(Date.now() - 3 * 24 * 60 * 60 * 1000).toISOString();
    expect(getRelativeTime(threeDaysAgo)).toBe('3 days ago');
  });

  it('falls back to short date format for old dates', () => {
    // 2000-01-01 is decades ago; with a Z suffix date-fns may render Dec 31 or Jan 01
    // depending on local TZ — just assert it returns a recognisable date string.
    const result = getRelativeTime('2000-01-01T00:00:00Z');
    expect(result).toMatch(/^(Dec 31, 1999|Jan 01, 2000)$/);
  });

  it('returns the raw string for invalid input', () => {
    expect(getRelativeTime('not-a-date')).toBe('not-a-date');
  });
});
