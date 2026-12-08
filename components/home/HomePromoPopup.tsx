'use client';

import React, { useEffect, useState } from 'react';
import Link from 'next/link';
import { X, Radio, ArrowRight, ExternalLink, Play } from 'lucide-react';

interface PublicLivePopupData {
  is_published: boolean;
  popup_enabled: boolean;
  title: string;
  description: string | null;
  youtube_url: string;
  youtube_video_id: string;
  embed_url: string;
  thumbnail_url?: string;
}

const DISMISS_KEY = 'msi_public_live_popup_dismissed';
const DEFAULT_THUMBNAIL = '/images/clat-pg-marathon-live-thumbnail.jpg';

export default function HomePromoPopup() {
  const [live, setLive] = useState<PublicLivePopupData | null>(null);
  const [isVisible, setIsVisible] = useState(false);
  const [isPlaying, setIsPlaying] = useState(false);

  useEffect(() => {
    const load = () => {
      fetch('/api/public-live')
        .then((r) => (r.ok ? r.json() : null))
        .then((data: PublicLivePopupData | null) => {
          if (data && data.is_published && data.popup_enabled && data.embed_url) {
            setLive(data);
          } else {
            setLive(null);
            setIsVisible(false);
          }
        })
        .catch(() => {});
    };

    load();
    window.addEventListener('msi_public_live_updated', load);
    return () => window.removeEventListener('msi_public_live_updated', load);
  }, []);

  useEffect(() => {
    if (!live) return;
    if (typeof window !== 'undefined' && sessionStorage.getItem(DISMISS_KEY) === live.youtube_video_id) {
      return;
    }
    const timer = setTimeout(() => setIsVisible(true), 1500);
    return () => clearTimeout(timer);
  }, [live]);

  const handleClose = () => {
    setIsVisible(false);
    if (typeof window !== 'undefined' && live?.youtube_video_id) {
      sessionStorage.setItem(DISMISS_KEY, live.youtube_video_id);
    }
  };

  if (!isVisible || !live) return null;

  return (
    <div
      className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/60 backdrop-blur-xs animate-fadeIn"
      role="dialog"
      aria-modal="true"
      aria-label="MSI Live Broadcast Announcement"
    >
      <div className="relative w-full max-w-lg rounded-3xl bg-[#091524] border-2 border-[#EFC988]/40 text-white shadow-2xl overflow-hidden">
        <button
          onClick={handleClose}
          type="button"
          aria-label="Close live announcement"
          className="absolute top-3.5 right-3.5 z-10 p-2 rounded-full bg-black/50 hover:bg-black/80 text-white/80 hover:text-white transition-colors cursor-pointer"
        >
          <X className="w-4 h-4" />
        </button>

        {/* Responsive 16:9 Custom Thumbnail Preview -> Click to Play Embed */}
        <div className="relative aspect-video w-full bg-black border-b border-[#EFC988]/20">
          {isPlaying ? (
            <iframe
              src={live.embed_url}
              title={live.title || 'MSI YouTube Live'}
              className="w-full h-full"
              allow="accelerometer; clipboard-write; encrypted-media; gyroscope; picture-in-picture; web-share"
              allowFullScreen
            />
          ) : (
            <button
              type="button"
              onClick={() => setIsPlaying(true)}
              aria-label="Play YouTube Live Stream"
              className="group relative w-full h-full block cursor-pointer text-left"
            >
              <img
                src={live.thumbnail_url || DEFAULT_THUMBNAIL}
                alt={live.title || 'CLAT PG Marathon Live Thumbnail'}
                className="w-full h-full object-cover"
              />
              <div className="absolute inset-0 bg-black/25 group-hover:bg-black/40 transition-colors flex items-center justify-center">
                <span className="w-14 h-14 rounded-full bg-[#89190E]/95 group-hover:bg-[#89190E] border-2 border-[#EFC988] text-white flex items-center justify-center shadow-2xl group-hover:scale-105 transition-transform">
                  <Play className="w-6 h-6 fill-current ml-0.5" />
                </span>
              </div>
              <span className="absolute top-3 left-3 inline-flex items-center gap-1.5 px-2.5 py-1 rounded-full bg-rose-600 text-white text-[10px] font-bold uppercase tracking-wider shadow-md">
                <span className="w-1.5 h-1.5 rounded-full bg-white animate-pulse" />
                LIVE
              </span>
            </button>
          )}
        </div>

        <div className="p-5 sm:p-6 space-y-3.5">
          <div className="inline-flex items-center gap-2 px-3 py-1 rounded-full bg-rose-600/20 border border-rose-500/40 text-rose-300 text-[11px] font-bold uppercase tracking-wider">
            <Radio className="w-3.5 h-3.5 animate-pulse" />
            <span>YouTube Live Now</span>
          </div>

          <h3 className="font-serif text-xl font-bold text-white leading-snug">
            {live.title}
          </h3>

          {live.description && (
            <p className="text-xs sm:text-sm text-slate-300 leading-relaxed">
              {live.description}
            </p>
          )}

          <div className="flex flex-wrap items-center gap-2.5 pt-1">
            <Link
              href="/live"
              onClick={handleClose}
              className="flex-1 min-w-[150px] inline-flex items-center justify-center gap-2 px-4 py-2.5 rounded-xl bg-[#89190E] hover:bg-[#65130D] text-white text-xs font-bold shadow-md transition-colors"
            >
              <span>Watch Live</span>
              <ArrowRight className="w-4 h-4" />
            </Link>

            {live.youtube_url && (
              <a
                href={live.youtube_url}
                target="_blank"
                rel="noopener noreferrer"
                className="inline-flex items-center justify-center gap-1.5 px-4 py-2.5 rounded-xl bg-white/10 hover:bg-white/15 border border-white/15 text-xs font-semibold text-white transition-colors"
              >
                <ExternalLink className="w-3.5 h-3.5" />
                <span>YouTube</span>
              </a>
            )}
          </div>
        </div>
      </div>
    </div>
  );
}
