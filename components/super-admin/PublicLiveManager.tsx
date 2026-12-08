'use client';

import React, { useEffect, useState } from 'react';
import {
  Radio,
  Save,
  CheckCircle2,
  AlertTriangle,
  ExternalLink,
  Eye,
  EyeOff,
  Bell,
  Link2,
  Loader2,
} from 'lucide-react';
import { buildYouTubeEmbedUrl, extractYouTubeVideoId, PublicLiveSettings } from '@/lib/publicLive';

export default function PublicLiveManager() {
  const [form, setForm] = useState<PublicLiveSettings>({
    is_menu_enabled: true,
    is_published: true,
    title: '',
    youtube_url: '',
    youtube_video_id: '',
    description: '',
    popup_enabled: false,
    updated_at: '',
    updated_by: null,
  });
  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [success, setSuccess] = useState<string | null>(null);

  useEffect(() => {
    fetch('/api/admin/public-live', {
      headers: { 'x-msi-admin-role': 'super_admin' },
    })
      .then((r) => (r.ok ? r.json() : null))
      .then((data) => {
        if (data) {
          setForm({
            is_menu_enabled: Boolean(data.is_menu_enabled),
            is_published: Boolean(data.is_published),
            title: data.title || '',
            youtube_url: data.youtube_url || '',
            youtube_video_id: data.youtube_video_id || '',
            description: data.description || '',
            popup_enabled: Boolean(data.popup_enabled),
            updated_at: data.updated_at || '',
            updated_by: data.updated_by || null,
          });
        }
      })
      .catch(() => setError('Failed to load Public Live settings.'))
      .finally(() => setLoading(false));
  }, []);

  const derivedVideoId = extractYouTubeVideoId(form.youtube_url);
  const previewEmbedUrl = derivedVideoId ? buildYouTubeEmbedUrl(derivedVideoId) : '';

  const handleSave = async (e: React.FormEvent) => {
    e.preventDefault();
    setError(null);
    setSuccess(null);

    if (form.youtube_url.trim() && !derivedVideoId) {
      setError('Invalid YouTube URL. Supported: youtube.com/live/..., youtube.com/watch?v=..., youtu.be/...');
      return;
    }
    if (form.is_published && (!form.youtube_url.trim() || !form.title.trim())) {
      setError('Both Live Title and a valid YouTube URL are required to publish.');
      return;
    }

    setSaving(true);
    try {
      const res = await fetch('/api/admin/public-live', {
        method: 'PUT',
        headers: {
          'Content-Type': 'application/json',
          'x-msi-admin-role': 'super_admin',
        },
        body: JSON.stringify({
          is_menu_enabled: form.is_menu_enabled,
          is_published: form.is_published,
          title: form.title,
          youtube_url: form.youtube_url,
          description: form.description,
          popup_enabled: form.popup_enabled,
          updated_by: 'super-admin',
        }),
      });
      const data = await res.json();
      if (!res.ok) {
        setError(data?.error || 'Failed to save Public Live settings.');
        return;
      }
      if (data.settings) {
        setForm((prev) => ({
          ...prev,
          ...data.settings,
          description: data.settings.description || '',
        }));
      }
      if (typeof window !== 'undefined') {
        window.dispatchEvent(new Event('msi_public_live_updated'));
      }
      setSuccess('Public Live settings saved successfully.');
    } catch {
      setError('Network error while saving Public Live settings.');
    } finally {
      setSaving(false);
    }
  };

  if (loading) {
    return (
      <div className="py-16 flex items-center justify-center gap-2 text-sm text-slate-500">
        <Loader2 className="w-4 h-4 animate-spin" />
        Loading Public Live settings…
      </div>
    );
  }

  const publicVisible = form.is_menu_enabled && form.is_published && Boolean(derivedVideoId);

  return (
    <div className="max-w-4xl space-y-6">
      {/* Header */}
      <div className="flex flex-wrap items-center justify-between gap-4">
        <div>
          <div className="flex items-center gap-2">
            <span className="p-2 rounded-xl bg-[#89190E]/10 text-[#89190E]">
              <Radio className="w-5 h-5" />
            </span>
            <div>
              <h2 className="text-xl font-bold text-[#10233F]">Website Content → Public Live</h2>
              <p className="text-xs text-[#526174]">
                Publish MSI YouTube Live broadcasts directly on the public website without student login.
              </p>
            </div>
          </div>
        </div>

        <a
          href="/live"
          target="_blank"
          rel="noopener noreferrer"
          className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-xl border border-[#E8DCCB] bg-white hover:bg-[#FFF9EF] text-xs font-bold text-[#10233F]"
        >
          <ExternalLink className="w-3.5 h-3.5 text-[#89190E]" />
          Open /live Page
        </a>
      </div>

      {/* Live Status Banner */}
      <div
        className={`p-4 rounded-2xl border text-xs flex flex-wrap items-center justify-between gap-2 ${
          publicVisible
            ? 'bg-emerald-50 border-emerald-200 text-emerald-900'
            : 'bg-amber-50 border-amber-200 text-amber-900'
        }`}
      >
        <div className="flex items-center gap-2">
          {publicVisible ? <Eye className="w-4 h-4 text-emerald-600" /> : <EyeOff className="w-4 h-4 text-amber-600" />}
          <span>
            {publicVisible
              ? 'LIVE is visible in the public navbar and the broadcast player is publicly active.'
              : form.is_menu_enabled && !form.is_published
              ? 'Enable LIVE Menu is ON, but Publish Live is OFF — navbar LIVE stays hidden so visitors never see a broken player.'
              : 'Public LIVE broadcast is currently hidden from the website.'}
          </span>
        </div>
        {form.updated_at && (
          <span className="text-[11px] opacity-75">
            Updated: {new Date(form.updated_at).toLocaleString()}
          </span>
        )}
      </div>

      {error && (
        <div className="p-3.5 rounded-xl bg-rose-50 border border-rose-200 text-rose-800 text-xs font-medium flex items-center gap-2">
          <AlertTriangle className="w-4 h-4 shrink-0 text-rose-600" />
          <span>{error}</span>
        </div>
      )}
      {success && (
        <div className="p-3.5 rounded-xl bg-emerald-50 border border-emerald-200 text-emerald-800 text-xs font-medium flex items-center gap-2">
          <CheckCircle2 className="w-4 h-4 shrink-0 text-emerald-600" />
          <span>{success}</span>
        </div>
      )}

      <form onSubmit={handleSave} className="space-y-5 bg-white border border-[#E8DCCB] rounded-2xl p-6 shadow-xs">
        {/* Independent Toggles */}
        <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
          <label className="flex items-start justify-between gap-3 p-4 rounded-xl border border-[#E8DCCB] bg-[#FFF9EF]/60 cursor-pointer">
            <div>
              <div className="text-xs font-bold text-[#10233F]">Enable LIVE Menu</div>
              <div className="text-[11px] text-[#526174] mt-0.5">
                Show or hide LIVE in the public navbar.
              </div>
            </div>
            <input
              type="checkbox"
              checked={form.is_menu_enabled}
              onChange={(e) => setForm({ ...form, is_menu_enabled: e.target.checked })}
              className="mt-1 h-4 w-4 accent-[#89190E]"
            />
          </label>

          <label className="flex items-start justify-between gap-3 p-4 rounded-xl border border-[#E8DCCB] bg-[#FFF9EF]/60 cursor-pointer">
            <div>
              <div className="text-xs font-bold text-[#10233F]">Publish Live</div>
              <div className="text-[11px] text-[#526174] mt-0.5">
                Make the embedded YouTube player publicly accessible.
              </div>
            </div>
            <input
              type="checkbox"
              checked={form.is_published}
              onChange={(e) => setForm({ ...form, is_published: e.target.checked })}
              className="mt-1 h-4 w-4 accent-[#89190E]"
            />
          </label>

          <label className="flex items-start justify-between gap-3 p-4 rounded-xl border border-[#E8DCCB] bg-[#FFF9EF]/60 cursor-pointer">
            <div>
              <div className="text-xs font-bold text-[#10233F] flex items-center gap-1">
                <Bell className="w-3.5 h-3.5 text-[#89190E]" />
                Popup Announcement
              </div>
              <div className="text-[11px] text-[#526174] mt-0.5">
                Show a Watch Live popup on the homepage.
              </div>
            </div>
            <input
              type="checkbox"
              checked={form.popup_enabled}
              onChange={(e) => setForm({ ...form, popup_enabled: e.target.checked })}
              className="mt-1 h-4 w-4 accent-[#89190E]"
            />
          </label>
        </div>

        {/* Title & YouTube URL */}
        <div className="space-y-4">
          <div>
            <label className="block text-xs font-bold text-[#10233F] mb-1.5">Live Title</label>
            <input
              type="text"
              value={form.title}
              onChange={(e) => setForm({ ...form, title: e.target.value })}
              placeholder="e.g. 24 Hours CLAT Preparation Marathon"
              className="w-full px-3.5 py-2.5 rounded-xl border border-[#E8DCCB] text-sm text-[#10233F] focus:outline-none focus:border-[#89190E]"
            />
          </div>

          <div>
            <label className="block text-xs font-bold text-[#10233F] mb-1.5">YouTube URL</label>
            <div className="relative">
              <Link2 className="w-4 h-4 text-slate-400 absolute left-3.5 top-3" />
              <input
                type="url"
                value={form.youtube_url}
                onChange={(e) => setForm({ ...form, youtube_url: e.target.value })}
                placeholder="https://www.youtube.com/live/YOfBe482KnU?si=..."
                className="w-full pl-10 pr-3.5 py-2.5 rounded-xl border border-[#E8DCCB] text-sm text-[#10233F] font-mono focus:outline-none focus:border-[#89190E]"
              />
            </div>
            {form.youtube_url.trim() && (
              <p className={`text-[11px] mt-1 ${derivedVideoId ? 'text-emerald-700' : 'text-rose-600'}`}>
                {derivedVideoId
                  ? `Extracted Video ID: ${derivedVideoId} → ${previewEmbedUrl}`
                  : 'Invalid YouTube link. Use youtube.com/live/ID, youtube.com/watch?v=ID, or youtu.be/ID.'}
              </p>
            )}
          </div>

          <div>
            <label className="block text-xs font-bold text-[#10233F] mb-1.5">Description (Optional)</label>
            <textarea
              rows={3}
              value={form.description || ''}
              onChange={(e) => setForm({ ...form, description: e.target.value })}
              placeholder="Short supporting text shown below the live player..."
              className="w-full px-3.5 py-2.5 rounded-xl border border-[#E8DCCB] text-sm text-[#10233F] focus:outline-none focus:border-[#89190E]"
            />
          </div>
        </div>

        {/* Embed Preview */}
        {previewEmbedUrl && (
          <div className="space-y-2">
            <div className="text-xs font-bold text-[#10233F]">Embed Preview</div>
            <div className="aspect-video w-full max-w-xl rounded-xl overflow-hidden border border-[#E8DCCB] bg-black">
              <iframe
                src={previewEmbedUrl}
                title={form.title || 'YouTube Live Preview'}
                className="w-full h-full"
                allow="accelerometer; clipboard-write; encrypted-media; gyroscope; picture-in-picture"
                allowFullScreen
              />
            </div>
          </div>
        )}

        <div className="flex justify-end pt-2">
          <button
            type="submit"
            disabled={saving}
            className="inline-flex items-center gap-2 px-5 py-2.5 rounded-xl bg-[#89190E] hover:bg-[#65130D] text-white text-xs font-bold shadow-sm transition-colors disabled:opacity-50 cursor-pointer"
          >
            {saving ? <Loader2 className="w-4 h-4 animate-spin" /> : <Save className="w-4 h-4" />}
            Save / Publish
          </button>
        </div>
      </form>
    </div>
  );
}
