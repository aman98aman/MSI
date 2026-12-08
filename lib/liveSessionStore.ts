import fs from 'fs';
import path from 'path';
import { getDb, isMongoConfigured } from './mongodb';

export interface LiveSessionChatMessage {
  id: string;
  sender: string;
  text: string;
  time: string;
  isTeacher: boolean;
  timestamp: number;
  studentId?: string;
}

export interface LiveSessionViewer {
  id: string;
  name: string;
  batch: string;
  joinedAt: number;
  lastSeen: number;
}

export interface LiveClassSessionRecord {
  streamId: string;
  organizationId?: string;
  title: string;
  description?: string;
  courseId: string;
  courseTitle: string;
  targetBatch: string;
  teacherId: string;
  teacherName: string;
  teacherEmail?: string;
  status: 'LIVE' | 'ENDED' | 'OFFLINE';
  startedAt: string;
  endedAt?: string;
  streamKey?: string;
  rtmpIngestUrl?: string;
  recordingEnabled?: boolean;
  chatMessages: LiveSessionChatMessage[];
  activeViewers: LiveSessionViewer[];
}

const DATA_DIR = path.join(process.cwd(), 'data');
const LIVE_SESSIONS_FILE = path.join(DATA_DIR, 'live_sessions.json');

const LEGACY_COURSE_MAP: Record<string, string> = {
  'crs-msi-clat': 'crs-msi-legstudies',
  'crs-msi-bnss': 'crs-msi-pcsj',
  'crs-msi-cyber': 'crs-msi-gkca',
};

function normalizeCourseId(cid: string): string {
  const clean = (cid || '').trim().toLowerCase();
  return LEGACY_COURSE_MAP[clean] || clean;
}

function readSessionsFromDisk(): LiveClassSessionRecord[] {
  try {
    if (fs.existsSync(LIVE_SESSIONS_FILE)) {
      const raw = fs.readFileSync(LIVE_SESSIONS_FILE, 'utf-8');
      if (raw && raw.trim()) {
        const parsed = JSON.parse(raw);
        if (Array.isArray(parsed)) return parsed;
      }
    }
  } catch (err) {
    console.warn('[LiveSessionStore] Disk read error:', err);
  }
  return [];
}

function writeSessionsToDisk(sessions: LiveClassSessionRecord[]): void {
  try {
    if (!fs.existsSync(DATA_DIR)) {
      fs.mkdirSync(DATA_DIR, { recursive: true });
    }
    fs.writeFileSync(LIVE_SESSIONS_FILE, JSON.stringify(sessions.slice(0, 100), null, 2), 'utf-8');
  } catch (err) {
    console.warn('[LiveSessionStore] Disk write error:', err);
  }
}

export async function saveLiveSessionAsync(session: LiveClassSessionRecord): Promise<LiveClassSessionRecord> {
  if (isMongoConfigured()) {
    try {
      const db = await getDb();
      if (db) {
        const col = db.collection('live_sessions');
        const { _id, ...clean }: any = session;
        await col.updateOne(
          { streamId: session.streamId },
          { $set: clean },
          { upsert: true }
        );
      }
    } catch (err) {
      console.warn('[LiveSessionStore] Mongo save error:', err);
    }
  }

  const disk = readSessionsFromDisk();
  const updated = [session, ...disk.filter((s) => s.streamId !== session.streamId)];
  writeSessionsToDisk(updated);
  return session;
}

export async function getLiveSessionsAsync(onlyLive = false): Promise<LiveClassSessionRecord[]> {
  if (isMongoConfigured()) {
    try {
      const db = await getDb();
      if (db) {
        const col = db.collection('live_sessions');
        const query = onlyLive ? { status: 'LIVE' } : {};
        const docs = await col.find(query).sort({ startedAt: -1 }).limit(50).toArray();
        return docs.map((d: any) => {
          const { _id, ...rest } = d;
          return rest as LiveClassSessionRecord;
        });
      }
    } catch (err) {
      console.warn('[LiveSessionStore] Mongo list error:', err);
    }
  }

  const disk = readSessionsFromDisk();
  return onlyLive ? disk.filter((s) => s.status === 'LIVE') : disk;
}

export async function getLiveSessionByIdAsync(streamId: string): Promise<LiveClassSessionRecord | null> {
  if (!streamId) return null;

  if (isMongoConfigured()) {
    try {
      const db = await getDb();
      if (db) {
        const doc = await db.collection('live_sessions').findOne({ streamId });
        if (doc) {
          const { _id, ...rest }: any = doc;
          return rest as LiveClassSessionRecord;
        }
      }
    } catch (err) {
      console.warn('[LiveSessionStore] Mongo getById error:', err);
    }
  }

  const disk = readSessionsFromDisk();
  return disk.find((s) => s.streamId === streamId) || null;
}

export async function endLiveSessionAsync(streamId: string): Promise<LiveClassSessionRecord | null> {
  const existing = await getLiveSessionByIdAsync(streamId);
  if (!existing) return null;

  const ended: LiveClassSessionRecord = {
    ...existing,
    status: 'ENDED',
    endedAt: new Date().toISOString(),
  };

  return saveLiveSessionAsync(ended);
}

export async function addChatMessageToSessionAsync(
  streamId: string,
  msg: LiveSessionChatMessage
): Promise<LiveSessionChatMessage[]> {
  const session = await getLiveSessionByIdAsync(streamId);
  if (!session) return [msg];

  const messages = [...(session.chatMessages || []), msg].slice(-150);
  if (isMongoConfigured()) {
    try {
      const db = await getDb();
      if (db) {
        await db.collection('live_sessions').updateOne(
          { streamId },
          { $set: { chatMessages: messages } }
        );
      }
    } catch (err) {
      console.warn('[LiveSessionStore] Mongo chat error:', err);
    }
  }

  const disk = readSessionsFromDisk();
  const idx = disk.findIndex((s) => s.streamId === streamId);
  if (idx >= 0) {
    disk[idx].chatMessages = messages;
    writeSessionsToDisk(disk);
  }
  return messages;
}

export async function deleteChatMessageFromSessionAsync(
  streamId: string,
  messageId: string
): Promise<LiveSessionChatMessage[]> {
  const session = await getLiveSessionByIdAsync(streamId);
  if (!session) return [];

  const messages = (session.chatMessages || []).filter((m) => m.id !== messageId);
  if (isMongoConfigured()) {
    try {
      const db = await getDb();
      if (db) {
        await db.collection('live_sessions').updateOne(
          { streamId },
          { $set: { chatMessages: messages } }
        );
      }
    } catch (err) {
      console.warn('[LiveSessionStore] Mongo delete chat error:', err);
    }
  }

  const disk = readSessionsFromDisk();
  const idx = disk.findIndex((s) => s.streamId === streamId);
  if (idx >= 0) {
    disk[idx].chatMessages = messages;
    writeSessionsToDisk(disk);
  }
  return messages;
}

export async function heartbeatViewerInSessionAsync(
  streamId: string,
  viewer: LiveSessionViewer
): Promise<LiveSessionViewer[]> {
  const session = await getLiveSessionByIdAsync(streamId);
  if (!session) return [viewer];

  const now = Date.now();
  const pruned = (session.activeViewers || []).filter(
    (v) => now - v.lastSeen < 30000 && v.id !== viewer.id
  );
  const updated = [...pruned, { ...viewer, lastSeen: now }];

  if (isMongoConfigured()) {
    try {
      const db = await getDb();
      if (db) {
        await db.collection('live_sessions').updateOne(
          { streamId },
          { $set: { activeViewers: updated } }
        );
      }
    } catch (err) {
      console.warn('[LiveSessionStore] Mongo heartbeat error:', err);
    }
  }

  const disk = readSessionsFromDisk();
  const idx = disk.findIndex((s) => s.streamId === streamId);
  if (idx >= 0) {
    disk[idx].activeViewers = updated;
    writeSessionsToDisk(disk);
  }
  return updated;
}

export async function removeViewerFromSessionAsync(
  streamId: string,
  viewerId: string
): Promise<LiveSessionViewer[]> {
  const session = await getLiveSessionByIdAsync(streamId);
  if (!session) return [];

  const updated = (session.activeViewers || []).filter((v) => v.id !== viewerId);
  if (isMongoConfigured()) {
    try {
      const db = await getDb();
      if (db) {
        await db.collection('live_sessions').updateOne(
          { streamId },
          { $set: { activeViewers: updated } }
        );
      }
    } catch (err) {
      console.warn('[LiveSessionStore] Mongo leave error:', err);
    }
  }

  const disk = readSessionsFromDisk();
  const idx = disk.findIndex((s) => s.streamId === streamId);
  if (idx >= 0) {
    disk[idx].activeViewers = updated;
    writeSessionsToDisk(disk);
  }
  return updated;
}

/**
 * Checks whether a student is registered under the faculty's course or target batch.
 */
export async function isStudentEligibleForLiveSessionAsync(
  session: LiveClassSessionRecord,
  studentParams: {
    studentId?: string;
    phone?: string;
    stream?: string;
  }
): Promise<boolean> {
  // Open / All-batch broadcast
  if (
    !session.courseId ||
    session.courseId === 'all' ||
    session.targetBatch === 'All Enrolled Batches'
  ) {
    return true;
  }

  const cleanPhone = (studentParams.phone || '').replace(/\D/g, '').slice(-10);
  const cleanStudentId = (studentParams.studentId || '').trim().toLowerCase();
  const sessionCourseNorm = normalizeCourseId(session.courseId);

  // 1. Check explicit enrollments in MongoDB
  if (isMongoConfigured() && (cleanPhone.length >= 10 || cleanStudentId)) {
    try {
      const db = await getDb();
      if (db) {
        const orQuery: any[] = [];
        if (cleanStudentId) orQuery.push({ studentId: cleanStudentId }, { studentId: studentParams.studentId });
        if (cleanPhone.length >= 10) {
          orQuery.push({ studentPhone: cleanPhone }, { studentId: `msi-stu-${cleanPhone}` });
        }

        const enrollments = await db.collection('enrollments').find({ $or: orQuery }).toArray();
        const hasDirectMatch = enrollments.some(
          (e: any) => normalizeCourseId(String(e.courseId || '')) === sessionCourseNorm
        );
        if (hasDirectMatch) return true;

        // Also check if student is enrolled in ANY course taught by this teacher
        if (session.teacherId) {
          const teacher = await db.collection('teachers').findOne({
            $or: [{ id: session.teacherId }, { email: session.teacherEmail || '' }],
          });
          const teacherCourses: string[] = Array.isArray(teacher?.assignedCourseIds)
            ? teacher.assignedCourseIds.map((c: string) => normalizeCourseId(c))
            : [];
          const enrolledInTeacherCourse = enrollments.some((e: any) =>
            teacherCourses.includes(normalizeCourseId(String(e.courseId || '')))
          );
          if (enrolledInTeacherCourse) return true;
        }
      }
    } catch (err) {
      console.warn('[LiveSessionStore] Eligibility check error:', err);
    }
  }

  // 2. Fallback: Match student's registered stream/batch with the course or target batch
  const studentStreamLower = (studentParams.stream || '').toLowerCase();
  const courseTitleLower = (session.courseTitle || '').toLowerCase();
  const targetBatchLower = (session.targetBatch || '').toLowerCase();

  if (studentStreamLower) {
    if (studentStreamLower.includes('pcs') && (courseTitleLower.includes('pcs') || targetBatchLower.includes('pcs'))) {
      return true;
    }
    if (studentStreamLower.includes('clat') && (courseTitleLower.includes('clat') || targetBatchLower.includes('clat'))) {
      return true;
    }
    if (studentStreamLower.includes('judic') && (courseTitleLower.includes('judic') || targetBatchLower.includes('judic'))) {
      return true;
    }
    if (studentStreamLower.includes('ailet') && (courseTitleLower.includes('ailet') || targetBatchLower.includes('ailet'))) {
      return true;
    }
    if (studentStreamLower.includes('ugc') && (courseTitleLower.includes('ugc') || targetBatchLower.includes('ugc'))) {
      return true;
    }
    // General law stream students can join Law Entrance foundation classes
    if (
      (studentStreamLower.includes('law') || studentStreamLower.includes('llb') || studentStreamLower.includes('clat')) &&
      (courseTitleLower.includes('legal') || courseTitleLower.includes('reasoning') || courseTitleLower.includes('gk') || courseTitleLower.includes('english') || courseTitleLower.includes('constitutional'))
    ) {
      return true;
    }
  }

  // If no student info at all was provided, allow public check only for open sessions
  return false;
}
