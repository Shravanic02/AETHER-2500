import {
  collection,
  deleteDoc,
  doc,
  getDoc,
  getDocs,
  limit,
  query,
  serverTimestamp,
  setDoc,
  updateDoc,
  where,
  writeBatch,
} from 'firebase/firestore';
import type { User } from 'firebase/auth';
import type {
  ActivityEvent,
  ChatMessage,
  Conversation,
  ModuleId,
  ThemeMode,
  UserProfile,
} from '../types/aether';
import { db, handleFirestoreError, OperationType } from '../lib/firebase';

const VALID_ID_REGEX = /^[a-zA-Z0-9_-]+$/;

function sanitizeId(raw: string): string {
  const cleaned = raw.replace(/[^a-zA-Z0-9_-]/g, '').slice(0, 128);
  if (!cleaned || !VALID_ID_REGEX.test(cleaned)) {
    throw new Error('Invalid identifier format.');
  }
  return cleaned;
}

export function createClientDocId(prefix: string): string {
  const cleanPrefix = prefix.replace(/[^a-zA-Z0-9_-]/g, '').slice(0, 24);
  const rand =
    typeof crypto !== 'undefined' && crypto.randomUUID
      ? crypto.randomUUID().replace(/-/g, '')
      : `${Date.now().toString(36)}${Math.random().toString(36).slice(2, 10)}`;
  return `${cleanPrefix}_${rand}`.slice(0, 128);
}

function clampString(value: string, maxLen: number, fallback = ''): string {
  const trimmed = value.trim();
  if (!trimmed) return fallback;
  return trimmed.slice(0, maxLen);
}

export async function ensureUserProfile(user: User): Promise<UserProfile> {
  const uid = sanitizeId(user.uid);
  const profilePath = `users/${uid}`;
  const ref = doc(db, 'users', uid);

  try {
    const snap = await getDoc(ref);
    if (snap.exists()) {
      return snap.data() as UserProfile;
    }

    const displayName = clampString(user.displayName || user.email?.split('@')[0] || 'AETHER User', 120, 'AETHER User');
    const payload: Record<string, unknown> = {
      uid,
      displayName,
      preferredLanguage: 'English',
      theme: 'dark',
      reducedMotion: false,
      memoryRetentionConsent: true,
      dataProcessingConsent: true,
      consentUpdatedAt: serverTimestamp(),
      createdAt: serverTimestamp(),
      updatedAt: serverTimestamp(),
    };

    if (user.email) {
      payload.email = clampString(user.email, 254);
    }
    if (user.photoURL) {
      payload.photoURL = clampString(user.photoURL, 500);
    }

    await setDoc(ref, payload);
    const createdSnap = await getDoc(ref);
    return createdSnap.data() as UserProfile;
  } catch (error) {
    handleFirestoreError(error, OperationType.WRITE, profilePath);
  }
}

export async function updateUserPreferences(
  uid: string,
  updates: {
    displayName?: string;
    preferredLanguage?: string;
    theme?: ThemeMode;
    reducedMotion?: boolean;
  },
): Promise<void> {
  const cleanUid = sanitizeId(uid);
  const path = `users/${cleanUid}`;
  const payload: Record<string, unknown> = {
    updatedAt: serverTimestamp(),
  };

  if (updates.displayName !== undefined) {
    payload.displayName = clampString(updates.displayName, 120, 'AETHER User');
  }
  if (updates.preferredLanguage !== undefined) {
    payload.preferredLanguage = clampString(updates.preferredLanguage, 40, 'English');
  }
  if (updates.theme !== undefined) {
    payload.theme = updates.theme === 'light' ? 'light' : 'dark';
  }
  if (updates.reducedMotion !== undefined) {
    payload.reducedMotion = Boolean(updates.reducedMotion);
  }

  try {
    await updateDoc(doc(db, 'users', cleanUid), payload);
  } catch (error) {
    handleFirestoreError(error, OperationType.UPDATE, path);
  }
}

export async function updateUserPrivacyConsent(
  uid: string,
  consents: {
    memoryRetentionConsent: boolean;
    dataProcessingConsent: boolean;
  },
): Promise<void> {
  const cleanUid = sanitizeId(uid);
  const path = `users/${cleanUid}`;

  try {
    await updateDoc(doc(db, 'users', cleanUid), {
      memoryRetentionConsent: Boolean(consents.memoryRetentionConsent),
      dataProcessingConsent: Boolean(consents.dataProcessingConsent),
      consentUpdatedAt: serverTimestamp(),
      updatedAt: serverTimestamp(),
    });
  } catch (error) {
    handleFirestoreError(error, OperationType.UPDATE, path);
  }
}

function toMillis(ts: unknown): number {
  if (!ts) return 0;
  if (typeof ts === 'string') return Date.parse(ts) || 0;
  if (typeof ts === 'object' && ts !== null && 'toMillis' in ts) {
    return typeof (ts as { toMillis: () => number }).toMillis === 'function'
      ? (ts as { toMillis: () => number }).toMillis()
      : 0;
  }
  return 0;
}

export async function listConversations(uid: string): Promise<Conversation[]> {
  const cleanUid = sanitizeId(uid);
  const path = `users/${cleanUid}/conversations`;
  try {
    const q = query(
      collection(db, 'users', cleanUid, 'conversations'),
      where('ownerId', '==', cleanUid),
      limit(50),
    );
    const snap = await getDocs(q);
    return snap.docs
      .map((d) => ({ id: d.id, ...(d.data() as Omit<Conversation, 'id'>) }))
      .sort((a, b) => toMillis(b.updatedAt) - toMillis(a.updatedAt));
  } catch (error) {
    handleFirestoreError(error, OperationType.LIST, path);
  }
}

export async function createConversation(params: {
  uid: string;
  title: string;
  moduleContext: ModuleId;
  language: string;
}): Promise<Conversation> {
  const cleanUid = sanitizeId(params.uid);
  const convId = createClientDocId('conv');
  const path = `users/${cleanUid}/conversations/${convId}`;

  const payload = {
    ownerId: cleanUid,
    title: clampString(params.title, 160, 'New Session'),
    moduleContext: params.moduleContext,
    language: clampString(params.language, 40, 'English'),
    messageCount: 0,
    lastMessagePreview: '',
    createdAt: serverTimestamp(),
    updatedAt: serverTimestamp(),
  };

  try {
    await setDoc(doc(db, 'users', cleanUid, 'conversations', convId), payload);
    return {
      id: convId,
      ownerId: cleanUid,
      title: payload.title,
      moduleContext: payload.moduleContext,
      language: payload.language,
      messageCount: 0,
      lastMessagePreview: '',
      createdAt: new Date().toISOString(),
      updatedAt: new Date().toISOString(),
    };
  } catch (error) {
    handleFirestoreError(error, OperationType.CREATE, path);
  }
}

export async function listMessages(uid: string, conversationId: string): Promise<ChatMessage[]> {
  const cleanUid = sanitizeId(uid);
  const cleanConvId = sanitizeId(conversationId);
  const path = `users/${cleanUid}/conversations/${cleanConvId}/messages`;

  try {
    const q = query(
      collection(db, 'users', cleanUid, 'conversations', cleanConvId, 'messages'),
      where('ownerId', '==', cleanUid),
      limit(100),
    );
    const snap = await getDocs(q);
    return snap.docs
      .map((d) => ({ id: d.id, ...(d.data() as Omit<ChatMessage, 'id'>) }))
      .sort((a, b) => toMillis(a.createdAt) - toMillis(b.createdAt));
  } catch (error) {
    handleFirestoreError(error, OperationType.LIST, path);
  }
}

export async function persistChatMessage(params: {
  uid: string;
  conversationId: string;
  message: Omit<ChatMessage, 'id' | 'ownerId' | 'conversationId' | 'createdAt'>;
  nextMessageCount: number;
  conversationTitle?: string;
}): Promise<ChatMessage> {
  const cleanUid = sanitizeId(params.uid);
  const cleanConvId = sanitizeId(params.conversationId);
  const msgId = createClientDocId('msg');
  const msgPath = `users/${cleanUid}/conversations/${cleanConvId}/messages/${msgId}`;

  const msgPayload: Record<string, unknown> = {
    ownerId: cleanUid,
    conversationId: cleanConvId,
    role: params.message.role,
    content: clampString(params.message.content, 20000, '...'),
    createdAt: serverTimestamp(),
  };

  if (params.message.intent) {
    msgPayload.intent = clampString(params.message.intent, 300);
  }
  if (params.message.reasoningSummary) {
    msgPayload.reasoningSummary = clampString(params.message.reasoningSummary, 2000);
  }
  if (params.message.steps && params.message.steps.length > 0) {
    msgPayload.steps = params.message.steps.slice(0, 12).map((s) => clampString(s, 500));
  }
  if (params.message.uncertaintyNote) {
    msgPayload.uncertaintyNote = clampString(params.message.uncertaintyNote, 1000);
  }
  if (params.message.recommendedActions && params.message.recommendedActions.length > 0) {
    msgPayload.recommendedActions = params.message.recommendedActions
      .slice(0, 8)
      .map((a) => clampString(a, 500));
  }
  if (typeof params.message.requiresConfirmation === 'boolean') {
    msgPayload.requiresConfirmation = params.message.requiresConfirmation;
  }
  if (params.message.modelUsed) {
    msgPayload.modelUsed = clampString(params.message.modelUsed, 80);
  }

  try {
    await setDoc(
      doc(db, 'users', cleanUid, 'conversations', cleanConvId, 'messages', msgId),
      msgPayload,
    );

    const convUpdate: Record<string, unknown> = {
      messageCount: Math.min(10000, Math.max(0, params.nextMessageCount)),
      lastMessagePreview: clampString(params.message.content.replace(/\s+/g, ' '), 240),
      updatedAt: serverTimestamp(),
    };
    if (params.conversationTitle) {
      convUpdate.title = clampString(params.conversationTitle, 160);
    }

    await updateDoc(doc(db, 'users', cleanUid, 'conversations', cleanConvId), convUpdate);

    return {
      id: msgId,
      ownerId: cleanUid,
      conversationId: cleanConvId,
      role: params.message.role,
      content: String(msgPayload.content),
      intent: params.message.intent,
      reasoningSummary: params.message.reasoningSummary,
      steps: params.message.steps,
      uncertaintyNote: params.message.uncertaintyNote,
      recommendedActions: params.message.recommendedActions,
      requiresConfirmation: params.message.requiresConfirmation,
      modelUsed: params.message.modelUsed,
      createdAt: new Date().toISOString(),
    };
  } catch (error) {
    handleFirestoreError(error, OperationType.WRITE, msgPath);
  }
}

export async function deleteConversation(uid: string, conversationId: string): Promise<void> {
  const cleanUid = sanitizeId(uid);
  const cleanConvId = sanitizeId(conversationId);
  const path = `users/${cleanUid}/conversations/${cleanConvId}`;

  try {
    const msgsSnap = await getDocs(
      query(
        collection(db, 'users', cleanUid, 'conversations', cleanConvId, 'messages'),
        where('ownerId', '==', cleanUid),
        limit(200),
      ),
    );
    const batch = writeBatch(db);
    msgsSnap.docs.forEach((d) => batch.delete(d.ref));
    batch.delete(doc(db, 'users', cleanUid, 'conversations', cleanConvId));
    await batch.commit();
  } catch (error) {
    handleFirestoreError(error, OperationType.DELETE, path);
  }
}

export async function logActivity(
  uid: string,
  category: ActivityEvent['category'],
  action: string,
  detail: string,
): Promise<void> {
  const cleanUid = sanitizeId(uid);
  const eventId = createClientDocId('act');
  const path = `users/${cleanUid}/activity/${eventId}`;

  try {
    await setDoc(doc(db, 'users', cleanUid, 'activity', eventId), {
      ownerId: cleanUid,
      category,
      action: clampString(action, 120, 'Activity'),
      detail: clampString(detail, 300),
      createdAt: serverTimestamp(),
    });
  } catch (error) {
    handleFirestoreError(error, OperationType.CREATE, path);
  }
}

export async function listRecentActivity(uid: string): Promise<ActivityEvent[]> {
  const cleanUid = sanitizeId(uid);
  const path = `users/${cleanUid}/activity`;

  try {
    const q = query(
      collection(db, 'users', cleanUid, 'activity'),
      where('ownerId', '==', cleanUid),
      limit(25),
    );
    const snap = await getDocs(q);
    return snap.docs
      .map((d) => ({ id: d.id, ...(d.data() as Omit<ActivityEvent, 'id'>) }))
      .sort((a, b) => toMillis(b.createdAt) - toMillis(a.createdAt))
      .slice(0, 15);
  } catch (error) {
    handleFirestoreError(error, OperationType.LIST, path);
  }
}

export async function exportAllUserData(uid: string): Promise<Record<string, unknown>> {
  const cleanUid = sanitizeId(uid);
  try {
    const profileSnap = await getDoc(doc(db, 'users', cleanUid));
    const convs = await listConversations(cleanUid);
    const convWithMessages = await Promise.all(
      convs.map(async (conv) => ({
        ...conv,
        messages: await listMessages(cleanUid, conv.id),
      })),
    );
    const activity = await listRecentActivity(cleanUid);

    return {
      exportedAt: new Date().toISOString(),
      platform: 'AETHER 2500',
      profile: profileSnap.exists() ? profileSnap.data() : null,
      conversations: convWithMessages,
      activity,
    };
  } catch (error) {
    handleFirestoreError(error, OperationType.GET, `users/${cleanUid}`);
  }
}

export async function deleteAllUserData(uid: string): Promise<void> {
  const cleanUid = sanitizeId(uid);
  try {
    const convs = await listConversations(cleanUid);
    for (const conv of convs) {
      await deleteConversation(cleanUid, conv.id);
    }

    const actSnap = await getDocs(
      query(
        collection(db, 'users', cleanUid, 'activity'),
        where('ownerId', '==', cleanUid),
        limit(200),
      ),
    );
    if (!actSnap.empty) {
      const batch = writeBatch(db);
      actSnap.docs.forEach((d) => batch.delete(d.ref));
      await batch.commit();
    }

    await deleteDoc(doc(db, 'users', cleanUid));
  } catch (error) {
    handleFirestoreError(error, OperationType.DELETE, `users/${cleanUid}`);
  }
}
