import { describe, it, expect, vi } from 'vitest';
import { render, screen } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { MemoryRouter } from 'react-router-dom';
import { FlightCard } from './FlightCard';
import type { Flight } from '../../types';

// framer-motion uses browser APIs that jsdom does not support; stub all used elements
vi.mock('framer-motion', () => ({
  motion: {
    div: ({
      children,
      whileHover: _wh,
      initial: _i,
      animate: _a,
      transition: _t,
      ...props
    }: React.HTMLAttributes<HTMLDivElement> & {
      whileHover?: unknown; initial?: unknown; animate?: unknown; transition?: unknown;
    }) => <div {...props}>{children}</div>,
    button: ({
      children,
      whileHover: _wh,
      whileTap: _wt,
      transition: _t,
      ...props
    }: React.ButtonHTMLAttributes<HTMLButtonElement> & {
      whileHover?: unknown; whileTap?: unknown; transition?: unknown;
    }) => <button {...props}>{children}</button>,
  },
}));

const baseFlight: Flight = {
  flight_id: 7,
  origin: 'Earth',
  destination: 'Mars',
  departure_time: '2099-06-01T09:00:00+00:00',
  arrival_time: '2099-06-01T15:30:00+00:00',
  base_price: 1000,
  economy_seats_available: 50,
  business_seats_available: 10,
  galaxium_seats_available: 5,
  economy_price: 1000,
  business_price: 2500,
  galaxium_price: 5000,
};

const renderCard = (flight: Flight, onBook = vi.fn()) =>
  render(
    <MemoryRouter>
      <FlightCard flight={flight} onBook={onBook} />
    </MemoryRouter>
  );

describe('FlightCard', () => {
  it('displays the origin and destination', () => {
    renderCard(baseFlight);
    expect(screen.getByText(/Earth/)).toBeInTheDocument();
    expect(screen.getByText(/Mars/)).toBeInTheDocument();
  });

  it('renders all three seat classes', () => {
    renderCard(baseFlight);
    expect(screen.getByText('Economy')).toBeInTheDocument();
    expect(screen.getByText('Business')).toBeInTheDocument();
    expect(screen.getByText('Galaxium Class')).toBeInTheDocument();
  });

  it('shows seat availability for each class', () => {
    renderCard(baseFlight);
    expect(screen.getByText('50 left')).toBeInTheDocument();
    expect(screen.getByText('10 left')).toBeInTheDocument();
    expect(screen.getByText('5 left')).toBeInTheDocument();
  });

  it('calls onBook with the flight when the book button is clicked', async () => {
    const onBook = vi.fn();
    renderCard(baseFlight, onBook);

    await userEvent.click(screen.getByRole('button', { name: /select seat class/i }));

    expect(onBook).toHaveBeenCalledOnce();
    expect(onBook).toHaveBeenCalledWith(baseFlight);
  });

  it('disables the button and shows "All Classes Sold Out" when isSoldOut', () => {
    const soldOut: Flight = {
      ...baseFlight,
      economy_seats_available: 0,
      business_seats_available: 0,
      galaxium_seats_available: 0,
    };
    renderCard(soldOut);

    const button = screen.getByRole('button', { name: /all classes sold out/i });
    expect(button).toBeDisabled();
  });

  it('does not call onBook when the flight is sold out', async () => {
    const onBook = vi.fn();
    const soldOut: Flight = {
      ...baseFlight,
      economy_seats_available: 0,
      business_seats_available: 0,
      galaxium_seats_available: 0,
    };
    renderCard(soldOut, onBook);

    await userEvent.click(screen.getByRole('button', { name: /all classes sold out/i }));
    expect(onBook).not.toHaveBeenCalled();
  });

  it('marks a class as "Sold Out" when that class has 0 seats', () => {
    const flight: Flight = { ...baseFlight, economy_seats_available: 0 };
    renderCard(flight);
    expect(screen.getByText('Sold Out')).toBeInTheDocument();
  });

  it('displays the flight ID', () => {
    renderCard(baseFlight);
    expect(screen.getByText(/Flight #7/)).toBeInTheDocument();
  });

  it('formats the departure and arrival times', () => {
    // date-fns formats in the local timezone; just check that two HH:MM strings
    // appear in the document rather than asserting specific UTC values.
    renderCard(baseFlight);
    const timePattern = /^\d{2}:\d{2}$/;
    const allTimes = screen
      .getAllByText(timePattern)
      .map((el) => el.textContent ?? '');
    expect(allTimes.length).toBeGreaterThanOrEqual(2);
  });

  it('shows a duration', () => {
    renderCard(baseFlight);
    expect(screen.getByText(/Duration:/)).toBeInTheDocument();
    expect(screen.getByText(/6h 30m/)).toBeInTheDocument();
  });
});
