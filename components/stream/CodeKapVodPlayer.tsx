'use client';

import React, { useState, useEffect } from 'react';
import { toBunnyEmbedUrl } from '@/lib/bunnyStream';

interface CodeKapVodPlayerProps {
  videoUrl: string;
  title: string;
  userId?: string;
  userName?: string;
  videoRef?: React.RefObject<HTMLVideoElement | null>;
  className?: string;
}

export default function CodeKapVodPlayer({
  videoUrl,
  title,
  userId = 'msi-student',
  userName = 'MSI Scholar',
  videoRef,
  className = 'w-full h-full object-contain',
}: CodeKapVodPlayerProps) {
  const [embedUrl, setEmbedUrl] = useState<string | null>(null);
  const [fallbackUrl, setFallbackUrl] = useState<string | null>(null);
  const [isCodeKapReady, setIsCodeKapReady] = useState(false);

  useEffect(() => {
    setEmbedUrl(null);
    setFallbackUrl(null);
    setIsCodeKapReady(false);

    if (!videoUrl || !videoUrl.startsWith('codekap://vod/')) return;

    const withoutProto = videoUrl.replace('codekap://vod/', '');
    const [vidId, queryStr] = withoutProto.split('?');
    let fb: string | null = null;
    if (queryStr) {
      const params = new URLSearchParams(queryStr);
      fb = params.get('fallback');
    }
    setFallbackUrl(fb);

    let cancelled = false;
    const authorize = async () => {
      try {
        const res = await fetch(
          `/api/codekap/vod?action=authorize&videoId=${encodeURIComponent(
            vidId
          )}&userId=${encodeURIComponent(userId)}&userName=${encodeURIComponent(userName)}`
        );
        if (!res.ok) return;
        const data = await res.json();
        if (cancelled) return;
        if (data.success && data.playback?.embedUrl) {
          setEmbedUrl(data.playback.embedUrl);
          const status = (data.playback.video?.status || '').toUpperCase();
          if (status === 'READY' || status === 'COMPLETED' || !fb) {
            setIsCodeKapReady(true);
          }
        }
      } catch {}
    };

    authorize();
    return () => {
      cancelled = true;
    };
  }, [videoUrl, userId, userName]);

  if (videoUrl.startsWith('codekap://vod/')) {
    if (isCodeKapReady && embedUrl) {
      return (
        <iframe
          src={embedUrl}
          title={title}
          loading="lazy"
          referrerPolicy="strict-origin-when-cross-origin"
          className="w-full h-full border-0 absolute inset-0"
          allow="autoplay; encrypted-media; picture-in-picture; fullscreen"
          allowFullScreen
        />
      );
    }

    if (fallbackUrl) {
      return (
        <video
          ref={videoRef}
          src={fallbackUrl}
          controls
          autoPlay
          className={className}
        />
      );
    }

    if (embedUrl) {
      return (
        <iframe
          src={embedUrl}
          title={title}
          loading="lazy"
          referrerPolicy="strict-origin-when-cross-origin"
          className="w-full h-full border-0 absolute inset-0"
          allow="autoplay; encrypted-media; picture-in-picture; fullscreen"
          allowFullScreen
        />
      );
    }
  }

  if (
    videoUrl.includes('mediadelivery.net') ||
    videoUrl.includes('.b-cdn.net') ||
    videoUrl.startsWith('bunny://')
  ) {
    return (
      <iframe
        src={toBunnyEmbedUrl(videoUrl)}
        title={title}
        loading="lazy"
        referrerPolicy="strict-origin-when-cross-origin"
        className="w-full h-full border-0 absolute inset-0"
        allow="autoplay; encrypted-media; picture-in-picture; fullscreen"
        allowFullScreen
      />
    );
  }

  return (
    <video
      ref={videoRef}
      src={videoUrl}
      controls
      autoPlay
      className={className}
    />
  );
}
