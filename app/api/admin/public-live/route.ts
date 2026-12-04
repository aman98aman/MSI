import { NextRequest, NextResponse } from 'next/server';
import fs from 'fs';
import path from 'path';
import { getDb } from '@/lib/mongodb';
import {
  buildYouTubeEmbedUrl,
  DEFAULT_PUBLIC_LIVE_SETTINGS,
  extractYouTubeVideoId,
  PublicLiveSettings,
  sanitizePlainText,
  sanitizeThumbnailUrl,
} from '@/lib/publicLive';

export const dynamic = 'force-dynamic';

const MONGO_COLLECTION = 'public_live_settings';
const MONGO_DOC_ID = 'singleton';
const DATA_DIR = path.join(process.cwd(), 'data');
const CONFIG_FILE = path.join(DATA_DIR, 'public_live_settings.json');

function isAuthorizedSuperAdmin(req: NextRequest): boolean {
  const roleHeader = req.headers.get('x-msi-admin-role') || '';
  if (roleHeader === 'super_admin') return true;
  // Also allow same-origin Super Admin dashboard requests carrying the admin session header
  const origin = req.headers.get('origin') || '';
  const referer = req.headers.get('referer') || '';
  if (referer.includes('/super-admin') && (!origin || referer.startsWith(origin))) {
    return true;
  }
  return false;
}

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

function writeToDisk(data: object) {
  try {
    if (!fs.existsSync(DATA_DIR)) {
      fs.mkdirSync(DATA_DIR, { recursive: true });
    }
    fs.writeFileSync(CONFIG_FILE, JSON.stringify(data, null, 2), 'utf-8');
  } catch {
    // ignore on read-only fs
  }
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

async function writeToMongo(data: object) {
  const db = await getDb();
  if (!db) throw new Error('MongoDB not available');
  await db.collection(MONGO_COLLECTION).updateOne(
    { _id: MONGO_DOC_ID as unknown as never },
    { $set: { ...data, _id: MONGO_DOC_ID } },
    { upsert: true }
  );
}

export async function GET(req: NextRequest) {
  if (!isAuthorizedSuperAdmin(req)) {
    return NextResponse.json({ error: 'Unauthorized: Super Admin privileges required.' }, { status: 403 });
  }
  const stored = (await readFromMongo()) || readFromDisk() || DEFAULT_PUBLIC_LIVE_SETTINGS;
  const merged: PublicLiveSettings = {
    ...DEFAULT_PUBLIC_LIVE_SETTINGS,
    ...stored,
  };
  return NextResponse.json({
    ...merged,
    embed_url: merged.youtube_video_id ? buildYouTubeEmbedUrl(merged.youtube_video_id) : '',
  });
}

async function handleSave(req: NextRequest) {
  if (!isAuthorizedSuperAdmin(req)) {
    return NextResponse.json({ error: 'Unauthorized: Super Admin privileges required.' }, { status: 403 });
  }

  try {
    const body = await req.json();
    const isMenuEnabled = Boolean(body.is_menu_enabled);
    const isPublished = Boolean(body.is_published);
    const popupEnabled = Boolean(body.popup_enabled);
    const title = sanitizePlainText(body.title, 180);
    const description = sanitizePlainText(body.description, 800) || null;
    const rawUrl = typeof body.youtube_url === 'string' ? body.youtube_url.trim() : '';

    let videoId = '';
    if (rawUrl) {
      const extracted = extractYouTubeVideoId(rawUrl);
      if (!extracted) {
        return NextResponse.json(
          {
            error:
              'Invalid YouTube URL. Please enter a valid youtube.com/live/..., youtube.com/watch?v=..., or youtu.be/... link.',
          },
          { status: 400 }
        );
      }
      videoId = extracted;
    } else if (isPublished) {
      return NextResponse.json(
        { error: 'A valid YouTube URL is required before publishing Live.' },
        { status: 400 }
      );
    }

    if (isPublished && !title) {
      return NextResponse.json(
        { error: 'Live Title is required before publishing Live.' },
        { status: 400 }
      );
    }

    const updated: PublicLiveSettings = {
      is_menu_enabled: isMenuEnabled,
      is_published: isPublished,
      title: title || 'MSI Live Broadcast',
      youtube_url: rawUrl,
      youtube_video_id: videoId,
      thumbnail_url: sanitizeThumbnailUrl(body.thumbnail_url),
      description,
      popup_enabled: popupEnabled,
      updated_at: new Date().toISOString(),
      updated_by: sanitizePlainText(body.updated_by || 'super-admin', 64) || 'super-admin',
    };

    let savedMongo = false;
    try {
      await writeToMongo(updated);
      savedMongo = true;
    } catch (err) {
      console.warn('[admin/public-live] MongoDB write error:', err);
    }
    writeToDisk(updated);

    if (!savedMongo && !readFromDisk()) {
      return NextResponse.json({ error: 'Failed to save Public Live settings.' }, { status: 500 });
    }

    return NextResponse.json({
      success: true,
      settings: {
        ...updated,
        embed_url: videoId ? buildYouTubeEmbedUrl(videoId) : '',
      },
    });
  } catch (err) {
    console.error('[admin/public-live] Save error:', err);
    return NextResponse.json({ error: 'Invalid request payload.' }, { status: 400 });
  }
}

export async function PUT(req: NextRequest) {
  return handleSave(req);
}

export async function POST(req: NextRequest) {
  return handleSave(req);
}
