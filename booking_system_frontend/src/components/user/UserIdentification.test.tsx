import { describe, it, expect, vi, beforeEach } from 'vitest';
import { render, screen, waitFor } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { http, HttpResponse } from 'msw';
import { server } from '../../test/mocks/server';
import { UserIdentification } from './UserIdentification';
import { UserProvider } from '../../hooks/useUser';
// Import the module then reference the mocked default so we get the spy instances
import * as toastModule from 'react-hot-toast';

// framer-motion uses browser APIs not available in jsdom (motion.button used in Button)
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

// Stub toast so we can assert calls without a rendered Toaster
vi.mock('react-hot-toast', () => ({
  default: {
    error: vi.fn(),
    success: vi.fn(),
  },
}));

// Stub Modal to avoid needing full CSS/animation stack — just render children
vi.mock('../common', async (importOriginal) => {
  const actual = await importOriginal<typeof import('../common')>();
  return {
    ...actual,
    Modal: ({ isOpen, children }: { isOpen: boolean; children: React.ReactNode }) =>
      isOpen ? <div data-testid="modal">{children}</div> : null,
  };
});

const renderComponent = (
  isOpen = true,
  onClose = vi.fn(),
  onSuccess = vi.fn()
) =>
  render(
    <UserProvider>
      <UserIdentification isOpen={isOpen} onClose={onClose} onSuccess={onSuccess} />
    </UserProvider>
  );

beforeEach(() => {
  vi.clearAllMocks();
  localStorage.clear();
});

describe('UserIdentification', () => {
  it('does not render when isOpen is false', () => {
    renderComponent(false);
    expect(screen.queryByTestId('modal')).not.toBeInTheDocument();
  });

  it('renders the Sign In form when isOpen is true', () => {
    renderComponent();
    expect(screen.getByPlaceholderText('John Doe')).toBeInTheDocument();
    expect(screen.getByPlaceholderText('john@example.com')).toBeInTheDocument();
    expect(screen.getByRole('button', { name: /continue/i })).toBeInTheDocument();
  });

  it('shows an error toast when name is empty', async () => {
    renderComponent();
    // Submit the form directly since Button renders type="submit"
    const form = document.querySelector('form')!;
    form.dispatchEvent(new Event('submit', { bubbles: true, cancelable: true }));
    await waitFor(() => {
      expect(toastModule.default.error).toHaveBeenCalledWith('Please fill in all fields');
    });
  });

  it('shows an error toast when email format is invalid', async () => {
    renderComponent();
    await userEvent.type(screen.getByPlaceholderText('John Doe'), 'Jane');
    await userEvent.type(screen.getByPlaceholderText('john@example.com'), 'not-an-email');
    const form = document.querySelector('form')!;
    form.dispatchEvent(new Event('submit', { bubbles: true, cancelable: true }));
    await waitFor(() => {
      expect(toastModule.default.error).toHaveBeenCalledWith('Please enter a valid email address');
    });
  });

  it('calls onSuccess and onClose after a successful sign-in', async () => {
    const onClose = vi.fn();
    const onSuccess = vi.fn();
    renderComponent(true, onClose, onSuccess);

    await userEvent.type(screen.getByPlaceholderText('John Doe'), 'Jane Traveler');
    await userEvent.type(screen.getByPlaceholderText('john@example.com'), 'jane@test.com');
    await userEvent.click(screen.getByRole('button', { name: /continue/i }));

    await waitFor(() => {
      expect(onSuccess).toHaveBeenCalledOnce();
      expect(onClose).toHaveBeenCalledOnce();
    });
    expect(toastModule.default.success).toHaveBeenCalledWith('Welcome back, Jane Traveler!');
  });

  it('shows an error toast when user is not found (interceptor rejects the 404)', async () => {
    // The axios interceptor rejects 4xx, so getUserByCredentials throws.
    // The catch block in handleSubmit calls toast.error(error.error).
    server.use(
      http.get('/api/user', () =>
        HttpResponse.json(
          { success: false, error: 'User not found', error_code: 'USER_NOT_FOUND' },
          { status: 404 }
        )
      )
    );

    renderComponent();
    await userEvent.type(screen.getByPlaceholderText('John Doe'), 'Unknown User');
    await userEvent.type(screen.getByPlaceholderText('john@example.com'), 'unknown@test.com');
    await userEvent.click(screen.getByRole('button', { name: /continue/i }));

    await waitFor(() => {
      // catch block: toast.error(error.details || error.error || 'An error occurred')
      expect(toastModule.default.error).toHaveBeenCalledWith('User not found');
    });
  });

  it('shows an error toast when registration returns a 4xx error', async () => {
    server.use(
      http.post('/api/register', () =>
        HttpResponse.json(
          { success: false, error: 'Email taken', error_code: 'DUPLICATE_EMAIL', details: 'That email is already in use' },
          { status: 409 }
        )
      )
    );

    renderComponent();
    // Switch to register mode first
    await userEvent.click(screen.getByText(/don't have an account/i));
    await userEvent.type(screen.getByPlaceholderText('John Doe'), 'Jane');
    await userEvent.type(screen.getByPlaceholderText('john@example.com'), 'jane@test.com');
    await userEvent.click(screen.getByRole('button', { name: /create account/i }));

    await waitFor(() => {
      // catch block: error.details takes priority
      expect(toastModule.default.error).toHaveBeenCalledWith('That email is already in use');
    });
  });

  it('calls onSuccess and onClose after successful registration', async () => {
    const onClose = vi.fn();
    const onSuccess = vi.fn();
    renderComponent(true, onClose, onSuccess);

    await userEvent.click(screen.getByText(/don't have an account/i));
    await userEvent.type(screen.getByPlaceholderText('John Doe'), 'Jane Traveler');
    await userEvent.type(screen.getByPlaceholderText('john@example.com'), 'jane@test.com');
    await userEvent.click(screen.getByRole('button', { name: /create account/i }));

    await waitFor(() => {
      expect(onSuccess).toHaveBeenCalledOnce();
      expect(onClose).toHaveBeenCalledOnce();
    });
    expect(toastModule.default.success).toHaveBeenCalledWith('Account created successfully!');
  });
});
