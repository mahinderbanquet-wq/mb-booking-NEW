import { DeskNative, isAndroid } from '../android';
import firebaseConfig from '../../firebase-applet-config.json';
import React, { createContext, useCallback, useContext, useEffect, useState } from 'react';
import {
  onAuthStateChanged,
  signInWithPopup,
  signInWithCredential,
  GoogleAuthProvider,
  signOut,
  type User,
} from 'firebase/auth';
import {
  collection,
  deleteDoc,
  doc,
  getDoc,
  limit,
  onSnapshot,
  query,
  serverTimestamp,
  setDoc,
  updateDoc,
  where,
  writeBatch,
} from 'firebase/firestore';
import {
  auth,
  configureAuthPersistence,
  db,
  googleProvider,
  handleFirestoreError,
  OperationType,
} from '../firebase';
import {
  BookingRecord,
  DEFAULT_BOOKINGS,
  DEFAULT_FIRM_SETTINGS,
  FIELD_LIMITS,
  FirmSettings,
} from '../types';
import { clampStr, sanitizeId, toNumericalShort } from '../utils/dateAndFormat';

const LS_BOOKINGS_KEY = 'mb_bookings';
const LS_FIRM_KEY = 'mb_firm_settings';
const LS_ACTIVE_KEY = 'mb_active_receipt';
const LS_REMEMBER_KEY = 'mb_remember_session';

function readLocalBookings(): BookingRecord[] {
  try {
    const raw = localStorage.getItem(LS_BOOKINGS_KEY);
    if (raw) {
      const parsed = JSON.parse(raw);
      if (Array.isArray(parsed)) return parsed;
    }
  } catch {
    // ignore
  }
  return DEFAULT_BOOKINGS;
}

function readLocalFirmSettings(): FirmSettings {
  try {
    const raw = localStorage.getItem(LS_FIRM_KEY);
    if (raw) {
      return { ...DEFAULT_FIRM_SETTINGS, ...JSON.parse(raw) };
    }
  } catch {
    // ignore
  }
  return DEFAULT_FIRM_SETTINGS;
}

function makeDefaultDraft(firm: FirmSettings): BookingRecord {
  const first = DEFAULT_BOOKINGS[0];
  return {
    ...first,
    id: `bk_${Date.now()}`,
    firmName: firm.firmName,
    firmAddress: firm.firmAddress,
    firmPhone: firm.firmPhone,
    logoInitials: firm.logoInitials,
    logoDataUrl: firm.logoDataUrl,
  };
}

interface DeskContextValue {
  authReady: boolean;
  user: User | null;
  isOnline: boolean;
  cloudSynced: boolean;
  rememberSession: boolean;
  setRememberSession: (val: boolean) => Promise<void>;
  signInWithGoogle: () => Promise<void>;
  signOutUser: () => Promise<void>;
  firmSettings: FirmSettings;
  saveFirmSettings: (next: FirmSettings) => Promise<void>;
  bookings: BookingRecord[];
  activeDraft: BookingRecord;
  setActiveDraft: React.Dispatch<React.SetStateAction<BookingRecord>>;
  editingBookingId: string | null;
  saveBooking: (draft: BookingRecord) => Promise<BookingRecord>;
  deleteBooking: (id: string) => Promise<void>;
  loadBookingIntoEntry: (booking: BookingRecord) => void;
  resetDraftForNewBooking: () => void;
  importBookings: (records: BookingRecord[]) => Promise<{ added: number; skipped: number }>;
  syncLocalToCloud: () => Promise<{ synced: number }>;
}

const DeskContext = createContext<DeskContextValue | null>(null);

export function DeskProvider({ children }: { children: React.ReactNode }) {
  const [authReady, setAuthReady] = useState(false);
  const [user, setUser] = useState<User | null>(null);
  const [isOnline, setIsOnline] = useState(() =>
    typeof navigator !== 'undefined' ? navigator.onLine : true
  );
  const [cloudSynced, setCloudSynced] = useState(false);

  const [rememberSession, setRememberSessionState] = useState<boolean>(() => {
    try {
      const saved = localStorage.getItem(LS_REMEMBER_KEY);
      return saved === null ? true : saved === 'true';
    } catch {
      return true;
    }
  });

  const [firmSettings, setFirmSettings] = useState<FirmSettings>(readLocalFirmSettings);
  const [bookings, setBookings] = useState<BookingRecord[]>(readLocalBookings);
  const [editingBookingId, setEditingBookingId] = useState<string | null>(null);

  const [activeDraft, setActiveDraft] = useState<BookingRecord>(() => {
    try {
      const raw = localStorage.getItem(LS_ACTIVE_KEY);
      if (raw) {
        return { ...makeDefaultDraft(readLocalFirmSettings()), ...JSON.parse(raw) };
      }
    } catch {
      // ignore
    }
    return makeDefaultDraft(readLocalFirmSettings());
  });

  // Track browser connectivity
  useEffect(() => {
    const onOnline = () => setIsOnline(true);
    const onOffline = () => setIsOnline(false);
    window.addEventListener('online', onOnline);
    window.addEventListener('offline', onOffline);
    return () => {
      window.removeEventListener('online', onOnline);
      window.removeEventListener('offline', onOffline);
    };
  }, []);

  // Persist local bookings & settings caches
  useEffect(() => {
    try {
      localStorage.setItem(LS_BOOKINGS_KEY, JSON.stringify(bookings));
    } catch {
      // ignore quota errors
    }
  }, [bookings]);

  useEffect(() => {
    try {
      localStorage.setItem(LS_FIRM_KEY, JSON.stringify(firmSettings));
    } catch {
      // ignore
    }
  }, [firmSettings]);

  useEffect(() => {
    try {
      localStorage.setItem(LS_ACTIVE_KEY, JSON.stringify(activeDraft));
    } catch {
      // ignore
    }
  }, [activeDraft]);

  // Auth listener
  useEffect(() => {
    const unsubscribe = onAuthStateChanged(auth, (currentUser) => {
      setUser(currentUser);
      setAuthReady(true);
      if (!currentUser) {
        setCloudSynced(false);
      }
    });
    return unsubscribe;
  }, []);

  const ensureUserProfile = useCallback(async (currentUser: User) => {
    const uid = currentUser.uid;
    const profilePath = `users/${uid}`;
    const userRef = doc(db, 'users', uid);
    try {
      const snap = await getDoc(userRef);
      if (!snap.exists()) {
        await setDoc(userRef, {
          uid,
          email: clampStr(currentUser.email || 'desk@mahinderbanquet.in', 254),
          displayName: clampStr(currentUser.displayName || 'Desk Staff', 160),
          createdAt: serverTimestamp(),
          updatedAt: serverTimestamp(),
        });
      }
    } catch (error) {
      handleFirestoreError(error, OperationType.WRITE, profilePath);
    }
  }, []);

  // Subscribe to Firestore bookings & firm settings when authenticated
  useEffect(() => {
    if (!authReady || !user) return;
    const uid = user.uid;

    ensureUserProfile(user).catch((err) => {
      console.warn('User profile sync check:', err);
    });

    const settingsPath = `users/${uid}/settings/firm`;
    const unsubSettings = onSnapshot(
      doc(db, 'users', uid, 'settings', 'firm'),
      (snap) => {
        if (snap.exists()) {
          const data = snap.data();
          const nextSettings: FirmSettings = {
            firmName: clampStr(data.firmName || DEFAULT_FIRM_SETTINGS.firmName, FIELD_LIMITS.firmName),
            firmAddress: clampStr(data.firmAddress || DEFAULT_FIRM_SETTINGS.firmAddress, FIELD_LIMITS.firmAddress),
            firmPhone: clampStr(data.firmPhone || DEFAULT_FIRM_SETTINGS.firmPhone, FIELD_LIMITS.firmPhone),
            logoInitials: clampStr(data.logoInitials || 'MB', FIELD_LIMITS.logoInitials),
            logoDataUrl: clampStr(data.logoDataUrl || '', FIELD_LIMITS.logoDataUrl),
          };
          setFirmSettings(nextSettings);
        }
      },
      (error) => {
        handleFirestoreError(error, OperationType.GET, settingsPath);
      }
    );

    const bookingsPath = `users/${uid}/bookings`;
    const bookingsQuery = query(
      collection(db, 'users', uid, 'bookings'),
      where('ownerId', '==', uid),
      limit(100)
    );

    const unsubBookings = onSnapshot(
      bookingsQuery,
      (snapshot) => {
        setCloudSynced(true);
        if (snapshot.empty) {
          return;
        }
        const cloudList: BookingRecord[] = snapshot.docs.map((d) => {
          const data = d.data();
          const updatedAtMs =
            data.updatedAt && typeof data.updatedAt.toMillis === 'function'
              ? data.updatedAt.toMillis()
              : Date.now();
          return {
            id: d.id,
            receiptNumber: String(data.receiptNumber || ''),
            bookingDate: String(data.bookingDate || ''),
            customerName: String(data.customerName || ''),
            mobileNumber: String(data.mobileNumber || ''),
            customerAddress: String(data.customerAddress || ''),
            eventDate: String(data.eventDate || ''),
            eventType: String(data.eventType || ''),
            pax: String(data.pax || ''),
            bookingType: data.bookingType === 'Non-AC' ? 'Non-AC' : 'AC',
            banquetCharges: String(data.banquetCharges || '₹51,000'),
            approxEstimate: String(data.approxEstimate || ''),
            advanceAmount: String(data.advanceAmount || ''),
            notes: String(data.notes || ''),
            firmName: String(data.firmName || firmSettings.firmName),
            firmAddress: String(data.firmAddress || firmSettings.firmAddress),
            firmPhone: String(data.firmPhone || firmSettings.firmPhone),
            updatedAtMs,
          };
        });
        cloudList.sort((a, b) => (b.updatedAtMs || 0) - (a.updatedAtMs || 0));
        setBookings(cloudList);
      },
      (error) => {
        handleFirestoreError(error, OperationType.LIST, bookingsPath);
      }
    );

    return () => {
      unsubSettings();
      unsubBookings();
    };
  }, [authReady, user, ensureUserProfile]);

  const setRememberSession = useCallback(async (val: boolean) => {
    setRememberSessionState(val);
    try {
      localStorage.setItem(LS_REMEMBER_KEY, String(val));
    } catch {
      // ignore
    }
    await configureAuthPersistence(val);
  }, []);

  const signInWithGoogle = useCallback(async () => {
    await configureAuthPersistence(rememberSession);
    const cred = isAndroid
      ? await signInWithCredential(auth, GoogleAuthProvider.credential((await DeskNative.googleSignIn({clientId: firebaseConfig.oAuthClientId})).idToken))
      : await signInWithPopup(auth, googleProvider);
    if (cred.user) {
      await ensureUserProfile(cred.user);
    }
  }, [rememberSession, ensureUserProfile]);

  const signOutUser = useCallback(async () => {
    await signOut(auth);
    setCloudSynced(false);
  }, []);

  const saveFirmSettings = useCallback(
    async (next: FirmSettings) => {
      const sanitized: FirmSettings = {
        firmName: clampStr(next.firmName || DEFAULT_FIRM_SETTINGS.firmName, FIELD_LIMITS.firmName) || DEFAULT_FIRM_SETTINGS.firmName,
        firmAddress: clampStr(next.firmAddress || DEFAULT_FIRM_SETTINGS.firmAddress, FIELD_LIMITS.firmAddress) || DEFAULT_FIRM_SETTINGS.firmAddress,
        firmPhone: clampStr(next.firmPhone || DEFAULT_FIRM_SETTINGS.firmPhone, FIELD_LIMITS.firmPhone) || DEFAULT_FIRM_SETTINGS.firmPhone,
        logoInitials: clampStr(next.logoInitials || 'MB', FIELD_LIMITS.logoInitials) || 'MB',
        logoDataUrl: clampStr(next.logoDataUrl || '', FIELD_LIMITS.logoDataUrl),
      };

      setFirmSettings(sanitized);
      setActiveDraft((prev) => ({
        ...prev,
        firmName: sanitized.firmName,
        firmAddress: sanitized.firmAddress,
        firmPhone: sanitized.firmPhone,
        logoInitials: sanitized.logoInitials,
        logoDataUrl: sanitized.logoDataUrl,
      }));

      if (user) {
        const uid = user.uid;
        const path = `users/${uid}/settings/firm`;
        const ref = doc(db, 'users', uid, 'settings', 'firm');
        try {
          const snap = await getDoc(ref);
          if (snap.exists()) {
            await updateDoc(ref, {
              firmName: sanitized.firmName,
              firmAddress: sanitized.firmAddress,
              firmPhone: sanitized.firmPhone,
              logoInitials: sanitized.logoInitials,
              logoDataUrl: sanitized.logoDataUrl || '',
              updatedAt: serverTimestamp(),
            });
          } else {
            await setDoc(ref, {
              ownerId: uid,
              firmName: sanitized.firmName,
              firmAddress: sanitized.firmAddress,
              firmPhone: sanitized.firmPhone,
              logoInitials: sanitized.logoInitials,
              logoDataUrl: sanitized.logoDataUrl || '',
              createdAt: serverTimestamp(),
              updatedAt: serverTimestamp(),
            });
          }
        } catch (error) {
          handleFirestoreError(error, OperationType.WRITE, path);
        }
      }
    },
    [user]
  );

  const sanitizeBookingForStore = useCallback(
    (draft: BookingRecord, idOverride?: string): BookingRecord => {
      const safeId = sanitizeId(idOverride || draft.id || `bk_${Date.now()}`);
      const bookingDateShort = draft.bookingDateIso
        ? toNumericalShort(draft.bookingDateIso)
        : clampStr(draft.bookingDate || '12/12/26', FIELD_LIMITS.bookingDate);

      return {
        id: safeId,
        receiptNumber: clampStr(draft.receiptNumber || `MB-${Date.now()}`, FIELD_LIMITS.receiptNumber) || `MB-${Date.now()}`,
        bookingDate: bookingDateShort || '12/12/26',
        bookingDateIso: draft.bookingDateIso,
        customerName: clampStr(draft.customerName || 'Walk-in Guest', FIELD_LIMITS.customerName) || 'Walk-in Guest',
        mobileNumber: clampStr(draft.mobileNumber || '-', FIELD_LIMITS.mobileNumber) || '-',
        customerAddress: clampStr(draft.customerAddress, FIELD_LIMITS.customerAddress),
        eventDate: clampStr(draft.eventDate || '2026-12-12', FIELD_LIMITS.eventDate) || '2026-12-12',
        eventType: clampStr(draft.eventType || 'Banquet Function', FIELD_LIMITS.eventType) || 'Banquet Function',
        pax: clampStr(draft.pax || '100', FIELD_LIMITS.pax) || '100',
        bookingType: draft.bookingType === 'Non-AC' ? 'Non-AC' : 'AC',
        banquetCharges: clampStr(draft.banquetCharges || '₹51,000', FIELD_LIMITS.banquetCharges) || '₹51,000',
        approxEstimate: clampStr(draft.approxEstimate, FIELD_LIMITS.approxEstimate),
        advanceAmount: clampStr(draft.advanceAmount, FIELD_LIMITS.advanceAmount),
        notes: clampStr(draft.notes, FIELD_LIMITS.notes),
        firmName: clampStr(firmSettings.firmName, FIELD_LIMITS.firmName),
        firmAddress: clampStr(firmSettings.firmAddress, FIELD_LIMITS.firmAddress),
        firmPhone: clampStr(firmSettings.firmPhone, FIELD_LIMITS.firmPhone),
        logoInitials: firmSettings.logoInitials,
        logoDataUrl: firmSettings.logoDataUrl,
        updatedAtMs: Date.now(),
      };
    },
    [firmSettings]
  );

  const saveBooking = useCallback(
    async (draft: BookingRecord): Promise<BookingRecord> => {
      const existingMatch = bookings.find(
        (b) =>
          (editingBookingId && b.id === editingBookingId) ||
          b.receiptNumber.trim().toLowerCase() === draft.receiptNumber.trim().toLowerCase()
      );
      const targetId = sanitizeId(existingMatch?.id || editingBookingId || draft.id || `bk_${Date.now()}`);
      const clean = sanitizeBookingForStore(draft, targetId);

      setBookings((prev) => {
        const idx = prev.findIndex((x) => x.id === clean.id);
        if (idx >= 0) {
          const copy = [...prev];
          copy[idx] = clean;
          return copy;
        }
        return [clean, ...prev];
      });
      setActiveDraft(clean);
      setEditingBookingId(clean.id);

      if (user) {
        const uid = user.uid;
        const path = `users/${uid}/bookings/${clean.id}`;
        const docRef = doc(db, 'users', uid, 'bookings', clean.id);
        try {
          const snap = await getDoc(docRef);
          const payload = {
            receiptNumber: clean.receiptNumber,
            bookingDate: clean.bookingDate,
            customerName: clean.customerName,
            mobileNumber: clean.mobileNumber,
            customerAddress: clean.customerAddress,
            eventDate: clean.eventDate,
            eventType: clean.eventType,
            pax: clean.pax,
            bookingType: clean.bookingType,
            banquetCharges: clean.banquetCharges,
            approxEstimate: clean.approxEstimate,
            advanceAmount: clean.advanceAmount,
            notes: clean.notes,
            firmName: clean.firmName,
            firmAddress: clean.firmAddress,
            firmPhone: clean.firmPhone,
          };

          if (snap.exists()) {
            await updateDoc(docRef, {
              ...payload,
              updatedAt: serverTimestamp(),
            });
          } else {
            await setDoc(docRef, {
              ownerId: uid,
              ...payload,
              createdAt: serverTimestamp(),
              updatedAt: serverTimestamp(),
            });
          }
        } catch (error) {
          handleFirestoreError(error, OperationType.WRITE, path);
        }
      }

      return clean;
    },
    [bookings, editingBookingId, sanitizeBookingForStore, user]
  );

  const deleteBooking = useCallback(
    async (id: string) => {
      const safeId = sanitizeId(id);
      setBookings((prev) => prev.filter((b) => b.id !== safeId));
      if (editingBookingId === safeId) {
        setEditingBookingId(null);
      }

      if (user) {
        const uid = user.uid;
        const path = `users/${uid}/bookings/${safeId}`;
        try {
          await deleteDoc(doc(db, 'users', uid, 'bookings', safeId));
        } catch (error) {
          handleFirestoreError(error, OperationType.DELETE, path);
        }
      }
    },
    [editingBookingId, user]
  );

  const loadBookingIntoEntry = useCallback(
    (booking: BookingRecord) => {
      setEditingBookingId(booking.id);
      setActiveDraft({
        ...booking,
        firmName: firmSettings.firmName,
        firmAddress: firmSettings.firmAddress,
        firmPhone: firmSettings.firmPhone,
        logoInitials: firmSettings.logoInitials,
        logoDataUrl: firmSettings.logoDataUrl,
      });
    },
    [firmSettings]
  );

  const resetDraftForNewBooking = useCallback(() => {
    const nextNum = 1042 + bookings.length;
    const today = new Date();
    const yyyy = today.getFullYear();
    const mm = String(today.getMonth() + 1).padStart(2, '0');
    const dd = String(today.getDate()).padStart(2, '0');
    const isoToday = `${yyyy}-${mm}-${dd}`;
    setEditingBookingId(null);
    setActiveDraft({
      id: `bk_${Date.now()}`,
      receiptNumber: `MB-${yyyy}-${nextNum}`,
      bookingDate: toNumericalShort(isoToday),
      bookingDateIso: isoToday,
      customerName: '',
      mobileNumber: '',
      customerAddress: '',
      eventDate: isoToday,
      eventType: '',
      pax: '',
      bookingType: 'AC',
      banquetCharges: '₹51,000',
      approxEstimate: '',
      advanceAmount: '',
      notes: '',
      firmName: firmSettings.firmName,
      firmAddress: firmSettings.firmAddress,
      firmPhone: firmSettings.firmPhone,
      logoInitials: firmSettings.logoInitials,
      logoDataUrl: firmSettings.logoDataUrl,
    });
  }, [bookings.length, firmSettings]);

  const importBookings = useCallback(
    async (records: BookingRecord[]): Promise<{ added: number; skipped: number }> => {
      const existingReceipts = new Set(
        bookings.map((b) => b.receiptNumber.trim().toLowerCase())
      );
      const existingIds = new Set(bookings.map((b) => b.id));
      const toAdd: BookingRecord[] = [];
      let skipped = 0;

      for (const raw of records) {
        if (!raw || typeof raw !== 'object' || !raw.receiptNumber || !raw.customerName) {
          skipped++;
          continue;
        }
        const key = String(raw.receiptNumber).trim().toLowerCase();
        if (existingReceipts.has(key)) {
          skipped++;
          continue;
        }
        existingReceipts.add(key);
        let candidateId = sanitizeId(raw.id || `bk_${Date.now()}_${toAdd.length}`);
        if (existingIds.has(candidateId)) {
          candidateId = sanitizeId(`${candidateId}_${Date.now()}`);
        }
        existingIds.add(candidateId);
        toAdd.push(sanitizeBookingForStore(raw, candidateId));
      }

      if (toAdd.length > 0) {
        setBookings((prev) => [...toAdd, ...prev]);

        if (user) {
          const uid = user.uid;
          const batch = writeBatch(db);
          for (const item of toAdd.slice(0, 100)) {
            const docRef = doc(db, 'users', uid, 'bookings', item.id);
            batch.set(docRef, {
              ownerId: uid,
              receiptNumber: item.receiptNumber,
              bookingDate: item.bookingDate,
              customerName: item.customerName,
              mobileNumber: item.mobileNumber,
              customerAddress: item.customerAddress,
              eventDate: item.eventDate,
              eventType: item.eventType,
              pax: item.pax,
              bookingType: item.bookingType,
              banquetCharges: item.banquetCharges,
              approxEstimate: item.approxEstimate,
              advanceAmount: item.advanceAmount,
              notes: item.notes,
              firmName: item.firmName,
              firmAddress: item.firmAddress,
              firmPhone: item.firmPhone,
              createdAt: serverTimestamp(),
              updatedAt: serverTimestamp(),
            });
          }
          try {
            await batch.commit();
          } catch (error) {
            handleFirestoreError(error, OperationType.WRITE, `users/${uid}/bookings`);
          }
        }
      }

      return { added: toAdd.length, skipped };
    },
    [bookings, sanitizeBookingForStore, user]
  );

  const syncLocalToCloud = useCallback(async (): Promise<{ synced: number }> => {
    if (!user) return { synced: 0 };
    const uid = user.uid;
    const batch = writeBatch(db);
    let count = 0;

    for (const b of bookings.slice(0, 50)) {
      const clean = sanitizeBookingForStore(b, b.id);
      const docRef = doc(db, 'users', uid, 'bookings', clean.id);
      const snap = await getDoc(docRef);
      const payload = {
        receiptNumber: clean.receiptNumber,
        bookingDate: clean.bookingDate,
        customerName: clean.customerName,
        mobileNumber: clean.mobileNumber,
        customerAddress: clean.customerAddress,
        eventDate: clean.eventDate,
        eventType: clean.eventType,
        pax: clean.pax,
        bookingType: clean.bookingType,
        banquetCharges: clean.banquetCharges,
        approxEstimate: clean.approxEstimate,
        advanceAmount: clean.advanceAmount,
        notes: clean.notes,
        firmName: clean.firmName,
        firmAddress: clean.firmAddress,
        firmPhone: clean.firmPhone,
      };
      if (snap.exists()) {
        batch.update(docRef, { ...payload, updatedAt: serverTimestamp() });
      } else {
        batch.set(docRef, {
          ownerId: uid,
          ...payload,
          createdAt: serverTimestamp(),
          updatedAt: serverTimestamp(),
        });
      }
      count++;
    }

    try {
      await batch.commit();
      setCloudSynced(true);
    } catch (error) {
      handleFirestoreError(error, OperationType.WRITE, `users/${uid}/bookings`);
    }

    return { synced: count };
  }, [bookings, sanitizeBookingForStore, user]);

  return (
    <DeskContext.Provider
      value={{
        authReady,
        user,
        isOnline,
        cloudSynced,
        rememberSession,
        setRememberSession,
        signInWithGoogle,
        signOutUser,
        firmSettings,
        saveFirmSettings,
        bookings,
        activeDraft,
        setActiveDraft,
        editingBookingId,
        saveBooking,
        deleteBooking,
        loadBookingIntoEntry,
        resetDraftForNewBooking,
        importBookings,
        syncLocalToCloud,
      }}
    >
      {children}
    </DeskContext.Provider>
  );
}

export function useDesk() {
  const ctx = useContext(DeskContext);
  if (!ctx) throw new Error('useDesk must be used inside DeskProvider');
  return ctx;
}
