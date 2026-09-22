import { describe, it, expect } from 'vitest';
import { http, HttpResponse } from 'msw';
import { server } from '../test/mocks/server';
import {
  isErrorResponse,
  getFlights,
  registerUser,
  getUserByCredentials,
  bookFlight,
  createQuote,
} from './api';
import type { ErrorResponse } from '../types';

// ==================== isErrorResponse ====================

describe('isErrorResponse', () => {
  it('returns true for a valid ErrorResponse shape', () => {
    const err: ErrorResponse = {
      success: false,
      error: 'Not found',
      error_code: 'NOT_FOUND',
    };
    expect(isErrorResponse(err)).toBe(true);
  });

  it('returns false for a successful user object', () => {
    expect(isErrorResponse({ user_id: 1, name: 'Jay', email: 'j@test.com' })).toBe(false);
  });

  it('returns false for null', () => {
    expect(isErrorResponse(null)).toBe(false);
  });

  it('returns false for a string', () => {
    expect(isErrorResponse('error')).toBe(false);
  });

  it('returns false when success is missing', () => {
    expect(isErrorResponse({ error: 'oops' })).toBe(false);
  });
});

// ==================== getFlights ====================

describe('getFlights', () => {
  it('returns an array of flights on success', async () => {
    const flights = await getFlights();
    expect(flights).toHaveLength(1);
    expect(flights[0].origin).toBe('Earth');
    expect(flights[0].destination).toBe('Mars');
  });

  it('passes filter params to the API', async () => {
    let capturedUrl = '';
    server.use(
      http.get('/api/flights', ({ request }) => {
        capturedUrl = request.url;
        return HttpResponse.json([]);
      })
    );

    await getFlights({ origin: 'Earth', destination: 'Mars' });
    expect(capturedUrl).toContain('origin=Earth');
    expect(capturedUrl).toContain('destination=Mars');
  });

  it('throws when the server returns a 500', async () => {
    server.use(
      http.get('/api/flights', () => HttpResponse.json({ error: 'Server error' }, { status: 500 }))
    );
    await expect(getFlights()).rejects.toMatchObject({ error: 'Server error' });
  });
});

// ==================== registerUser ====================

describe('registerUser', () => {
  it('returns a User on success', async () => {
    const user = await registerUser({ name: 'Jane Traveler', email: 'jane@test.com' });
    expect(isErrorResponse(user)).toBe(false);
    if (!isErrorResponse(user)) {
      expect(user.user_id).toBe(42);
      expect(user.name).toBe('Jane Traveler');
    }
  });

  it('rejects with an ErrorResponse when email is already taken', async () => {
    server.use(
      http.post('/api/register', () =>
        HttpResponse.json(
          { success: false, error: 'Email already registered', error_code: 'DUPLICATE_EMAIL' },
          { status: 409 }
        )
      )
    );

    // The interceptor rejects 4xx, so the caller receives a thrown ErrorResponse
    await expect(
      registerUser({ name: 'Jane', email: 'jane@test.com' })
    ).rejects.toMatchObject({ error_code: 'DUPLICATE_EMAIL' });
  });
});

// ==================== getUserByCredentials ====================

describe('getUserByCredentials', () => {
  it('returns a User when found', async () => {
    const user = await getUserByCredentials('Jane Traveler', 'jane@test.com');
    expect(isErrorResponse(user)).toBe(false);
    if (!isErrorResponse(user)) {
      expect(user.email).toBe('jane@test.com');
    }
  });

  it('rejects with an ErrorResponse when user does not exist', async () => {
    server.use(
      http.get('/api/user', () =>
        HttpResponse.json(
          { success: false, error: 'User not found', error_code: 'USER_NOT_FOUND' },
          { status: 404 }
        )
      )
    );

    await expect(
      getUserByCredentials('Ghost', 'ghost@nowhere.com')
    ).rejects.toMatchObject({ error_code: 'USER_NOT_FOUND' });
  });
});

// ==================== bookFlight ====================

describe('bookFlight', () => {
  it('returns a Booking on success', async () => {
    const result = await bookFlight({
      user_id: 42,
      name: 'Jane Traveler',
      flight_id: 1,
      seat_class: 'economy',
    });
    expect(isErrorResponse(result)).toBe(false);
    if (!isErrorResponse(result)) {
      expect(result.booking_id).toBe(101);
      expect(result.status).toBe('booked');
    }
  });

  it('rejects with an ErrorResponse when name does not match', async () => {
    server.use(
      http.post('/api/book', () =>
        HttpResponse.json(
          { success: false, error: 'Name mismatch', error_code: 'NAME_MISMATCH' },
          { status: 400 }
        )
      )
    );

    await expect(
      bookFlight({ user_id: 42, name: 'Wrong Name', flight_id: 1 })
    ).rejects.toMatchObject({ error_code: 'NAME_MISMATCH' });
  });
});

// ==================== assertNotProxyError (via createQuote) ====================

describe('assertNotProxyError (proxy error detection)', () => {
  it('throws when the Java proxy returns HTTP 200 with an error body', async () => {
    server.use(
      http.post('/api/quotes', () =>
        // HTTP 200 — axios won't reject, but body contains { error: "..." }
        HttpResponse.json({ error: 'Java service unavailable' }, { status: 200 })
      )
    );

    await expect(
      createQuote({
        flightId: 1,
        seatClass: 'economy',
        quantity: 1,
        travelerId: 42,
        travelerName: 'Jane Traveler',
      })
    ).rejects.toThrow('Java service unavailable');
  });

  it('returns a Quote when the Java service responds normally', async () => {
    const quote = await createQuote({
      flightId: 1,
      seatClass: 'economy',
      quantity: 1,
      travelerId: 42,
      travelerName: 'Jane Traveler',
    });
    expect(quote.quoteId).toBe('q-abc-123');
  });
});
