import fs from 'fs';
import path from 'path';
import { getDb, isMongoConfigured } from './mongodb';

export interface GazetteArticle {
  id: number | string;
  slug: string;
  title: string;
  category: 'judiciary' | 'jurisprudence' | 'clat' | 'all' | 'pu-law' | 'legal-insights' | string;
  categoryLabel: string;
  date: string;
  readTime: string;
  excerpt: string;
  author: string;
  authorRole: string;
  avatar: string;
  accentColor: string;
  badge?: string;
  initialClaps?: number;
  keyTakeaways: string[];
  statutesCited: string[];
  fullSummary: string;
  content?: string;
  coverImage?: string;
  isPublished?: boolean;
  createdAt?: string;
  updatedAt?: string;
  metaTitle?: string;
  metaDescription?: string;
  urlRewrite?: string;
  canonicalUrl?: string;
}

const DATA_DIR = path.join(process.cwd(), 'data');
const BLOGS_FILE = path.join(DATA_DIR, 'blogs.json');
const DELETED_BLOGS_FILE = path.join(DATA_DIR, 'deleted_blogs.json');

const INITIAL_ARTICLES: GazetteArticle[] = [];

export function readDeletedBlogsFromDisk(): string[] {
  try {
    if (fs.existsSync(DELETED_BLOGS_FILE)) {
      const raw = fs.readFileSync(DELETED_BLOGS_FILE, 'utf-8');
      if (raw && raw.trim()) {
        const parsed = JSON.parse(raw);
        if (Array.isArray(parsed)) {
          return parsed.map((item) => String(item).toLowerCase().trim());
        }
      }
    }
    return [];
  } catch (err) {
    console.warn('[BlogStore] Error reading deleted blogs list:', err);
    return [];
  }
}

export function markBlogDeletedOnDisk(identifier: string): void {
  try {
    if (!fs.existsSync(DATA_DIR)) {
      fs.mkdirSync(DATA_DIR, { recursive: true });
    }
    const current = readDeletedBlogsFromDisk();
    const clean = String(identifier).toLowerCase().trim();
    if (!current.includes(clean)) {
      current.push(clean);
      fs.writeFileSync(DELETED_BLOGS_FILE, JSON.stringify(current, null, 2), 'utf-8');
    }
  } catch (err) {
    console.warn('[BlogStore] Error saving deleted blog identifier:', err);
  }
}

export function readBlogsFromDisk(): GazetteArticle[] {
  try {
    if (!fs.existsSync(DATA_DIR)) {
      fs.mkdirSync(DATA_DIR, { recursive: true });
    }

    const deletedIds = readDeletedBlogsFromDisk();

    if (fs.existsSync(BLOGS_FILE)) {
      const raw = fs.readFileSync(BLOGS_FILE, 'utf-8');
      if (raw && raw.trim()) {
        const parsed: GazetteArticle[] = JSON.parse(raw);
        if (Array.isArray(parsed)) {
          return parsed.filter(
            (b) =>
              !deletedIds.includes(String(b.id).toLowerCase().trim()) &&
              !deletedIds.includes(String(b.slug).toLowerCase().trim())
          );
        }
      }
    }

    const initial = INITIAL_ARTICLES.filter(
      (b) =>
        !deletedIds.includes(String(b.id).toLowerCase().trim()) &&
        !deletedIds.includes(String(b.slug).toLowerCase().trim())
    );
    fs.writeFileSync(BLOGS_FILE, JSON.stringify(initial, null, 2), 'utf-8');
    return initial;
  } catch (err) {
    console.error('[BlogStore] Error reading blogs from disk:', err);
    return [];
  }
}

export function writeBlogsToDisk(blogs: GazetteArticle[]): void {
  try {
    if (!fs.existsSync(DATA_DIR)) {
      fs.mkdirSync(DATA_DIR, { recursive: true });
    }
    fs.writeFileSync(BLOGS_FILE, JSON.stringify(blogs, null, 2), 'utf-8');
  } catch (err) {
    console.warn('[BlogStore] Error writing blogs to disk:', err);
  }
}

export async function getBlogsAsync(includeUnpublished = false): Promise<GazetteArticle[]> {
  const diskBlogs = readBlogsFromDisk();
  const deletedIds = readDeletedBlogsFromDisk();

  if (isMongoConfigured()) {
    try {
      const db = await getDb();
      if (db) {
        const mongoDocs = await db.collection('blogs').find({}).toArray();

      if (mongoDocs && mongoDocs.length > 0) {
        const mapped: GazetteArticle[] = mongoDocs.map((doc: any) => ({
          id: doc.id || doc._id?.toString(),
          slug: doc.slug || `article-${doc.id}`,
          title: doc.title || '',
          category: doc.category || 'judiciary',
          categoryLabel: doc.categoryLabel || 'Judicial Services',
          date: doc.date || 'Recent',
          readTime: doc.readTime || '5 min read',
          excerpt: doc.excerpt || '',
          author: doc.author || 'MSI Faculty',
          authorRole: doc.authorRole || 'Faculty Member',
          avatar: doc.avatar || '/images/avatars/avatar-1.webp',
          accentColor: doc.accentColor || '#89190E',
          badge: doc.badge,
          initialClaps: doc.initialClaps || 0,
          keyTakeaways: Array.isArray(doc.keyTakeaways) ? doc.keyTakeaways : [],
          statutesCited: Array.isArray(doc.statutesCited) ? doc.statutesCited : [],
          fullSummary: doc.fullSummary || doc.excerpt || '',
          content: doc.content || doc.fullSummary || '',
          coverImage: doc.coverImage,
          isPublished: doc.isPublished !== false,
          createdAt: doc.createdAt,
          updatedAt: doc.updatedAt,
          metaTitle: doc.metaTitle || doc.title,
          metaDescription: doc.metaDescription || doc.excerpt,
          urlRewrite: doc.urlRewrite || doc.slug,
          canonicalUrl: doc.canonicalUrl || `https://www.msiinstitutes.com/blog/${doc.slug}`,
        }));

        const filtered = mapped.filter(
          (b) =>
            !deletedIds.includes(String(b.id).toLowerCase().trim()) &&
            !deletedIds.includes(String(b.slug).toLowerCase().trim())
        );

        writeBlogsToDisk(filtered);
        return includeUnpublished ? filtered : filtered.filter((b) => b.isPublished !== false);
      }
    }
  } catch (err) {
      console.warn('[BlogStore] Mongo read failed, falling back to disk:', err);
    }
  }

  return includeUnpublished ? diskBlogs : diskBlogs.filter((b) => b.isPublished !== false);
}

export async function addBlogAsync(
  article: Partial<GazetteArticle>
): Promise<GazetteArticle> {
  const newId = Date.now();
  const rawTitle = article.title?.trim() || 'Untitled Article';
  const rawUrlRewrite = article.urlRewrite?.trim() || article.slug?.trim() || '';
  const slug =
    rawUrlRewrite
      ? rawUrlRewrite
          .toLowerCase()
          .replace(/[^a-z0-9-_]+/g, '-')
          .replace(/(^-|-$)/g, '')
      : rawTitle
          .toLowerCase()
          .replace(/[^a-z0-9]+/g, '-')
          .replace(/(^-|-$)/g, '');

  const metaTitle = article.metaTitle?.trim() || rawTitle;
  const metaDescription = article.metaDescription?.trim() || article.excerpt?.trim() || '';
  const canonicalUrl = article.canonicalUrl?.trim() || `https://www.msiinstitutes.com/blog/${slug}`;

  const newArticle: GazetteArticle = {
    id: newId,
    slug,
    title: rawTitle,
    category: article.category || 'judiciary',
    categoryLabel: article.categoryLabel || 'Judicial Services',
    date: article.date || new Date().toLocaleDateString('en-US', { month: 'long', year: 'numeric' }),
    readTime: article.readTime || '5 min read',
    excerpt: article.excerpt?.trim() || '',
    author: article.author?.trim() || 'MSI Faculty',
    authorRole: article.authorRole?.trim() || 'Faculty of Law',
    avatar: article.avatar || '/images/avatars/avatar-1.webp',
    accentColor: article.accentColor || '#89190E',
    badge: article.badge,
    initialClaps: article.initialClaps || 50,
    keyTakeaways: article.keyTakeaways || [],
    statutesCited: article.statutesCited || [],
    fullSummary: article.fullSummary?.trim() || article.content?.trim() || article.excerpt?.trim() || '',
    content: article.content?.trim() || article.fullSummary?.trim() || '',
    coverImage: article.coverImage,
    isPublished: article.isPublished !== false,
    metaTitle,
    metaDescription,
    urlRewrite: slug,
    canonicalUrl,
    createdAt: new Date().toISOString(),
    updatedAt: new Date().toISOString(),
  };

  const blogs = readBlogsFromDisk();
  const updated = [newArticle, ...blogs];
  writeBlogsToDisk(updated);

  if (isMongoConfigured()) {
    try {
      const db = await getDb();
      if (db) {
        await db.collection('blogs').insertOne(newArticle);
      }
    } catch (err) {
      console.warn('[BlogStore] Mongo insert failed:', err);
    }
  }

  return newArticle;
}

export async function updateBlogAsync(
  id: number | string,
  updates: Partial<GazetteArticle>
): Promise<GazetteArticle | null> {
  const blogs = readBlogsFromDisk();
  const strId = String(id).trim();
  const idx = blogs.findIndex((b) => String(b.id).trim() === strId || b.slug === strId);
  if (idx === -1) return null;

  const current = blogs[idx];

  let updatedSlug = current.slug;
  if (updates.urlRewrite !== undefined && updates.urlRewrite.trim()) {
    updatedSlug = updates.urlRewrite
      .trim()
      .toLowerCase()
      .replace(/[^a-z0-9-_]+/g, '-')
      .replace(/(^-|-$)/g, '');
  } else if (updates.slug !== undefined && updates.slug.trim()) {
    updatedSlug = updates.slug
      .trim()
      .toLowerCase()
      .replace(/[^a-z0-9-_]+/g, '-')
      .replace(/(^-|-$)/g, '');
  }

  const updated: GazetteArticle = {
    ...current,
    ...updates,
    id: current.id,
    slug: updatedSlug,
    urlRewrite: updatedSlug,
    metaTitle: updates.metaTitle !== undefined ? updates.metaTitle.trim() : (current.metaTitle || current.title),
    metaDescription: updates.metaDescription !== undefined ? updates.metaDescription.trim() : (current.metaDescription || current.excerpt),
    canonicalUrl: updates.canonicalUrl !== undefined && updates.canonicalUrl.trim()
      ? updates.canonicalUrl.trim()
      : (current.canonicalUrl || `https://www.msiinstitutes.com/blog/${updatedSlug}`),
    updatedAt: new Date().toISOString(),
  };

  blogs[idx] = updated;
  writeBlogsToDisk(blogs);

  if (isMongoConfigured()) {
    try {
      const db = await getDb();
      if (db) {
        await db.collection('blogs').updateOne(
          { $or: [{ id: current.id }, { slug: current.slug }] },
          { $set: updated }
        );
      }
    } catch (err) {
      console.warn('[BlogStore] Mongo update failed:', err);
    }
  }

  return updated;
}

export async function getBlogBySlugAsync(slugOrId: string): Promise<GazetteArticle | null> {
  const blogs = await getBlogsAsync(true);
  const clean = String(slugOrId).toLowerCase().trim().replace(/^#/, '');
  const deletedIds = readDeletedBlogsFromDisk();
  if (deletedIds.includes(clean)) return null;

  const found = blogs.find(
    (b) =>
      String(b.slug).toLowerCase().trim() === clean ||
      String(b.id).toLowerCase().trim() === clean ||
      (b.urlRewrite && String(b.urlRewrite).toLowerCase().trim() === clean)
  );
  return found || null;
}

export async function deleteBlogAsync(identifier: number | string): Promise<boolean> {
  const clean = String(identifier).toLowerCase().trim();
  markBlogDeletedOnDisk(clean);

  const blogs = readBlogsFromDisk();
  const filtered = blogs.filter(
    (b) => String(b.id).toLowerCase().trim() !== clean && String(b.slug).toLowerCase().trim() !== clean
  );
  writeBlogsToDisk(filtered);

  if (isMongoConfigured()) {
    try {
      const db = await getDb();
      if (db) {
        await db.collection('blogs').deleteMany({
          $or: [
            { id: identifier },
            { id: typeof identifier === 'string' ? Number(identifier) || identifier : identifier },
            { slug: clean },
          ],
        });
      }
    } catch (err) {
      console.warn('[BlogStore] Mongo delete failed:', err);
    }
  }

  return true;
}

