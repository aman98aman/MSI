import { NextResponse } from 'next/server';
import fs from 'fs';
import path from 'path';
import { getDb } from '@/lib/mongodb';
import {
  buildYouTubeEmbedUrl,
  DEFAULT_PUBLIC_LIVE_SETTINGS,
  DEFAULT_PUBLIC_LIVE_THUMBNAIL,
  extractYouTubeVideoId,
  PublicLiveSettings,
  sanitizeThumbnailUrl,
} from '@/lib/publicLive';

export const dynamic = 'force-dynamic';

const MONGO_COLLECTION = 'public_live_settings';
const MONGO_DOC_ID = 'singleton';
const CONFIG_FILE = path.join(process.cwd(), 'data', 'public_live_settings.json');

function readFromDisk(): Partial<PublicLiveSettings> | null {
  try {
    if (fs.existsSync(CONFIG_FILE)) {
      const raw = fs.readFileSync(CONFIG_FILE, 'utf-8');
      if (raw && raw.trim()) return JSON.parse(raw);
    }
  } catch {
    // ignore
  }
  return null;
}

async function readFromMongo(): Promise<Partial<PublicLiveSettings> | null> {
  try {
    const db = await getDb();
    if (!db) return null;
    const doc = await db.collection(MONGO_COLLECTION).findOne({ _id: MONGO_DOC_ID as unknown as never });
    return (doc as Partial<PublicLiveSettings>) || null;
  } catch {
    return null;
  }
}

export async function GET() {
  try {
    const raw = (await readFromMongo()) || readFromDisk() || DEFAULT_PUBLIC_LIVE_SETTINGS;
    const isMenuEnabled = Boolean(raw.is_menu_enabled);
    const isPublished = Boolean(raw.is_published);
    const videoId =
      (raw.youtube_video_id && /^[A-Za-z0-9_-]{11}$/.test(raw.youtube_video_id)
        ? raw.youtube_video_id
        : null) || extractYouTubeVideoId(raw.youtube_url || '');

    const active = isPublished && Boolean(videoId);

    // Public visitors only receive published broadcast details (never expose unpublished config)
    if (!active) {
      return NextResponse.json({
        is_menu_enabled: isMenuEnabled,
        is_published: false,
        show_menu: false,
        title: '',
        youtube_url: '',
        youtube_video_id: '',
        embed_url: '',
        thumbnail_url: DEFAULT_PUBLIC_LIVE_THUMBNAIL,
        description: null,
        popup_enabled: false,
        updated_at: raw.updated_at || null,
      });
    }

    return NextResponse.json({
      is_menu_enabled: isMenuEnabled,
      is_published: true,
      show_menu: isMenuEnabled && isPublished,
      title: raw.title || DEFAULT_PUBLIC_LIVE_SETTINGS.title,
      youtube_url: raw.youtube_url || `https://www.youtube.com/watch?v=${videoId}`,
      youtube_video_id: videoId,
      embed_url: buildYouTubeEmbedUrl(videoId!),
      thumbnail_url: sanitizeThumbnailUrl(raw.thumbnail_url),
      description: raw.description || null,
      popup_enabled: Boolean(raw.popup_enabled),
      updated_at: raw.updated_at || null,
    });
  } catch (err) {
    console.error('[public-live] GET error:', err);
    return NextResponse.json({
      is_menu_enabled: false,
      is_published: false,
      show_menu: false,
      title: '',
      youtube_url: '',
      youtube_video_id: '',
      embed_url: '',
      description: null,
      popup_enabled: false,
    });
  }
}
