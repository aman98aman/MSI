'use client';

import React, { useEffect, useState } from 'react';
import Link from 'next/link';
import Navbar from '@/components/navbar/Navbar';
import Footer from '@/components/footer/Footer';
import EnquiryModal from '@/components/modals/EnquiryModal';
import { Radio, ExternalLink, ArrowLeft, Loader2, Tv, Play } from 'lucide-react';

interface PublicLiveResponse {
  is_menu_enabled: boolean;
  is_published: boolean;
  show_menu: boolean;
  title: string;
  youtube_url: string;
  youtube_video_id: string;
  embed_url: string;
  thumbnail_url?: string;
  description: string | null;
  popup_enabled: boolean;
}

const DEFAULT_THUMBNAIL = '/images/clat-pg-marathon-live-thumbnail.jpg';

export default function PublicLivePage() {
  const [live, setLive] = useState<PublicLiveResponse | null>(null);
  const [loading, setLoading] = useState(true);
  const [enquiryOpen, setEnquiryOpen] = useState(false);
  const [isPlaying, setIsPlaying] = useState(false);

  useEffect(() => {
    fetch('/api/public-live')
      .then((r) => (r.ok ? r.json() : null))
      .then((data) => {
        if (data) setLive(data);
      })
      .catch(() => {})
      .finally(() => setLoading(false));
  }, []);

  const isActive = Boolean(live?.is_published && live?.embed_url);

  return (
    <div className="min-h-screen flex flex-col bg-[#FFFDF8] text-[#10233F]">
      <Navbar onOpenEnquiry={() => setEnquiryOpen(true)} />

      <main className="flex-1 pt-32 sm:pt-36 pb-16 px-4 sm:px-6 lg:px-8 max-w-5xl w-full mx-auto">
        <div className="mb-6 flex items-center justify-between gap-4">
          <Link
            href="/"
            className="inline-flex items-center gap-1.5 text-xs font-bold text-[#526174] hover:text-[#89190E] transition-colors"
          >
            <ArrowLeft className="w-4 h-4" />
            Back to MSI Home
          </Link>

          {isActive && live?.youtube_url && (
            <a
              href={live.youtube_url}
              target="_blank"
              rel="noopener noreferrer"
              className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-xl bg-white border border-[#E8DCCB] hover:border-[#89190E] text-xs font-bold text-[#10233F] shadow-xs transition-colors"
            >
              <ExternalLink className="w-3.5 h-3.5 text-[#89190E]" />
              Watch on YouTube
            </a>
          )}
        </div>

        {loading ? (
          <div className="py-24 flex items-center justify-center gap-2 text-sm text-[#526174]">
            <Loader2 className="w-5 h-5 animate-spin text-[#89190E]" />
            Loading live broadcast…
          </div>
        ) : isActive && live ? (
          <div className="space-y-6">
            <div className="space-y-2">
              <div className="inline-flex items-center gap-2 px-3 py-1 rounded-full bg-rose-600/10 border border-rose-600/25 text-rose-700 text-xs font-bold uppercase tracking-wider">
                <span className="w-2 h-2 rounded-full bg-rose-600 animate-pulse" />
                Live Broadcast
              </div>
              <h1 className="font-serif text-2xl sm:text-3xl font-bold text-[#10233F]">{live.title}</h1>
              {live.description && (
                <p className="text-sm sm:text-base text-[#526174] leading-relaxed">{live.description}</p>
              )}
            </div>

            {/* Responsive 16:9 Thumbnail Poster -> Click to Load YouTube Player */}
            <div className="relative aspect-video w-full rounded-2xl sm:rounded-3xl overflow-hidden border-2 border-[#E8DCCB] bg-black shadow-xl">
              {isPlaying ? (
                <iframe
                  src={live.embed_url}
                  title={live.title || 'MSI Live Broadcast'}
                  className="w-full h-full"
                  allow="accelerometer; clipboard-write; encrypted-media; gyroscope; picture-in-picture; web-share"
                  allowFullScreen
                />
              ) : (
                <button
                  type="button"
                  onClick={() => setIsPlaying(true)}
                  aria-label="Play Live Broadcast"
                  className="group relative w-full h-full block cursor-pointer text-left"
                >
                  <img
                    src={live.thumbnail_url || DEFAULT_THUMBNAIL}
                    alt={live.title || 'CLAT PG Marathon Live Thumbnail'}
                    className="w-full h-full object-cover"
                  />
                  <div className="absolute inset-0 bg-black/25 group-hover:bg-black/40 transition-colors flex flex-col items-center justify-center gap-3">
                    <span className="w-16 h-16 sm:w-20 sm:h-20 rounded-full bg-[#89190E]/95 group-hover:bg-[#89190E] border-2 border-[#EFC988] text-white flex items-center justify-center shadow-2xl group-hover:scale-105 transition-transform">
                      <Play className="w-7 h-7 sm:w-9 sm:h-9 fill-current ml-1" />
                    </span>
                    <span className="px-4 py-1.5 rounded-full bg-black/75 text-white text-xs font-bold tracking-wide border border-white/15">
                      Click to Watch Live
                    </span>
                  </div>
                </button>
              )}
            </div>

            {/* Friendly Fallback Notice */}
            <div className="p-4 rounded-2xl bg-[#FFF9EF] border border-[#E8DCCB] flex flex-wrap items-center justify-between gap-3 text-xs text-[#526174]">
              <span>
                Having trouble viewing the embedded player or if embedding is restricted by YouTube?
              </span>
              {live.youtube_url && (
                <a
                  href={live.youtube_url}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-xl bg-[#89190E] hover:bg-[#65130D] text-white font-bold transition-colors"
                >
                  <Tv className="w-3.5 h-3.5" />
                  Watch on YouTube
                </a>
              )}
            </div>
          </div>
        ) : (
          <div className="py-20 px-6 rounded-3xl bg-white border-2 border-[#E8DCCB] text-center space-y-4 shadow-sm">
            <div className="w-14 h-14 rounded-2xl bg-[#FFF9EF] border border-[#E8DCCB] flex items-center justify-center mx-auto text-[#89190E]">
              <Radio className="w-7 h-7" />
            </div>
            <h1 className="font-serif text-2xl font-bold text-[#10233F]">No Live Broadcast Active</h1>
            <p className="text-sm text-[#526174] max-w-md mx-auto">
              There is currently no live YouTube broadcast scheduled or published. Please check back later or explore our courses.
            </p>
            <div className="pt-2">
              <Link
                href="/courses"
                className="inline-flex items-center gap-2 px-5 py-2.5 rounded-xl bg-[#89190E] hover:bg-[#65130D] text-white text-xs font-bold transition-colors"
              >
                Explore MSI Courses
              </Link>
            </div>
          </div>
        )}
      </main>

      <Footer />
      <EnquiryModal isOpen={enquiryOpen} onClose={() => setEnquiryOpen(false)} />
    </div>
  );
}
