import { describe, it, expect, beforeEach } from 'vitest';
import { renderHook, act } from '@testing-library/react';
import { UserProvider } from './useUser';
import { useUser } from './useUserContext';
import type { User } from '../types';

const STORAGE_KEY = 'galaxium_user';

const mockUser: User = { user_id: 42, name: 'Jane Traveler', email: 'jane@test.com' };

beforeEach(() => {
  localStorage.clear();
});

const wrapper = ({ children }: { children: React.ReactNode }) => (
  <UserProvider>{children}</UserProvider>
);

describe('UserProvider / useUser', () => {
  it('initialises with null when localStorage is empty', () => {
    const { result } = renderHook(() => useUser(), { wrapper });
    expect(result.current.user).toBeNull();
  });

  it('initialises with a user stored in localStorage', () => {
    localStorage.setItem(STORAGE_KEY, JSON.stringify(mockUser));
    const { result } = renderHook(() => useUser(), { wrapper });
    expect(result.current.user).toEqual(mockUser);
  });

  it('ignores malformed JSON in localStorage and starts with null', () => {
    localStorage.setItem(STORAGE_KEY, 'bad-json{');
    const { result } = renderHook(() => useUser(), { wrapper });
    expect(result.current.user).toBeNull();
  });

  it('setUser persists the user to localStorage', () => {
    const { result } = renderHook(() => useUser(), { wrapper });

    act(() => {
      result.current.setUser(mockUser);
    });

    expect(result.current.user).toEqual(mockUser);
    expect(JSON.parse(localStorage.getItem(STORAGE_KEY)!)).toEqual(mockUser);
  });

  it('logout clears user state and removes localStorage key', () => {
    localStorage.setItem(STORAGE_KEY, JSON.stringify(mockUser));
    const { result } = renderHook(() => useUser(), { wrapper });

    act(() => {
      result.current.logout();
    });

    expect(result.current.user).toBeNull();
    expect(localStorage.getItem(STORAGE_KEY)).toBeNull();
  });

  it('setUser(null) clears the user and localStorage', () => {
    const { result } = renderHook(() => useUser(), { wrapper });

    act(() => { result.current.setUser(mockUser); });
    act(() => { result.current.setUser(null); });

    expect(result.current.user).toBeNull();
    expect(localStorage.getItem(STORAGE_KEY)).toBeNull();
  });
});

describe('useUser outside UserProvider', () => {
  it('throws a helpful error when used outside the provider', () => {
    // Suppress the expected console.error from React
    const spy = vi.spyOn(console, 'error').mockImplementation(() => {});
    expect(() => renderHook(() => useUser())).toThrow(
      'useUser must be used within a UserProvider'
    );
    spy.mockRestore();
  });
});
