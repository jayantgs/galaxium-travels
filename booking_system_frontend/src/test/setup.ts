import '@testing-library/jest-dom';
import { server } from './mocks/server';

// Start MSW before all tests
beforeAll(() => server.listen({ onUnhandledRequest: 'error' }));

// Reset handlers after each test so they don't bleed across tests
afterEach(() => server.resetHandlers());

// Clean up after all tests
afterAll(() => server.close());
