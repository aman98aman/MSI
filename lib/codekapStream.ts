/**
 * Server-side CodeKap Stream Live Classroom & Video Infrastructure Client
 * API Docs: https://api.codekap.in/api/docs
 * Developer Portal: http://stream.codekap.in/developers
 */

const DEFAULT_CODEKAP_BASE_URL = 'https://api.codekap.in/api/v1';
const DEFAULT_CODEKAP_API_KEY =
  'ck_live_sec_8e3782ee03b96dc36cd11f00c51719339178c0495634bd88caddf95cac53d428';

export function getCodeKapConfig() {
  const baseUrl = (process.env.CODEKAP_API_BASE_URL || DEFAULT_CODEKAP_BASE_URL).replace(/\/+$/, '');
  const apiKey = (process.env.CODEKAP_STREAM_API_KEY || DEFAULT_CODEKAP_API_KEY).trim();
  return { baseUrl, apiKey };
}

export interface CodeKapLiveStream {
  id: string;
  organizationId: string;
  courseId?: string | null;
  subjectId?: string | null;
  title: string;
  description?: string | null;
  status: 'OFFLINE' | 'LIVE' | 'ENDED' | string;
  streamKey?: string;
  rtmpIngestUrl?: string;
  playbackUrl?: string | null;
  viewersCount?: number;
  peakViewersCount?: number;
  recordingEnabled?: boolean;
  recordingStatus?: string | null;
  recordedVideoId?: string | null;
  scheduledStartTime?: string | null;
  actualStartTime?: string | null;
  endedAt?: string | null;
  externalTeacherId?: string | null;
  createdAt?: string;
  updatedAt?: string;
}

export interface CodeKapCredentials {
  streamId: string;
  title: string;
  status: string;
  streamKey: string;
  rtmpIngestUrl: string;
  obsConfig?: {
    server: string;
    streamKey: string;
  };
  whipUrl?: string;
  whepUrl?: string;
  whepProxyUrl?: string;
  hlsPlaybackUrl?: string;
  internalHlsOrigin?: string;
  publishToken?: string;
  publishTokenExpiresAt?: string;
  publishTokenExpiresInSeconds?: number;
  iceServers?: Array<{ urls: string[] | string; username?: string; credential?: string }>;
}

export interface CodeKapAuthorizedPlayback {
  token: string;
  expiresAt?: string;
  expiresInSeconds?: number;
  playbackUrl: string;
  whepUrl?: string;
  embedUrl: string;
  iceServers?: Array<{ urls: string[] | string; username?: string; credential?: string }>;
  stream?: {
    id: string;
    title: string;
    status: string;
  };
}

async function codekapFetch<T = any>(
  endpoint: string,
  options: RequestInit = {}
): Promise<T> {
  const { baseUrl, apiKey } = getCodeKapConfig();
  const url = `${baseUrl}${endpoint.startsWith('/') ? endpoint : `/${endpoint}`}`;

  const res = await fetch(url, {
    ...options,
    headers: {
      'X-Api-Key': apiKey,
      'Content-Type': 'application/json',
      ...(options.headers || {}),
    },
    cache: 'no-store',
  });

  const text = await res.text();
  let data: any = null;
  try {
    data = text ? JSON.parse(text) : {};
  } catch {
    data = { raw: text };
  }

  if (!res.ok) {
    const msg =
      Array.isArray(data?.message)
        ? data.message.join(', ')
        : data?.message || data?.error || `CodeKap API error (${res.status})`;
    throw new Error(msg);
  }

  return data as T;
}

/**
 * List all live streams for the organization.
 */
export async function listCodeKapLiveStreams(): Promise<CodeKapLiveStream[]> {
  const data = await codekapFetch<any>('/lms/live', { method: 'GET' });
  if (Array.isArray(data)) return data;
  if (Array.isArray(data?.items)) return data.items;
  if (Array.isArray(data?.data)) return data.data;
  return [];
}

/**
 * Create a new live stream session on CodeKap.
 */
export async function createCodeKapLiveStream(payload: {
  title: string;
  description?: string;
  courseId?: string;
  externalTeacherId?: string;
  recordingEnabled?: boolean;
}): Promise<CodeKapLiveStream> {
  const body: Record<string, any> = {
    title: payload.title.slice(0, 200),
  };
  if (payload.description) body.description = payload.description;
  if (payload.recordingEnabled !== undefined) body.recordingEnabled = payload.recordingEnabled;

  return codekapFetch<CodeKapLiveStream>('/lms/live', {
    method: 'POST',
    body: JSON.stringify(body),
  });
}

/**
 * Fetch publishing credentials (WHIP URL, OBS RTMP server & streamKey, ICE servers).
 */
export async function getCodeKapLiveCredentials(streamId: string): Promise<CodeKapCredentials> {
  return codekapFetch<CodeKapCredentials>(`/lms/live/${encodeURIComponent(streamId)}/credentials`, {
    method: 'GET',
  });
}

/**
 * Mark a live stream as started/LIVE on CodeKap.
 */
export async function startCodeKapBroadcast(streamId: string): Promise<any> {
  return codekapFetch(`/lms/live/${encodeURIComponent(streamId)}/start`, {
    method: 'POST',
    body: JSON.stringify({}),
  });
}

/**
 * Mark a live stream as ended on CodeKap.
 */
export async function endCodeKapBroadcast(streamId: string): Promise<any> {
  return codekapFetch(`/lms/live/${encodeURIComponent(streamId)}/end`, {
    method: 'POST',
    body: JSON.stringify({}),
  });
}

/**
 * Fetch live stream status from CodeKap.
 */
export async function getCodeKapLiveStatus(streamId: string): Promise<any> {
  return codekapFetch(`/lms/live/${encodeURIComponent(streamId)}/status`, {
    method: 'GET',
  });
}

/**
 * Authorize student playback and obtain signed embedUrl, playbackUrl (HLS), and whepUrl.
 */
export async function authorizeCodeKapPlayback(
  streamId: string,
  viewer?: { userId?: string; userName?: string }
): Promise<CodeKapAuthorizedPlayback> {
  const data = await codekapFetch<CodeKapAuthorizedPlayback>(
    `/lms/live/${encodeURIComponent(streamId)}/authorize-playback`,
    {
      method: 'POST',
      body: JSON.stringify(viewer || {}),
    }
  );

  // Normalize relative URLs to full CodeKap origin if needed
  const origin = 'https://api.codekap.in';
  if (data.playbackUrl && data.playbackUrl.startsWith('/')) {
    data.playbackUrl = `${origin}${data.playbackUrl}`;
  }
  if (data.whepUrl && data.whepUrl.startsWith('/')) {
    data.whepUrl = `${origin}${data.whepUrl}`;
  }

  return data;
}

/**
 * Convert a completed live stream recording into VOD if available.
 */
export async function convertCodeKapRecordingToVod(streamId: string): Promise<any> {
  return codekapFetch(`/lms/recordings/${encodeURIComponent(streamId)}/convert-to-vod`, {
    method: 'POST',
    body: JSON.stringify({}),
  });
}

// ============================================================================
// CodeKap VOD (Video-on-Demand) Upload & Playback Infrastructure
// ============================================================================

export interface CodeKapVodVideo {
  id: string;
  title: string;
  status: string;
  duration?: number | null;
  thumbnailUrl?: string | null;
  posterUrl?: string | null;
  createdAt?: string;
}

export async function listCodeKapVideos(): Promise<CodeKapVodVideo[]> {
  const data = await codekapFetch<any>('/lms/videos', { method: 'GET' });
  if (Array.isArray(data?.items)) return data.items;
  if (Array.isArray(data)) return data;
  return [];
}

export async function getCodeKapVideo(videoId: string): Promise<CodeKapVodVideo> {
  return codekapFetch<CodeKapVodVideo>(`/lms/videos/${encodeURIComponent(videoId)}`, {
    method: 'GET',
  });
}

export async function deleteCodeKapVideo(videoId: string): Promise<any> {
  return codekapFetch(`/lms/videos/${encodeURIComponent(videoId)}`, {
    method: 'DELETE',
  });
}

export async function authorizeCodeKapVodPlayback(
  videoId: string,
  viewer?: { userId?: string; userName?: string }
): Promise<CodeKapAuthorizedPlayback & { video?: CodeKapVodVideo }> {
  const data = await codekapFetch<CodeKapAuthorizedPlayback & { video?: CodeKapVodVideo }>(
    '/lms/playback/authorize',
    {
      method: 'POST',
      body: JSON.stringify({
        videoId,
        userId: viewer?.userId,
        userName: viewer?.userName,
      }),
    }
  );

  const origin = 'https://api.codekap.in';
  if (data.playbackUrl && data.playbackUrl.startsWith('/')) {
    data.playbackUrl = `${origin}${data.playbackUrl}`;
  }
  return data;
}

/**
 * Upload a complete video Buffer to CodeKap VOD using multipart proxy upload.
 */
export async function uploadBufferToCodeKapVod(
  buffer: Buffer,
  opts: { title: string; filename: string; mimeType: string }
): Promise<{ videoId: string; status: string }> {
  const { baseUrl, apiKey } = getCodeKapConfig();

  // Normalize extension & mimeType to CodeKap supported types
  let safeFilename = opts.filename.replace(/[^a-zA-Z0-9._-]/g, '_');
  if (!/\.(mp4|mov|m4v|webm|mkv|avi|mpeg|mpg|ogv|ogg|ts)$/i.test(safeFilename)) {
    safeFilename += '.webm';
  }
  const cleanMime = (opts.mimeType || 'video/webm').split(';')[0].trim() || 'video/webm';

  // 1. Init upload session
  const initData = await codekapFetch<{
    sessionId: string;
    videoId: string;
    partSize?: number;
  }>('/lms/videos/uploads/init', {
    method: 'POST',
    body: JSON.stringify({
      title: opts.title.slice(0, 200) || safeFilename,
      filename: safeFilename,
      fileSizeBytes: buffer.length,
      mimeType: cleanMime,
    }),
  });

  const sessionId = initData.sessionId;
  const videoId = initData.videoId;
  const partSize = initData.partSize || 5 * 1024 * 1024;
  const totalParts = Math.max(1, Math.ceil(buffer.length / partSize));
  const parts: { partNumber: number; etag?: string }[] = [];

  // 2. Upload parts via proxy
  for (let i = 0; i < totalParts; i++) {
    const partNumber = i + 1;
    const chunk = buffer.subarray(i * partSize, Math.min((i + 1) * partSize, buffer.length));
    const partRes = await fetch(
      `${baseUrl}/lms/videos/uploads/${encodeURIComponent(sessionId)}/parts/${partNumber}/proxy`,
      {
        method: 'PUT',
        headers: {
          'X-Api-Key': apiKey,
          'Content-Type': 'application/octet-stream',
        },
        body: new Uint8Array(chunk),
      }
    );

    if (!partRes.ok) {
      const errText = await partRes.text().catch(() => '');
      throw new Error(`CodeKap VOD part ${partNumber} upload failed (${partRes.status}): ${errText}`);
    }

    const partJson = await partRes.json().catch(() => ({}));
    const etag = partJson.ETag || partJson.etag || partRes.headers.get('etag') || undefined;
    parts.push(etag ? { partNumber, etag } : { partNumber });
  }

  // 3. Complete upload
  const completeData = await codekapFetch<{ success: boolean; videoId: string; status: string }>(
    `/lms/videos/uploads/${encodeURIComponent(sessionId)}/complete`,
    {
      method: 'POST',
      body: JSON.stringify({ parts }),
    }
  );

  return {
    videoId: completeData.videoId || videoId,
    status: completeData.status || 'QUEUED',
  };
}
