import React, { useEffect, useState } from 'react';
import { Bookmark, Send, Trash2 } from 'lucide-react';
import { BotInquiry, FIELD_LIMITS, INQUIRY_TOPICS, InquiryTopic } from '../types';
import { useAuth } from '../context/AuthContext';
import { deleteBotInquiry, fetchBotInquiries, saveBotInquiry } from '../lib/firestoreService';
import { formatRelativeDate } from '../lib/compatibility';
import { parseUserFacingError } from '../lib/firebase';

interface ChatMessage {
  id: string;
  role: 'user' | 'assistant';
  text: string;
  topic: InquiryTopic;
  saved?: boolean;
  questionRef?: string;
}

const STARTER_DOUBTS: Array<{ topic: InquiryTopic; text: string }> = [
  { topic: 'Eligibility', text: 'Who is eligible to become a living kidney donor?' },
  { topic: 'Compatibility', text: 'How does blood group and HLA cross-matching work?' },
  { topic: 'Recovery', text: 'What is the typical recovery time after donating a liver lobe?' },
  { topic: 'Legal & Safety', text: 'Is organ donation safe and strictly free of payment?' },
  { topic: 'Process', text: 'How do donors and patients connect safely on this platform?' },
];

export function InquiryBotPage() {
  const { user } = useAuth();
  const [topic, setTopic] = useState<InquiryTopic>('General');
  const [question, setQuestion] = useState('');
  const [asking, setAsking] = useState(false);
  const [error, setError] = useState('');
  const [messages, setMessages] = useState<ChatMessage[]>([
    {
      id: 'welcome',
      role: 'assistant',
      topic: 'General',
      text: 'Welcome to the Organ Donation Platform Inquiry Bot. Ask any doubt about donor eligibility, blood-group compatibility, surgery recovery, legal safeguards, or how to coordinate with a patient and hospital.',
    },
  ]);

  const [savedHistory, setSavedHistory] = useState<BotInquiry[]>([]);
  const [loadingHistory, setLoadingHistory] = useState(false);
  const [savingId, setSavingId] = useState<string | null>(null);

  const loadHistory = async () => {
    if (!user) {
      setSavedHistory([]);
      return;
    }
    setLoadingHistory(true);
    try {
      const list = await fetchBotInquiries(user.uid);
      setSavedHistory(list);
    } catch {
      // Non-blocking history read
    } finally {
      setLoadingHistory(false);
    }
  };

  useEffect(() => {
    loadHistory();
  }, [user?.uid]);

  const submitQuestion = async (rawQuestion: string, selectedTopic: InquiryTopic) => {
    const trimmed = rawQuestion.trim();
    if (!trimmed || asking) return;
    setError('');
    setAsking(true);

    const userMsg: ChatMessage = {
      id: `u-${Date.now()}`,
      role: 'user',
      text: trimmed,
      topic: selectedTopic,
    };

    const historyPayload = messages
      .filter((m) => m.id !== 'welcome')
      .slice(-8)
      .map((m) => ({ role: m.role, text: m.text }));

    setMessages((prev) => [...prev, userMsg]);
    setQuestion('');

    try {
      const res = await fetch('/api/bot/inquire', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          question: trimmed,
          topic: selectedTopic,
          history: historyPayload,
        }),
      });
      const data = (await res.json()) as {
        answer?: string;
        topic?: InquiryTopic;
        error?: string;
      };
      if (!res.ok || !data.answer) {
        throw new Error(data.error || 'Unable to get a response right now.');
      }

      const assistantMsg: ChatMessage = {
        id: `a-${Date.now()}`,
        role: 'assistant',
        text: data.answer,
        topic: data.topic ?? selectedTopic,
        questionRef: trimmed,
      };
      setMessages((prev) => [...prev, assistantMsg]);
    } catch (err) {
      setError(parseUserFacingError(err));
    } finally {
      setAsking(false);
    }
  };

  const handleSave = async (msg: ChatMessage) => {
    if (!user || !msg.questionRef || msg.saved) return;
    setError('');
    setSavingId(msg.id);
    try {
      await saveBotInquiry({
        question: msg.questionRef,
        answer: msg.text,
        topic: msg.topic,
      });
      setMessages((prev) =>
        prev.map((m) => (m.id === msg.id ? { ...m, saved: true } : m))
      );
      await loadHistory();
    } catch (err) {
      setError(parseUserFacingError(err));
    } finally {
      setSavingId(null);
    }
  };

  const handleDeleteSaved = async (id: string) => {
    try {
      await deleteBotInquiry(id);
      setSavedHistory((prev) => prev.filter((item) => item.id !== id));
    } catch (err) {
      setError(parseUserFacingError(err));
    }
  };

  const renderLines = (text: string) => {
    return text.split('\n').map((line, idx) => {
      const cleaned = line.replace(/\*\*/g, '').trim();
      if (!cleaned) return <div key={idx} className="h-2" />;
      if (cleaned.startsWith('- ') || cleaned.startsWith('* ')) {
        return (
          <li key={idx} className="ml-4 list-disc">
            {cleaned.slice(2)}
          </li>
        );
      }
      return (
        <p key={idx} className="leading-relaxed">
          {cleaned}
        </p>
      );
    });
  };

  return (
    <div className="max-w-7xl mx-auto px-6 py-10 space-y-6">
      <div className="pb-6 border-b border-[#E2E8F0]">
        <h1 className="text-3xl font-semibold text-[#0F172A] tracking-tight">
          Organ Donation Inquiry Bot
        </h1>
        <p className="text-sm text-[#475569] mt-1">
          Ask doubts about eligibility, compatibility, recovery, and safety in plain language. Final
          medical decisions always require a licensed transplant physician.
        </p>
      </div>

      {error && (
        <div className="text-sm text-[#B91C1C] bg-[#FEF2F2] border border-[#FECACA] rounded-lg px-4 py-3">
          {error}
        </div>
      )}

      <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 items-start">
        {/* Main chat column */}
        <section className="lg:col-span-8 bg-white border border-[#E2E8F0] rounded-xl flex flex-col min-h-[560px]">
          {/* Topic segmented tabs */}
          <div className="px-5 py-3.5 border-b border-[#E2E8F0] flex flex-wrap items-center gap-1.5">
            {INQUIRY_TOPICS.map((item) => {
              const active = topic === item;
              return (
                <button
                  key={item}
                  type="button"
                  onClick={() => setTopic(item)}
                  className={`px-3 py-1.5 text-xs font-medium rounded-md transition-colors whitespace-nowrap cursor-pointer ${
                    active
                      ? 'bg-[#0F766E] text-white'
                      : 'bg-[#F1F5F9] text-[#475569] hover:text-[#0F172A]'
                  }`}
                >
                  {item}
                </button>
              );
            })}
          </div>

          {/* Starter questions */}
          {messages.length <= 1 && (
            <div className="px-6 py-4 bg-[#F8FAFC] border-b border-[#E2E8F0]">
              <p className="text-xs font-medium text-[#64748B] mb-2.5">Common questions</p>
              <div className="flex flex-wrap gap-2">
                {STARTER_DOUBTS.map((doubt) => (
                  <button
                    key={doubt.text}
                    type="button"
                    onClick={() => {
                      setTopic(doubt.topic);
                      submitQuestion(doubt.text, doubt.topic);
                    }}
                    className="text-left px-3 py-2 text-xs text-[#334155] bg-white border border-[#CBD5E1] hover:border-[#0F766E] hover:text-[#0F766E] rounded-lg transition-colors cursor-pointer"
                  >
                    {doubt.text}
                  </button>
                ))}
              </div>
            </div>
          )}

          {/* Message stream */}
          <div className="flex-1 p-6 space-y-5 overflow-y-auto max-h-[420px]">
            {messages.map((msg) => {
              const isUser = msg.role === 'user';
              return (
                <div
                  key={msg.id}
                  className={`flex flex-col ${isUser ? 'items-end' : 'items-start'}`}
                >
                  <div className="flex items-center gap-2 text-[11px] text-[#64748B] mb-1">
                    <span>{isUser ? 'You' : 'Inquiry Bot'}</span>
                    <span aria-hidden="true">·</span>
                    <span>{msg.topic}</span>
                  </div>
                  <div
                    className={`max-w-[88%] rounded-xl px-4 py-3 text-sm space-y-1.5 ${
                      isUser
                        ? 'bg-[#0F766E] text-white'
                        : 'bg-[#F1F5F9] text-[#0F172A]'
                    }`}
                  >
                    {renderLines(msg.text)}
                  </div>
                  {!isUser && msg.questionRef && user && (
                    <button
                      type="button"
                      disabled={msg.saved || savingId === msg.id}
                      onClick={() => handleSave(msg)}
                      className="mt-1.5 inline-flex items-center gap-1 text-xs font-medium text-[#0F766E] hover:text-[#115E59] disabled:text-[#64748B] cursor-pointer"
                    >
                      <Bookmark className="w-3.5 h-3.5" />
                      {msg.saved
                        ? 'Saved to your private history'
                        : savingId === msg.id
                          ? 'Saving...'
                          : 'Save answer'}
                    </button>
                  )}
                </div>
              );
            })}
            {asking && (
              <div className="flex flex-col items-start">
                <div className="text-[11px] text-[#64748B] mb-1">Inquiry Bot</div>
                <div className="bg-[#F1F5F9] text-[#475569] rounded-xl px-4 py-3 text-sm">
                  Preparing your answer...
                </div>
              </div>
            )}
          </div>

          {/* Input composer */}
          <form
            onSubmit={(e) => {
              e.preventDefault();
              submitQuestion(question, topic);
            }}
            className="p-4 border-t border-[#E2E8F0] flex items-center gap-2.5"
          >
            <input
              type="text"
              maxLength={FIELD_LIMITS.inquiryQuestionMax}
              value={question}
              disabled={asking}
              onChange={(e) => setQuestion(e.target.value)}
              placeholder="Ask a doubt about organ donation, blood types, or recovery..."
              className="flex-1 px-4 py-2.5 text-sm bg-white border border-[#CBD5E1] rounded-lg focus:outline-none focus:ring-2 focus:ring-[#0F766E]/30 focus:border-[#0F766E]"
            />
            <button
              type="submit"
              disabled={asking || !question.trim()}
              className="inline-flex items-center gap-1.5 px-5 py-2.5 text-sm font-medium text-white bg-[#0F766E] hover:bg-[#115E59] disabled:opacity-50 rounded-lg whitespace-nowrap cursor-pointer"
            >
              <Send className="w-4 h-4" />
              Ask
            </button>
          </form>
        </section>

        {/* Right saved Q&A sidebar */}
        <aside className="lg:col-span-4 bg-white border border-[#E2E8F0] rounded-xl p-6 space-y-4">
          <div>
            <h2 className="text-base font-semibold text-[#0F172A]">Saved Answers</h2>
            <p className="text-xs text-[#64748B] mt-0.5">
              Stored privately in your Firebase account.
            </p>
          </div>

          {!user ? (
            <p className="text-sm text-[#475569] py-4">
              Sign in to bookmark important answers and revisit them anytime.
            </p>
          ) : loadingHistory ? (
            <div className="space-y-3 animate-pulse">
              <div className="h-16 bg-[#F1F5F9] rounded-lg" />
              <div className="h-16 bg-[#F1F5F9] rounded-lg" />
            </div>
          ) : savedHistory.length === 0 ? (
            <p className="text-sm text-[#64748B] py-4">
              No saved answers yet. Click &ldquo;Save answer&rdquo; beneath any bot reply to keep it
              here.
            </p>
          ) : (
            <div className="divide-y divide-[#E2E8F0]">
              {savedHistory.map((item) => (
                <div key={item.id} className="py-3.5 first:pt-0 last:pb-0 space-y-1.5">
                  <div className="flex items-start justify-between gap-2">
                    <p className="text-xs font-semibold text-[#0F172A] leading-snug">
                      {item.question}
                    </p>
                    <button
                      type="button"
                      onClick={() => handleDeleteSaved(item.id)}
                      aria-label="Delete saved inquiry"
                      className="text-[#94A3B8] hover:text-[#B91C1C] shrink-0 cursor-pointer"
                    >
                      <Trash2 className="w-3.5 h-3.5" />
                    </button>
                  </div>
                  <p className="text-xs text-[#475569] line-clamp-3 leading-relaxed">
                    {item.answer.replace(/\*\*/g, '')}
                  </p>
                  <p className="text-[11px] text-[#64748B]">
                    {item.topic} · {formatRelativeDate(item.createdAt)}
                  </p>
                </div>
              ))}
            </div>
          )}
        </aside>
      </div>
    </div>
  );
}
