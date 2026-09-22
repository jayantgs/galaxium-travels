import { http, HttpResponse } from 'msw';

const BASE = '/api';

export const handlers = [
  // Flights
  http.get(`${BASE}/flights`, () => {
    return HttpResponse.json([
      {
        flight_id: 1,
        origin: 'Earth',
        destination: 'Mars',
        departure_time: '2099-06-01T09:00:00Z',
        arrival_time: '2099-06-01T15:30:00Z',
        base_price: 1000,
        economy_seats_available: 50,
        business_seats_available: 10,
        galaxium_seats_available: 5,
        economy_price: 1000,
        business_price: 2500,
        galaxium_price: 5000,
      },
    ]);
  }),

  // User registration
  http.post(`${BASE}/register`, () => {
    return HttpResponse.json({
      user_id: 42,
      name: 'Jane Traveler',
      email: 'jane@test.com',
    });
  }),

  // User lookup
  http.get(`${BASE}/user`, () => {
    return HttpResponse.json({
      user_id: 42,
      name: 'Jane Traveler',
      email: 'jane@test.com',
    });
  }),

  // Book flight
  http.post(`${BASE}/book`, () => {
    return HttpResponse.json({
      booking_id: 101,
      user_id: 42,
      flight_id: 1,
      status: 'booked',
      booking_time: '2099-05-01T10:00:00Z',
      seat_class: 'economy',
      price_paid: 1000,
    });
  }),

  // Get bookings
  http.get(`${BASE}/bookings/:userId`, () => {
    return HttpResponse.json([]);
  }),

  // Cancel booking
  http.post(`${BASE}/cancel/:bookingId`, () => {
    return HttpResponse.json({
      booking_id: 101,
      user_id: 42,
      flight_id: 1,
      status: 'cancelled',
      booking_time: '2099-05-01T10:00:00Z',
      seat_class: 'economy',
      price_paid: 1000,
    });
  }),

  // Quotes
  http.post(`${BASE}/quotes`, () => {
    return HttpResponse.json({
      quoteId: 'q-abc-123',
      flightId: 1,
      seatClass: 'economy',
      quantity: 1,
      travelerId: 42,
      travelerName: 'Jane Traveler',
      pricePerSeat: 1000,
      totalPrice: 1000,
      expiresAt: '2099-06-01T10:00:00Z',
      status: 'CREATED',
      createdAt: '2099-05-01T10:00:00Z',
    });
  }),

  // Health check
  http.get(`${BASE}/`, () => {
    return HttpResponse.json({ status: 'ok' });
  }),
];
