export const DEFAULT_PUBLIC_LIVE_THUMBNAIL = '/images/clat-pg-marathon-live-thumbnail.jpg';

export interface PublicLiveSettings {
  is_menu_enabled: boolean;
  is_published: boolean;
  title: string;
  youtube_url: string;
  youtube_video_id: string;
  thumbnail_url?: string;
  description: string | null;
  popup_enabled: boolean;
  updated_at: string;
  updated_by: string | null;
}

const ALLOWED_YOUTUBE_HOSTS = new Set([
  'youtube.com',
  'www.youtube.com',
  'm.youtube.com',
  'youtu.be',
  'www.youtu.be',
]);

const VIDEO_ID_REGEX = /^[A-Za-z0-9_-]{11}$/;

/**
 * Validate a YouTube URL against allowed hosts and extract the 11-char video ID.
 * Supports:
 * - https://www.youtube.com/live/VIDEO_ID
 * - https://www.youtube.com/watch?v=VIDEO_ID
 * - https://youtu.be/VIDEO_ID
 * - https://www.youtube.com/embed/VIDEO_ID
 */
export function extractYouTubeVideoId(rawUrl: string): string | null {
  if (!rawUrl || typeof rawUrl !== 'string') return null;
  const trimmed = rawUrl.trim();
  if (!trimmed || /[<>"'`]/.test(trimmed)) return null;

  let parsed: URL;
  try {
    parsed = new URL(trimmed);
  } catch {
    return null;
  }

  if (parsed.protocol !== 'https:' && parsed.protocol !== 'http:') {
    return null;
  }

  const host = parsed.hostname.toLowerCase();
  if (!ALLOWED_YOUTUBE_HOSTS.has(host)) {
    return null;
  }

  let candidate: string | null = null;

  if (host === 'youtu.be' || host === 'www.youtu.be') {
    const segs = parsed.pathname.split('/').filter(Boolean);
    candidate = segs[0] || null;
  } else {
    const segs = parsed.pathname.split('/').filter(Boolean);
    if (segs[0] === 'watch') {
      candidate = parsed.searchParams.get('v');
    } else if (segs[0] === 'live' || segs[0] === 'embed' || segs[0] === 'shorts') {
      candidate = segs[1] || null;
    } else if (parsed.searchParams.get('v')) {
      candidate = parsed.searchParams.get('v');
    }
  }

  if (!candidate || !VIDEO_ID_REGEX.test(candidate)) {
    return null;
  }
  return candidate;
}

export function buildYouTubeEmbedUrl(videoId: string): string {
  if (!VIDEO_ID_REGEX.test(videoId)) return '';
  return `https://www.youtube.com/embed/${videoId}`;
}

export function sanitizePlainText(input: unknown, maxLen: number): string {
  if (typeof input !== 'string') return '';
  return input
    .replace(/<[^>]*>/g, '')
    .replace(/[\u0000-\u001F\u007F]/g, ' ')
    .trim()
    .slice(0, maxLen);
}

export function sanitizeThumbnailUrl(input: unknown): string {
  if (typeof input !== 'string') return DEFAULT_PUBLIC_LIVE_THUMBNAIL;
  const trimmed = input.trim();
  if (!trimmed || /[<>"'`]/.test(trimmed)) return DEFAULT_PUBLIC_LIVE_THUMBNAIL;
  if (trimmed.startsWith('/')) return trimmed;
  try {
    const parsed = new URL(trimmed);
    if (parsed.protocol === 'https:' || parsed.protocol === 'http:') {
      return trimmed;
    }
  } catch {
    // fallback to default
  }
  return DEFAULT_PUBLIC_LIVE_THUMBNAIL;
}

export const DEFAULT_PUBLIC_LIVE_SETTINGS: PublicLiveSettings = {
  is_menu_enabled: true,
  is_published: true,
  title: 'CLAT PG Marathon — Dr. Ekta Gahlawat Ma’am',
  youtube_url: 'https://www.youtube.com/live/b75V2dplfCk?si=nsD6IXdnJFslj4GM',
  youtube_video_id: 'b75V2dplfCk',
  thumbnail_url: DEFAULT_PUBLIC_LIVE_THUMBNAIL,
  description:
    'Complete CLAT PG Syllabus in Just 3 Days (2:00 PM – 10:00 PM) with Dr. Ekta Gahlawat Ma’am. Watch live directly on MSI — no student login required.',
  popup_enabled: true,
  updated_at: '2026-12-05T00:00:00.000Z',
  updated_by: 'super-admin',
};
