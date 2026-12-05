import { initializeApp, getApps } from 'firebase/app';
import {
  getAuth,
  GoogleAuthProvider,
  browserLocalPersistence,
  setPersistence,
  signInWithPopup,
  signInWithEmailAndPassword,
  createUserWithEmailAndPassword,
  sendEmailVerification,
  sendPasswordResetEmail,
  signOut,
  updateProfile,
} from 'firebase/auth';
import {
  getFirestore,
  doc,
  getDocFromServer,
} from 'firebase/firestore';
import {
  getStorage,
  ref,
  uploadBytes,
  getDownloadURL,
} from 'firebase/storage';
import { initializeAppCheck, ReCaptchaV3Provider } from 'firebase/app-check';
import firebaseConfig from '../../firebase-applet-config.json';

const app = getApps().length ? getApps()[0] : initializeApp(firebaseConfig);

export const auth = getAuth(app);
setPersistence(auth, browserLocalPersistence).catch(() => {});
export const googleProvider = new GoogleAuthProvider();
googleProvider.setCustomParameters({ prompt: 'select_account' });

export const db = firebaseConfig.firestoreDatabaseId
  ? getFirestore(app, firebaseConfig.firestoreDatabaseId)
  : getFirestore(app);

export const storage = getStorage(app);
storage.maxUploadRetryTime = 5000;
storage.maxOperationRetryTime = 5000;

// Optional Firebase App Check initialization when site key is configured
const appCheckKey = import.meta.env.VITE_FIREBASE_APP_CHECK_KEY as string | undefined;
if (typeof window !== 'undefined' && appCheckKey && appCheckKey.trim().length > 5) {
  try {
    initializeAppCheck(app, {
      provider: new ReCaptchaV3Provider(appCheckKey.trim()),
      isTokenAutoRefreshEnabled: true,
    });
  } catch (err) {
    console.warn('App Check initialization skipped:', err);
  }
}

export const PRIMARY_ADMIN_EMAIL = 'mdnipu78@gmail.com';

export enum FirestoreOperationType {
  CREATE = 'create',
  UPDATE = 'update',
  DELETE = 'delete',
  LIST = 'list',
  GET = 'get',
  WRITE = 'write',
}

export interface FirestoreErrorContext {
  error: string;
  operationType: FirestoreOperationType;
  path: string | null;
  authInfo: {
    userId?: string;
    email?: string | null;
    emailVerified?: boolean;
  };
}

export function handleFirestoreError(
  error: unknown,
  operationType: FirestoreOperationType,
  path: string | null
): FirestoreErrorContext {
  const message = error instanceof Error ? error.message : String(error);
  const context: FirestoreErrorContext = {
    error: message,
    operationType,
    path,
    authInfo: {
      userId: auth.currentUser?.uid,
      email: auth.currentUser?.email,
      emailVerified: auth.currentUser?.emailVerified,
    },
  };
  console.error('ORZEN Firestore Error:', JSON.stringify(context));
  return context;
}

export async function testFirestoreConnection(): Promise<boolean> {
  try {
    await getDocFromServer(doc(db, 'websiteSettings', 'main'));
    return true;
  } catch (error) {
    if (error instanceof Error && error.message.includes('the client is offline')) {
      console.error('Firebase Firestore unreachable: client is offline.');
    }
    return false;
  }
}

function isImageFile(file: File): boolean {
  if (file.type.startsWith('image/')) return true;
  return /\.(jpe?g|png|webp|gif|bmp|avif|heic|heif)$/i.test(file.name);
}

async function loadBitmapFromFile(file: File): Promise<{
  width: number;
  height: number;
  draw: (ctx: CanvasRenderingContext2D, w: number, h: number) => void;
  cleanup: () => void;
}> {
  return new Promise((resolve, reject) => {
    const img = new Image();
    const objectUrl = URL.createObjectURL(file);
    img.onload = () => {
      resolve({
        width: img.naturalWidth || img.width,
        height: img.naturalHeight || img.height,
        draw: (ctx, w, h) => ctx.drawImage(img, 0, 0, w, h),
        cleanup: () => URL.revokeObjectURL(objectUrl),
      });
    };
    img.onerror = () => {
      URL.revokeObjectURL(objectUrl);
      reject(new Error('Unsupported image format in this browser. Please select a JPG or PNG photo.'));
    };
    img.src = objectUrl;
  });
}

async function compressImageIfNeeded(file: File): Promise<File> {
  if (!isImageFile(file) || file.size <= 1.8 * 1024 * 1024) {
    return file;
  }
  try {
    const loaded = await loadBitmapFromFile(file);
    try {
      const maxDim = 1600;
      let { width, height } = loaded;
      if (width > maxDim || height > maxDim) {
        const ratio = Math.min(maxDim / width, maxDim / height);
        width = Math.round(width * ratio);
        height = Math.round(height * ratio);
      }
      const canvas = document.createElement('canvas');
      canvas.width = width;
      canvas.height = height;
      const ctx = canvas.getContext('2d');
      if (!ctx) return file;
      loaded.draw(ctx, width, height);
      const blob = await new Promise<Blob | null>((res) =>
        canvas.toBlob(res, 'image/jpeg', 0.85)
      );
      if (!blob) return file;
      const baseName = file.name.replace(/\.[^.]+$/, '');
      return new File([blob], `${baseName}.jpg`, { type: 'image/jpeg' });
    } finally {
      loaded.cleanup();
    }
  } catch {
    return file;
  }
}

async function compressImageToCompactDataUrl(file: File): Promise<string> {
  const loaded = await loadBitmapFromFile(file);
  try {
    const attempts = [
      { maxDim: 900, quality: 0.8 },
      { maxDim: 820, quality: 0.72 },
      { maxDim: 720, quality: 0.62 },
      { maxDim: 600, quality: 0.55 },
    ];
    let bestDataUrl = '';
    for (const attempt of attempts) {
      let { width, height } = loaded;
      if (width > attempt.maxDim || height > attempt.maxDim) {
        const ratio = Math.min(attempt.maxDim / width, attempt.maxDim / height);
        width = Math.max(1, Math.round(width * ratio));
        height = Math.max(1, Math.round(height * ratio));
      }
      const canvas = document.createElement('canvas');
      canvas.width = width;
      canvas.height = height;
      const ctx = canvas.getContext('2d');
      if (!ctx) throw new Error('Canvas image processor unavailable.');
      ctx.fillStyle = '#FFFFFF';
      ctx.fillRect(0, 0, width, height);
      loaded.draw(ctx, width, height);
      const webpUrl = canvas.toDataURL('image/webp', attempt.quality);
      const jpgUrl = canvas.toDataURL('image/jpeg', attempt.quality);
      bestDataUrl =
        webpUrl.startsWith('data:image/webp') && webpUrl.length < jpgUrl.length
          ? webpUrl
          : jpgUrl;
      if (bestDataUrl.length <= 155000) {
        return bestDataUrl;
      }
    }
    return bestDataUrl;
  } finally {
    loaded.cleanup();
  }
}

async function tryStorageUploadWithTimeout(file: File, storagePath: string): Promise<string> {
  const storageRef = ref(storage, storagePath);
  const uploadPromise = uploadBytes(storageRef, file, {
    contentType: file.type || 'image/jpeg',
  }).then((snap) => getDownloadURL(snap.ref));

  const timeoutPromise = new Promise<never>((_, reject) => {
    window.setTimeout(() => reject(new Error('Storage upload timed out')), 6000);
  });

  return Promise.race([uploadPromise, timeoutPromise]);
}

export async function uploadMediaFile(file: File, folder: string): Promise<string> {
  const prepared = await compressImageIfNeeded(file);
  const cleanName = prepared.name.replace(/[^a-zA-Z0-9._-]/g, '_');
  const storagePath = `orzen/${folder}/${Date.now()}_${cleanName}`;

  try {
    return await tryStorageUploadWithTimeout(prepared, storagePath);
  } catch (storageErr) {
    if (isImageFile(file)) {
      return await compressImageToCompactDataUrl(file);
    }
    throw new Error(
      storageErr instanceof Error
        ? 'Cloud Storage bucket is not active on Starter Tier. Please paste a YouTube, Vimeo, or direct .mp4 video URL instead.'
        : 'Video upload unavailable without Cloud Storage.'
    );
  }
}

export async function uploadReviewImageFile(file: File): Promise<string> {
  const prepared = await compressImageIfNeeded(file);
  const cleanName = prepared.name.replace(/[^a-zA-Z0-9._-]/g, '_');
  const storagePath = `reviews/${Date.now()}_${cleanName}`;
  try {
    return await tryStorageUploadWithTimeout(prepared, storagePath);
  } catch {
    if (isImageFile(file)) {
      return await compressImageToCompactDataUrl(file);
    }
    throw new Error('Unable to process selected review image.');
  }
}

export {
  signInWithPopup,
  signInWithEmailAndPassword,
  createUserWithEmailAndPassword,
  sendEmailVerification,
  sendPasswordResetEmail,
  signOut,
  updateProfile,
};
