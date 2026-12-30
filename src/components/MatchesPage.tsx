import React, { useEffect, useState } from 'react';
import { Send } from 'lucide-react';
import { FIELD_LIMITS, MatchMessage, MatchRequest, MatchStatus } from '../types';
import { useAuth } from '../context/AuthContext';
import {
  sendMatchMessage,
  subscribeMatchMessages,
  updateMatchStatus,
} from '../lib/firestoreService';
import { formatRelativeDate, formatShortId } from '../lib/compatibility';
import { parseUserFacingError } from '../lib/firebase';

interface MatchesPageProps {
  matches: MatchRequest[];
  loading: boolean;
  onRefresh: () => Promise<void>;
  onGoDirectory: () => void;
}

const STATUS_LABEL: Record<MatchStatus, string> = {
  pending: 'Pending Review',
  accepted: 'Accepted',
  declined: 'Declined',
  cancelled: 'Cancelled',
  completed: 'Completed',
};

const STATUS_COLOR: Record<MatchStatus, string> = {
  pending: 'text-[#B45309]',
  accepted: 'text-[#0F766E]',
  declined: 'text-[#B91C1C]',
  cancelled: 'text-[#64748B]',
  completed: 'text-[#0F172A]',
};

export function MatchesPage({ matches, loading, onRefresh, onGoDirectory }: MatchesPageProps) {
  const { user, account, isAdmin, signInWithGoogle } = useAuth();
  const [selectedId, setSelectedId] = useState<string>('');
  const [messages, setMessages] = useState<MatchMessage[]>([]);
  const [draft, setDraft] = useState('');
  const [sending, setSending] = useState(false);
  const [updatingStatus, setUpdatingStatus] = useState(false);
  const [error, setError] = useState('');

  const activeMatch =
    matches.find((m) => m.id === selectedId) ?? (matches.length > 0 ? matches[0] : null);

  useEffect(() => {
    if (!activeMatch?.id || !user) {
      setMessages([]);
      return;
    }
    const unsub = subscribeMatchMessages(activeMatch.id, (list) => {
      setMessages(list);
    });
    return () => unsub();
  }, [activeMatch?.id, user]);

  const handleStatusChange = async (status: MatchStatus) => {
    if (!activeMatch) return;
    setError('');
    setUpdatingStatus(true);
    try {
      await updateMatchStatus(activeMatch.id, status);
      await onRefresh();
    } catch (err) {
      setError(parseUserFacingError(err));
    } finally {
      setUpdatingStatus(false);
    }
  };

  const handleSendMessage = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!activeMatch || !draft.trim()) return;
    setError('');
    setSending(true);
    try {
      const alias =
        user?.uid === activeMatch.donorUid
          ? activeMatch.donorAlias
          : user?.uid === activeMatch.patientUid
            ? activeMatch.patientAlias
            : account?.displayName || 'Coordinator';
      await sendMatchMessage(activeMatch.id, alias, draft);
      setDraft('');
    } catch (err) {
      setError(parseUserFacingError(err));
    } finally {
      setSending(false);
    }
  };

  if (!user) {
    return (
      <div className="max-w-3xl mx-auto px-6 py-20 text-center">
        <div className="bg-white border border-[#E2E8F0] rounded-xl p-10">
          <h1 className="text-2xl font-semibold text-[#0F172A] mb-3">
            Sign in to manage coordination matches
          </h1>
          <p className="text-sm text-[#475569] leading-relaxed max-w-md mx-auto mb-6">
            Match requests and private coordination messages are strictly limited to the donor,
            patient, and verified transplant coordinators.
          </p>
          <button
            type="button"
            onClick={signInWithGoogle}
            className="px-6 py-2.5 text-sm font-medium text-white bg-[#0F766E] hover:bg-[#115E59] rounded-lg whitespace-nowrap cursor-pointer"
          >
            Sign In with Google
          </button>
        </div>
      </div>
    );
  }

  if (loading) {
    return (
      <div className="max-w-7xl mx-auto px-6 py-10">
        <div className="h-8 bg-[#E2E8F0] rounded w-64 mb-6 animate-pulse" />
        <div className="bg-white border border-[#E2E8F0] rounded-xl h-96 animate-pulse" />
      </div>
    );
  }

  if (matches.length === 0) {
    return (
      <div className="max-w-3xl mx-auto px-6 py-20 text-center">
        <div className="bg-white border border-[#E2E8F0] rounded-xl p-10">
          <h1 className="text-2xl font-semibold text-[#0F172A] mb-3">
            No match requests yet
          </h1>
          <p className="text-sm text-[#475569] leading-relaxed max-w-md mx-auto mb-6">
            Browse compatible donor listings or patient transplant requests in the directory to
            start a private coordination thread.
          </p>
          <button
            type="button"
            onClick={onGoDirectory}
            className="px-6 py-2.5 text-sm font-medium text-white bg-[#0F766E] hover:bg-[#115E59] rounded-lg whitespace-nowrap cursor-pointer"
          >
            Open Directory
          </button>
        </div>
      </div>
    );
  }

  const isTerminal =
    activeMatch &&
    (activeMatch.status === 'declined' ||
      activeMatch.status === 'cancelled' ||
      activeMatch.status === 'completed');
  const isInitiator = activeMatch?.initiatorUid === user.uid;
  const isParticipant =
    activeMatch &&
    (activeMatch.donorUid === user.uid || activeMatch.patientUid === user.uid);
  const canRespondPending =
    activeMatch?.status === 'pending' && ((isParticipant && !isInitiator) || isAdmin);
  const canCancelPending =
    activeMatch?.status === 'pending' && (isInitiator || isAdmin);
  const canCompleteAccepted =
    activeMatch?.status === 'accepted' && (isParticipant || isAdmin);

  return (
    <div className="max-w-7xl mx-auto px-6 py-10 space-y-6">
      <div className="pb-6 border-b border-[#E2E8F0]">
        <h1 className="text-3xl font-semibold text-[#0F172A] tracking-tight">
          Coordination Matches
        </h1>
        <p className="text-sm text-[#475569] mt-1">
          Private threads linking compatible donors and patients for preliminary hospital
          coordination.
        </p>
      </div>

      {error && (
        <div className="text-sm text-[#B91C1C] bg-[#FEF2F2] border border-[#FECACA] rounded-lg px-4 py-3">
          {error}
        </div>
      )}

      <div className="bg-white border border-[#E2E8F0] rounded-xl overflow-hidden grid grid-cols-1 lg:grid-cols-12 min-h-[540px]">
        {/* Left thread list */}
        <aside className="lg:col-span-4 border-b lg:border-b-0 lg:border-r border-[#E2E8F0] divide-y divide-[#E2E8F0] max-h-[540px] overflow-y-auto">
          {matches.map((match) => {
            const selected = activeMatch?.id === match.id;
            return (
              <button
                key={match.id}
                type="button"
                onClick={() => setSelectedId(match.id)}
                className={`w-full text-left p-5 transition-colors cursor-pointer ${
                  selected ? 'bg-[#F0FDFA]' : 'hover:bg-[#F8FAFC]'
                }`}
              >
                <div className="flex items-center justify-between gap-2 mb-1">
                  <span className="text-xs font-mono tabular-nums text-[#64748B]">
                    #{formatShortId(match.id)}
                  </span>
                  <span className={`text-xs font-semibold ${STATUS_COLOR[match.status]}`}>
                    {STATUS_LABEL[match.status]}
                  </span>
                </div>
                <p className="text-sm font-semibold text-[#0F172A] truncate">
                  {match.donorAlias} → {match.patientAlias}
                </p>
                <p className="text-xs text-[#475569] mt-1 font-mono tabular-nums">
                  {match.organ} · {match.donorBloodGroup} → {match.patientBloodGroup}
                </p>
                <p className="text-xs text-[#64748B] mt-1">
                  {match.compatibilityLabel} · {formatRelativeDate(match.createdAt)}
                </p>
              </button>
            );
          })}
        </aside>

        {/* Right detail & messages */}
        <section className="lg:col-span-8 flex flex-col">
          {activeMatch && (
            <>
              <div className="p-6 border-b border-[#E2E8F0] flex flex-col sm:flex-row sm:items-center justify-between gap-4">
                <div>
                  <div className="flex flex-wrap items-center gap-x-2.5 gap-y-1">
                    <h2 className="text-lg font-semibold text-[#0F172A]">
                      {activeMatch.donorAlias} &amp; {activeMatch.patientAlias}
                    </h2>
                    <span className={`text-xs font-semibold ${STATUS_COLOR[activeMatch.status]}`}>
                      {STATUS_LABEL[activeMatch.status]}
                    </span>
                  </div>
                  <p className="text-xs text-[#475569] mt-1 font-mono tabular-nums">
                    {activeMatch.organ} · {activeMatch.donorBloodGroup} →{' '}
                    {activeMatch.patientBloodGroup} · {activeMatch.compatibilityLabel}
                  </p>
                </div>

                <div className="flex flex-wrap items-center gap-2">
                  {canRespondPending && (
                    <>
                      <button
                        type="button"
                        disabled={updatingStatus}
                        onClick={() => handleStatusChange('accepted')}
                        className="px-3.5 py-2 text-xs font-medium text-white bg-[#0F766E] hover:bg-[#115E59] rounded-lg whitespace-nowrap cursor-pointer disabled:opacity-60"
                      >
                        Accept Match
                      </button>
                      <button
                        type="button"
                        disabled={updatingStatus}
                        onClick={() => handleStatusChange('declined')}
                        className="px-3.5 py-2 text-xs font-medium text-[#B91C1C] border border-[#FECACA] hover:bg-[#FEF2F2] rounded-lg whitespace-nowrap cursor-pointer disabled:opacity-60"
                      >
                        Decline
                      </button>
                    </>
                  )}
                  {canCancelPending && (
                    <button
                      type="button"
                      disabled={updatingStatus}
                      onClick={() => handleStatusChange('cancelled')}
                      className="px-3.5 py-2 text-xs font-medium text-[#475569] border border-[#CBD5E1] hover:bg-[#F1F5F9] rounded-lg whitespace-nowrap cursor-pointer disabled:opacity-60"
                    >
                      Cancel Request
                    </button>
                  )}
                  {canCompleteAccepted && (
                    <>
                      <button
                        type="button"
                        disabled={updatingStatus}
                        onClick={() => handleStatusChange('completed')}
                        className="px-3.5 py-2 text-xs font-medium text-white bg-[#0F766E] hover:bg-[#115E59] rounded-lg whitespace-nowrap cursor-pointer disabled:opacity-60"
                      >
                        Mark Completed
                      </button>
                      <button
                        type="button"
                        disabled={updatingStatus}
                        onClick={() => handleStatusChange('cancelled')}
                        className="px-3.5 py-2 text-xs font-medium text-[#475569] border border-[#CBD5E1] hover:bg-[#F1F5F9] rounded-lg whitespace-nowrap cursor-pointer disabled:opacity-60"
                      >
                        Close
                      </button>
                    </>
                  )}
                </div>
              </div>

              {/* Initial coordination note */}
              <div className="px-6 py-4 bg-[#F8FAFC] border-b border-[#E2E8F0]">
                <p className="text-xs font-medium text-[#64748B] mb-1">Initial request note</p>
                <p className="text-sm text-[#334155] leading-relaxed">{activeMatch.note}</p>
              </div>

              {/* Messages */}
              <div className="flex-1 p-6 space-y-4 overflow-y-auto max-h-[320px]">
                {messages.length === 0 ? (
                  <p className="text-sm text-[#64748B] text-center py-8">
                    No messages yet. Coordinate hospital evaluation timing and next steps here.
                  </p>
                ) : (
                  messages.map((msg) => {
                    const isMine = msg.senderUid === user.uid;
                    return (
                      <div
                        key={msg.id}
                        className={`flex flex-col ${isMine ? 'items-end' : 'items-start'}`}
                      >
                        <div className="text-[11px] text-[#64748B] mb-1">
                          {msg.senderAlias} · {formatRelativeDate(msg.createdAt)}
                        </div>
                        <div
                          className={`max-w-[80%] px-4 py-2.5 rounded-xl text-sm leading-relaxed ${
                            isMine
                              ? 'bg-[#0F766E] text-white'
                              : 'bg-[#F1F5F9] text-[#0F172A]'
                          }`}
                        >
                          {msg.body}
                        </div>
                      </div>
                    );
                  })
                )}
              </div>

              {/* Composer */}
              <form
                onSubmit={handleSendMessage}
                className="p-4 border-t border-[#E2E8F0] flex items-center gap-2.5"
              >
                <input
                  type="text"
                  maxLength={FIELD_LIMITS.messageBodyMax}
                  disabled={Boolean(isTerminal) || sending}
                  value={draft}
                  onChange={(e) => setDraft(e.target.value)}
                  placeholder={
                    isTerminal
                      ? 'This coordination thread is closed.'
                      : 'Write a message (avoid sharing passwords or ID numbers)...'
                  }
                  className="flex-1 px-4 py-2.5 text-sm bg-white border border-[#CBD5E1] rounded-lg focus:outline-none focus:ring-2 focus:ring-[#0F766E]/30 focus:border-[#0F766E] disabled:bg-[#F8FAFC] disabled:text-[#94A3B8]"
                />
                <button
                  type="submit"
                  disabled={Boolean(isTerminal) || sending || !draft.trim()}
                  className="inline-flex items-center gap-1.5 px-4 py-2.5 text-sm font-medium text-white bg-[#0F766E] hover:bg-[#115E59] disabled:opacity-50 rounded-lg whitespace-nowrap cursor-pointer"
                >
                  <Send className="w-4 h-4" />
                  Send
                </button>
              </form>
            </>
          )}
        </section>
      </div>
    </div>
  );
}
