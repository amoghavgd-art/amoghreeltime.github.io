import {
  collection,
  deleteDoc,
  doc,
  limit,
  onSnapshot,
  query,
  serverTimestamp,
  setDoc,
  where,
  type Timestamp,
} from 'firebase/firestore';
import { db, FIREBASE_CONSOLE_FIRESTORE_URL, handleFirestoreError, OperationType } from '../firebase';
import { MAX_CUSTOM_VIBE_LENGTH, normalizePosterStyle, slugifyMovieId } from '../data/moods';
import type { MovieRecommendation, SetupAlert, WatchlistItem } from '../types';

function watchlistPath(uid: string): string {
  return `users/${uid}/watchlist`;
}

export function classifyFirestoreError(error: unknown, actionDescription: string): SetupAlert {
  const raw = error instanceof Error ? error.message : String(error);
  const lower = raw.toLowerCase();

  if (lower.includes('quota exceeded') || lower.includes('free daily')) {
    return {
      kind: 'quota',
      title: 'Firestore daily quota reached',
      message:
        'Your Firestore free-tier daily read/write limit has been reached. Quota resets at midnight Pacific.',
      details: raw,
      consoleUrl: `${FIREBASE_CONSOLE_FIRESTORE_URL}?openUpgradeDialog=true`,
      consoleLabel: 'Open Firestore Database',
    };
  }

  if (
    lower.includes('permission-denied') ||
    lower.includes('permission_denied') ||
    lower.includes('missing or insufficient permissions')
  ) {
    return {
      kind: 'firestore',
      title: 'Firestore permissions blocked this action',
      message: `Could not ${actionDescription}. Make sure Firestore security rules are deployed and your signed-in Google account has a verified email.`,
      details: raw,
      consoleUrl: FIREBASE_CONSOLE_FIRESTORE_URL,
      consoleLabel: 'Open Firestore Console',
    };
  }

  return {
    kind: 'firestore',
    title: 'Firestore connection issue',
    message: `Could not ${actionDescription}. Check your network connection and Firestore setup.`,
    details: raw,
    consoleUrl: FIREBASE_CONSOLE_FIRESTORE_URL,
    consoleLabel: 'Open Firestore Console',
  };
}

export function subscribeToWatchlist(
  uid: string,
  onItems: (items: WatchlistItem[]) => void,
  onError: (alert: SetupAlert) => void,
): () => void {
  const path = watchlistPath(uid);
  const q = query(
    collection(db, 'users', uid, 'watchlist'),
    where('ownerId', '==', uid),
    limit(100),
  );

  return onSnapshot(
    q,
    (snapshot) => {
      const items: WatchlistItem[] = snapshot.docs.map((docSnap, idx) => {
        const data = docSnap.data();
        const createdAt = data.createdAt as Timestamp | undefined;
        return {
          id: docSnap.id,
          ownerId: String(data.ownerId ?? uid),
          title: String(data.title ?? 'Untitled'),
          year: typeof data.year === 'number' ? data.year : 2000,
          oneLinePitch: String(data.oneLinePitch ?? ''),
          whyItFits: String(data.whyItFits ?? ''),
          matchScore: typeof data.matchScore === 'number' ? data.matchScore : 90,
          posterStyle: normalizePosterStyle(data.posterStyle, idx),
          moods: Array.isArray(data.moods) ? data.moods.map(String).slice(0, 3) : [],
          customVibe: typeof data.customVibe === 'string' ? data.customVibe : '',
          createdAtMs: createdAt && typeof createdAt.toMillis === 'function' ? createdAt.toMillis() : 0,
        };
      });

      items.sort((a, b) => b.createdAtMs - a.createdAtMs);
      onItems(items);
    },
    (error) => {
      onError(classifyFirestoreError(error, 'load your saved watchlist'));
      console.error('Watchlist listener error:', JSON.stringify({ path, error: error.message }));
    },
  );
}

export async function saveMovieToWatchlist(
  uid: string,
  movie: MovieRecommendation,
  moods: string[],
  customVibe: string,
): Promise<string> {
  const movieId = slugifyMovieId(movie.title, movie.year);
  const path = `${watchlistPath(uid)}/${movieId}`;

  const sanitizedMoods = moods
    .map((m) => m.trim().slice(0, 60))
    .filter(Boolean)
    .slice(0, 3);

  if (sanitizedMoods.length === 0) {
    sanitizedMoods.push('Late Night Pick');
  }

  const payload = {
    ownerId: uid,
    title: movie.title.trim().slice(0, 160),
    year: Math.min(2035, Math.max(1888, Math.round(movie.year))),
    oneLinePitch: movie.oneLinePitch.trim().slice(0, 280),
    whyItFits: movie.whyItFits.trim().slice(0, 420),
    matchScore: Math.min(100, Math.max(1, Math.round(movie.matchScore))),
    posterStyle: normalizePosterStyle(movie.posterStyle, 0),
    moods: sanitizedMoods,
    customVibe: customVibe.trim().slice(0, MAX_CUSTOM_VIBE_LENGTH),
    createdAt: serverTimestamp(),
  };

  try {
    await setDoc(doc(db, 'users', uid, 'watchlist', movieId), payload);
    return movieId;
  } catch (error) {
    handleFirestoreError(error, OperationType.CREATE, path);
  }
}

export async function deleteMovieFromWatchlist(uid: string, movieId: string): Promise<void> {
  const path = `${watchlistPath(uid)}/${movieId}`;
  try {
    await deleteDoc(doc(db, 'users', uid, 'watchlist', movieId));
  } catch (error) {
    handleFirestoreError(error, OperationType.DELETE, path);
  }
}
