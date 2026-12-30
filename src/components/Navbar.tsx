import React from 'react';
import { useAuth } from '../context/AuthContext';
import { GoogleSignInButton } from './GoogleSignInButton';

export type AppView = 'home' | 'directory' | 'matches' | 'bot' | 'profile';

interface NavbarProps {
  activeView: AppView;
  onNavigate: (view: AppView) => void;
  onOpenRegister: () => void;
}

const NAV_ITEMS: Array<{ id: AppView; label: string }> = [
  { id: 'home', label: 'Overview' },
  { id: 'directory', label: 'Directory' },
  { id: 'matches', label: 'Matches' },
  { id: 'bot', label: 'Inquiry Bot' },
  { id: 'profile', label: 'My Profile' },
];

export function Navbar({ activeView, onNavigate, onOpenRegister }: NavbarProps) {
  const { user } = useAuth();

  return (
    <header className="sticky top-0 z-40 bg-white/95 backdrop-blur-sm border-b border-[#E2E8F0]">
      <div className="max-w-7xl mx-auto px-6 h-16 flex items-center justify-between gap-8">
        {/* Zone 1: Single text element wordmark */}
        <button
          type="button"
          onClick={() => onNavigate('home')}
          className="text-lg font-semibold tracking-tight text-[#0F172A] hover:text-[#0F766E] transition-colors whitespace-nowrap shrink-0 cursor-pointer"
        >
          Organ Donation Platform
        </button>

        {/* Zone 2: 5 clean single-line navigation links */}
        <nav
          aria-label="Primary navigation"
          className="hidden md:flex items-center gap-6 text-sm font-medium text-[#475569]"
        >
          {NAV_ITEMS.map((item) => {
            const isActive = activeView === item.id;
            return (
              <button
                key={item.id}
                type="button"
                onClick={() => onNavigate(item.id)}
                className={`relative py-1 transition-colors whitespace-nowrap shrink-0 cursor-pointer ${
                  isActive
                    ? 'text-[#0F766E] after:absolute after:left-0 after:right-0 after:-bottom-[18px] after:h-[2px] after:bg-[#0F766E]'
                    : 'hover:text-[#0F172A]'
                }`}
              >
                {item.label}
              </button>
            );
          })}
        </nav>

        {/* Zone 3: 1 primary action */}
        <div className="flex items-center shrink-0">
          {user ? (
            <button
              type="button"
              onClick={onOpenRegister}
              className="px-4 py-2 text-sm font-medium text-white bg-[#0F766E] hover:bg-[#115E59] rounded-lg transition-colors whitespace-nowrap shrink-0 cursor-pointer focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-offset-2 focus-visible:ring-[#0F766E]"
            >
              Register Now
            </button>
          ) : (
            <GoogleSignInButton label="Sign in with Google" variant="primary" />
          )}
        </div>
      </div>

      {/* Compact mobile navigation row */}
      <div className="md:hidden border-t border-[#E2E8F0] px-4 overflow-x-auto">
        <div className="flex items-center gap-5 h-11 text-xs font-medium text-[#475569]">
          {NAV_ITEMS.map((item) => {
            const isActive = activeView === item.id;
            return (
              <button
                key={item.id}
                type="button"
                onClick={() => onNavigate(item.id)}
                className={`whitespace-nowrap shrink-0 py-1 ${
                  isActive ? 'text-[#0F766E] font-semibold' : 'hover:text-[#0F172A]'
                }`}
              >
                {item.label}
              </button>
            );
          })}
        </div>
      </div>
    </header>
  );
}
