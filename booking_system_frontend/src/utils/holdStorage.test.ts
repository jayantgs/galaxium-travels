import { describe, it, expect, beforeEach } from 'vitest';
import { getStoredHolds, storeHold, removeHold } from './holdStorage';
import type { StoredHold } from '../types';

const USER_ID = 99;
const STORAGE_KEY = `galaxium_holds_${USER_ID}`;

const makeHold = (id: string): StoredHold => ({
  holdId: id,
  quoteId: `quote-${id}`,
  flightId: 1,
  seatClass: 'economy',
  pricePerSeat: 1000,
  totalPrice: 1000,
  reservedUntil: '2099-06-01T10:00:00Z',
});

beforeEach(() => {
  localStorage.clear();
});

describe('getStoredHolds', () => {
  it('returns an empty array when nothing is stored', () => {
    expect(getStoredHolds(USER_ID)).toEqual([]);
  });

  it('returns an empty array when stored data is malformed JSON', () => {
    localStorage.setItem(STORAGE_KEY, 'not-json{{{');
    expect(getStoredHolds(USER_ID)).toEqual([]);
  });

  it('returns parsed holds when data exists', () => {
    const hold = makeHold('hold-1');
    localStorage.setItem(STORAGE_KEY, JSON.stringify([hold]));
    expect(getStoredHolds(USER_ID)).toEqual([hold]);
  });
});

describe('storeHold', () => {
  it('adds a hold when none exist', () => {
    const hold = makeHold('hold-1');
    storeHold(USER_ID, hold);
    expect(getStoredHolds(USER_ID)).toEqual([hold]);
  });

  it('appends to existing holds', () => {
    const hold1 = makeHold('hold-1');
    const hold2 = makeHold('hold-2');
    storeHold(USER_ID, hold1);
    storeHold(USER_ID, hold2);
    const result = getStoredHolds(USER_ID);
    expect(result).toHaveLength(2);
    expect(result.map((h) => h.holdId)).toEqual(['hold-1', 'hold-2']);
  });

  it('replaces an existing hold with the same holdId (upsert)', () => {
    const original = makeHold('hold-1');
    storeHold(USER_ID, original);

    const updated: StoredHold = { ...original, pricePerSeat: 2000 };
    storeHold(USER_ID, updated);

    const result = getStoredHolds(USER_ID);
    expect(result).toHaveLength(1);
    expect(result[0].pricePerSeat).toBe(2000);
  });

  it('does not bleed data between different user IDs', () => {
    storeHold(USER_ID, makeHold('hold-a'));
    storeHold(USER_ID + 1, makeHold('hold-b'));

    expect(getStoredHolds(USER_ID)).toHaveLength(1);
    expect(getStoredHolds(USER_ID + 1)).toHaveLength(1);
  });
});

describe('removeHold', () => {
  it('removes the specified hold', () => {
    storeHold(USER_ID, makeHold('hold-1'));
    storeHold(USER_ID, makeHold('hold-2'));
    removeHold(USER_ID, 'hold-1');

    const result = getStoredHolds(USER_ID);
    expect(result).toHaveLength(1);
    expect(result[0].holdId).toBe('hold-2');
  });

  it('is a no-op when the holdId does not exist', () => {
    storeHold(USER_ID, makeHold('hold-1'));
    removeHold(USER_ID, 'non-existent');
    expect(getStoredHolds(USER_ID)).toHaveLength(1);
  });

  it('results in an empty array when the last hold is removed', () => {
    storeHold(USER_ID, makeHold('hold-1'));
    removeHold(USER_ID, 'hold-1');
    expect(getStoredHolds(USER_ID)).toEqual([]);
  });
});
