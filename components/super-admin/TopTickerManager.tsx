'use client';

import React, { useEffect, useState } from 'react';
import {
  Megaphone,
  Plus,
  Trash2,
  Radio,
  CheckCircle2,
  AlertCircle,
  Loader2,
  ExternalLink,
} from 'lucide-react';

interface TickerItem {
  id: string;
  icon: string;
  text: string;
  isMockCta?: boolean;
  href?: string;
}

interface TickerConfigState {
  isLive: boolean;
  liveText: string;
  liveBadge: string;
  liveLink: string;
  items: TickerItem[];
}

const ICON_PRESETS = ['📢', '🚀', '📝', '⚖️', '🎯', '🏆', '📍', '⭐', '📞', '🔴'];

export default function TopTickerManager() {
  const [config, setConfig] = useState<TickerConfigState>({
    isLive: false,
    liveText: '',
    liveBadge: 'LIVE',
    liveLink: '/exam',
    items: [],
  });
  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);
  const [toast, setToast] = useState<{ type: 'success' | 'error'; msg: string } | null>(null);

  // New announcement form
  const [newIcon, setNewIcon] = useState('📢');
  const [newText, setNewText] = useState('');
  const [newAction, setNewAction] = useState<'enquiry' | 'mock' | 'link'>('enquiry');
  const [newHref, setNewHref] = useState('');

  const showNotice = (type: 'success' | 'error', msg: string) => {
    setToast({ type, msg });
    setTimeout(() => setToast(null), 3500);
  };

  useEffect(() => {
    fetch('/api/live-ticker', { cache: 'no-store' })
      .then((r) => r.json())
      .then((data) => {
        if (data?.success && data.config) {
          setConfig({
            isLive: Boolean(data.config.isLive),
            liveText: data.config.liveText || '',
            liveBadge: data.config.liveBadge || 'LIVE',
            liveLink: data.config.liveLink || '/exam',
            items: Array.isArray(data.config.items) ? data.config.items : [],
          });
        }
      })
      .catch(() => showNotice('error', 'Failed to load top ticker configuration.'))
      .finally(() => setLoading(false));
  }, []);

  const persistConfig = async (nextConfig: TickerConfigState, successMsg: string) => {
    setSaving(true);
    try {
      const res = await fetch('/api/live-ticker', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(nextConfig),
      });
      const data = await res.json();
      if (!res.ok || !data.success) {
        throw new Error(data.message || 'Save failed');
      }
      setConfig({
        isLive: Boolean(data.config.isLive),
        liveText: data.config.liveText || '',
        liveBadge: data.config.liveBadge || 'LIVE',
        liveLink: data.config.liveLink || '/exam',
        items: Array.isArray(data.config.items) ? data.config.items : [],
      });
      if (typeof window !== 'undefined') {
        window.dispatchEvent(new Event('msi_live_ticker_updated'));
      }
      showNotice('success', successMsg);
    } catch (err: any) {
      showNotice('error', err?.message || 'Failed to save ticker.');
    } finally {
      setSaving(false);
    }
  };

  const handleAddItem = async (e: React.FormEvent) => {
    e.preventDefault();
    const cleanText = newText.trim();
    if (!cleanText) return;

    const item: TickerItem = {
      id: `t-${Date.now()}`,
      icon: newIcon.trim() || '📢',
      text: cleanText,
      ...(newAction === 'mock' ? { isMockCta: true } : {}),
      ...(newAction === 'link' && newHref.trim() ? { href: newHref.trim() } : {}),
    };

    const nextConfig: TickerConfigState = {
      ...config,
      items: [...config.items, item],
    };

    await persistConfig(nextConfig, 'Announcement added to top bar!');
    setNewText('');
    setNewHref('');
    setNewAction('enquiry');
  };

  const handleDeleteItem = async (id: string) => {
    const nextConfig: TickerConfigState = {
      ...config,
      items: config.items.filter((item) => item.id !== id),
    };
    await persistConfig(nextConfig, 'Announcement removed from top bar!');
  };

  const handleSaveLiveBanner = async (e: React.FormEvent) => {
    e.preventDefault();
    await persistConfig(config, 'Live ticker banner updated!');
  };

  if (loading) {
    return (
      <div className="flex items-center justify-center py-16 text-slate-500 gap-2 text-sm">
        <Loader2 className="w-5 h-5 animate-spin text-[#89190E]" />
        <span>Loading Top Announcement Ticker...</span>
      </div>
    );
  }

  return (
    <div className="space-y-6">
      {/* Header */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 pb-4 border-b border-slate-200 dark:border-white/10">
        <div>
          <span className="inline-flex items-center gap-1.5 text-[11px] font-bold uppercase tracking-wider text-[#89190E] bg-[#FFF3DD] px-3 py-1 rounded-full border border-[#EFC988] mb-2">
            <Megaphone className="w-3.5 h-3.5" />
            Website Top Bar
          </span>
          <h2 className="font-serif text-2xl font-bold text-[#10233F] dark:text-white">
            Top Announcement Ticker Manager
          </h2>
          <p className="text-xs text-slate-500 dark:text-slate-400 mt-1">
            Add or delete scrolling announcements shown at the very top of the website navbar.
          </p>
        </div>

        <div className="text-xs font-semibold text-slate-600 dark:text-slate-300 bg-slate-100 dark:bg-white/5 px-3.5 py-2 rounded-xl border border-slate-200 dark:border-white/10">
          Active Items: <strong className="text-[#89190E]">{config.items.length}</strong>
        </div>
      </div>

      {toast && (
        <div
          className={`flex items-center gap-2 px-4 py-3 rounded-xl text-xs font-bold border ${
            toast.type === 'success'
              ? 'bg-emerald-50 text-emerald-800 border-emerald-200'
              : 'bg-rose-50 text-rose-800 border-rose-200'
          }`}
        >
          {toast.type === 'success' ? (
            <CheckCircle2 className="w-4 h-4 shrink-0" />
          ) : (
            <AlertCircle className="w-4 h-4 shrink-0" />
          )}
          <span>{toast.msg}</span>
        </div>
      )}

      {/* Add New Announcement Form */}
      <form
        onSubmit={handleAddItem}
        className="p-5 rounded-2xl bg-[#FFF9EF] dark:bg-white/5 border border-[#E8DCCB] dark:border-white/10 space-y-4"
      >
        <h3 className="text-sm font-bold text-[#10233F] dark:text-white flex items-center gap-2">
          <Plus className="w-4 h-4 text-[#89190E]" />
          <span>Add New Top Bar Announcement</span>
        </h3>

        <div className="grid grid-cols-1 md:grid-cols-12 gap-3">
          {/* Icon Picker */}
          <div className="md:col-span-2">
            <label className="block text-[11px] font-bold uppercase text-slate-600 dark:text-slate-300 mb-1">
              Icon / Emoji
            </label>
            <div className="flex items-center gap-1.5">
              <input
                type="text"
                value={newIcon}
                onChange={(e) => setNewIcon(e.target.value)}
                maxLength={4}
                className="w-14 h-10 px-2 text-center rounded-xl border border-[#E8DCCB] bg-white text-base"
              />
              <select
                value={newIcon}
                onChange={(e) => setNewIcon(e.target.value)}
                className="flex-1 h-10 px-2 rounded-xl border border-[#E8DCCB] bg-white text-xs text-[#10233F]"
              >
                {ICON_PRESETS.map((ic) => (
                  <option key={ic} value={ic}>
                    {ic}
                  </option>
                ))}
              </select>
            </div>
          </div>

          {/* Announcement Text */}
          <div className="md:col-span-6">
            <label className="block text-[11px] font-bold uppercase text-slate-600 dark:text-slate-300 mb-1">
              Announcement Text *
            </label>
            <input
              type="text"
              required
              value={newText}
              onChange={(e) => setNewText(e.target.value)}
              placeholder="e.g. ADMISSIONS OPEN 2026–2027: PCS-J & CLAT BATCHES"
              className="w-full h-10 px-3.5 rounded-xl border border-[#E8DCCB] bg-white text-xs text-[#10233F] focus:outline-none focus:border-[#89190E]"
            />
          </div>

          {/* Click Action */}
          <div className="md:col-span-4">
            <label className="block text-[11px] font-bold uppercase text-slate-600 dark:text-slate-300 mb-1">
              On Click Action
            </label>
            <select
              value={newAction}
              onChange={(e) => setNewAction(e.target.value as 'enquiry' | 'mock' | 'link')}
              className="w-full h-10 px-3 rounded-xl border border-[#E8DCCB] bg-white text-xs text-[#10233F] focus:outline-none focus:border-[#89190E]"
            >
              <option value="enquiry">Open Admissions Enquiry Modal</option>
              <option value="mock">Open Free Mock Test Modal</option>
              <option value="link">Open Custom URL / Page</option>
            </select>
          </div>
        </div>

        {newAction === 'link' && (
          <div>
            <label className="block text-[11px] font-bold uppercase text-slate-600 dark:text-slate-300 mb-1">
              Target URL (e.g. /courses or https://...)
            </label>
            <input
              type="text"
              required
              value={newHref}
              onChange={(e) => setNewHref(e.target.value)}
              placeholder="/courses"
              className="w-full h-10 px-3.5 rounded-xl border border-[#E8DCCB] bg-white text-xs text-[#10233F] focus:outline-none focus:border-[#89190E]"
            />
          </div>
        )}

        <div className="flex justify-end">
          <button
            type="submit"
            disabled={saving || !newText.trim()}
            className="h-10 px-5 rounded-xl bg-[#89190E] hover:bg-[#65130D] text-white font-bold text-xs flex items-center gap-2 transition-all cursor-pointer disabled:opacity-50"
          >
            <Plus className="w-4 h-4" />
            <span>{saving ? 'Saving...' : 'Add to Top Bar'}</span>
          </button>
        </div>
      </form>

      {/* Current Ticker Items List */}
      <div className="space-y-2.5">
        <h3 className="text-sm font-bold text-[#10233F] dark:text-white">
          Current Top Bar Announcements ({config.items.length})
        </h3>

        {config.items.length === 0 ? (
          <div className="p-8 rounded-2xl border border-dashed border-slate-300 dark:border-white/15 text-center text-xs text-slate-500">
            No announcements in the top bar right now. Add one above to display it on the website.
          </div>
        ) : (
          <div className="divide-y divide-slate-200 dark:divide-white/10 rounded-2xl border border-slate-200 dark:border-white/10 bg-white dark:bg-white/5 overflow-hidden">
            {config.items.map((item, idx) => (
              <div
                key={item.id || idx}
                className="flex items-center justify-between gap-4 px-4 py-3 hover:bg-slate-50 dark:hover:bg-white/5 transition-colors"
              >
                <div className="flex items-center gap-3 min-w-0">
                  <span className="text-base shrink-0">{item.icon}</span>
                  <div className="min-w-0">
                    <p className="text-xs font-bold text-[#10233F] dark:text-white truncate">
                      {item.text}
                    </p>
                    <div className="flex items-center gap-2 mt-0.5 text-[10px] text-slate-500">
                      {item.isMockCta ? (
                        <span className="px-2 py-0.5 rounded-full bg-amber-100 text-amber-800 font-bold">
                          Opens Free Mock Test Modal
                        </span>
                      ) : item.href ? (
                        <span className="inline-flex items-center gap-1 px-2 py-0.5 rounded-full bg-indigo-100 text-indigo-800 font-bold">
                          <ExternalLink className="w-2.5 h-2.5" />
                          {item.href}
                        </span>
                      ) : (
                        <span className="px-2 py-0.5 rounded-full bg-slate-100 text-slate-700 font-semibold">
                          Opens Enquiry Modal
                        </span>
                      )}
                    </div>
                  </div>
                </div>

                <button
                  type="button"
                  disabled={saving}
                  onClick={() => handleDeleteItem(item.id)}
                  className="p-2 rounded-xl text-rose-600 hover:bg-rose-50 dark:hover:bg-rose-500/10 transition-colors cursor-pointer shrink-0 disabled:opacity-50"
                  title="Delete announcement"
                >
                  <Trash2 className="w-4 h-4" />
                </button>
              </div>
            ))}
          </div>
        )}
      </div>

      {/* Live Broadcast Highlight Toggle */}
      <form
        onSubmit={handleSaveLiveBanner}
        className="p-5 rounded-2xl bg-slate-50 dark:bg-white/5 border border-slate-200 dark:border-white/10 space-y-4"
      >
        <div className="flex items-center justify-between">
          <div className="flex items-center gap-2">
            <Radio className="w-4 h-4 text-rose-600" />
            <h3 className="text-sm font-bold text-[#10233F] dark:text-white">
              Priority Live Broadcast Highlight
            </h3>
          </div>
          <label className="inline-flex items-center gap-2 text-xs font-bold cursor-pointer">
            <input
              type="checkbox"
              checked={config.isLive}
              onChange={(e) => setConfig({ ...config, isLive: e.target.checked })}
              className="w-4 h-4 accent-[#89190E]"
            />
            <span>Show Live Highlight</span>
          </label>
        </div>

        <div className="grid grid-cols-1 sm:grid-cols-12 gap-3">
          <div className="sm:col-span-2">
            <label className="block text-[11px] font-bold uppercase text-slate-600 mb-1">
              Badge
            </label>
            <input
              type="text"
              value={config.liveBadge}
              onChange={(e) => setConfig({ ...config, liveBadge: e.target.value })}
              className="w-full h-10 px-3 rounded-xl border border-slate-200 bg-white text-xs text-[#10233F]"
            />
          </div>
          <div className="sm:col-span-6">
            <label className="block text-[11px] font-bold uppercase text-slate-600 mb-1">
              Live Broadcast Text
            </label>
            <input
              type="text"
              value={config.liveText}
              onChange={(e) => setConfig({ ...config, liveText: e.target.value })}
              className="w-full h-10 px-3 rounded-xl border border-slate-200 bg-white text-xs text-[#10233F]"
            />
          </div>
          <div className="sm:col-span-4">
            <label className="block text-[11px] font-bold uppercase text-slate-600 mb-1">
              Redirect Link
            </label>
            <input
              type="text"
              value={config.liveLink}
              onChange={(e) => setConfig({ ...config, liveLink: e.target.value })}
              className="w-full h-10 px-3 rounded-xl border border-slate-200 bg-white text-xs text-[#10233F]"
            />
          </div>
        </div>

        <div className="flex justify-end">
          <button
            type="submit"
            disabled={saving}
            className="h-9 px-4 rounded-xl bg-[#10233F] hover:bg-[#1a345c] text-white font-bold text-xs cursor-pointer disabled:opacity-50"
          >
            {saving ? 'Saving...' : 'Save Live Highlight'}
          </button>
        </div>
      </form>
    </div>
  );
}
