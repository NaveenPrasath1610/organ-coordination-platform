import React, { createContext, useContext, useEffect, useState, useCallback } from 'react';
import { User, onAuthStateChanged, signInWithPopup, signOut } from 'firebase/auth';
import { doc, getDoc, serverTimestamp, setDoc } from 'firebase/firestore';
import {
  auth,
  BOOTSTRAPPED_ADMIN_EMAIL,
  db,
  googleProvider,
  handleFirestoreError,
  OperationType,
  parseUserFacingError,
  testConnection,
} from '../lib/firebase';
import { AccountType, FIELD_LIMITS, PrivateContact, UserAccount } from '../types';

interface AuthContextValue {
  user: User | null;
  authReady: boolean;
  isAdmin: boolean;
  account: UserAccount | null;
  contact: PrivateContact | null;
  loadingProfile: boolean;
  signingIn: boolean;
  authError: string;
  clearAuthError: () => void;
  signInWithGoogle: () => Promise<boolean>;
  signOutUser: () => Promise<void>;
  refreshProfile: () => Promise<void>;
  saveAccountProfile: (data: {
    displayName: string;
    accountType: AccountType;
    city: string;
    region: string;
  }) => Promise<void>;
  savePrivateContact: (data: {
    phone: string;
    preferredHospital: string;
    emergencyContactName: string;
    emergencyContactPhone: string;
  }) => Promise<void>;
}

const AuthContext = createContext<AuthContextValue | null>(null);

export function AuthProvider({ children }: { children: React.ReactNode }) {
  const [user, setUser] = useState<User | null>(null);
  const [authReady, setAuthReady] = useState(false);
  const [isAdmin, setIsAdmin] = useState(false);
  const [account, setAccount] = useState<UserAccount | null>(null);
  const [contact, setContact] = useState<PrivateContact | null>(null);
  const [loadingProfile, setLoadingProfile] = useState(false);
  const [signingIn, setSigningIn] = useState(false);
  const [authError, setAuthError] = useState('');

  const clearAuthError = useCallback(() => setAuthError(''), []);

  const loadUserRecords = useCallback(async (firebaseUser: User) => {
    setLoadingProfile(true);
    try {
      const emailIsAdmin =
        Boolean(firebaseUser.emailVerified) &&
        firebaseUser.email?.toLowerCase() === BOOTSTRAPPED_ADMIN_EMAIL.toLowerCase();

      let adminDocExists = false;
      try {
        const adminSnap = await getDoc(doc(db, 'admins', firebaseUser.uid));
        adminDocExists = adminSnap.exists();
      } catch {
        adminDocExists = false;
      }
      setIsAdmin(emailIsAdmin || adminDocExists);

      try {
        const userSnap = await getDoc(doc(db, 'users', firebaseUser.uid));
        if (userSnap.exists()) {
          setAccount(userSnap.data() as UserAccount);
        } else if (firebaseUser.emailVerified) {
          const initialName = (
            firebaseUser.displayName ||
            firebaseUser.email?.split('@')[0] ||
            'Member'
          )
            .trim()
            .slice(0, FIELD_LIMITS.displayNameMax);
          const initialAccount = {
            uid: firebaseUser.uid,
            displayName: initialName || 'Member',
            accountType: 'donor' as AccountType,
            city: '',
            region: '',
            createdAt: serverTimestamp(),
            updatedAt: serverTimestamp(),
          };
          await setDoc(doc(db, 'users', firebaseUser.uid), initialAccount);
          setAccount({
            uid: firebaseUser.uid,
            displayName: initialAccount.displayName,
            accountType: 'donor',
            city: '',
            region: '',
          });
        } else {
          setAccount(null);
        }
      } catch (err) {
        handleFirestoreError(err, OperationType.GET, `users/${firebaseUser.uid}`);
      }

      try {
        const contactSnap = await getDoc(doc(db, 'contact_details', firebaseUser.uid));
        if (contactSnap.exists()) {
          setContact(contactSnap.data() as PrivateContact);
        } else {
          setContact(null);
        }
      } catch (err) {
        handleFirestoreError(err, OperationType.GET, `contact_details/${firebaseUser.uid}`);
      }
    } finally {
      setLoadingProfile(false);
    }
  }, []);

  useEffect(() => {
    testConnection();
    const unsub = onAuthStateChanged(auth, async (firebaseUser) => {
      setUser(firebaseUser);
      setAuthReady(true);
      if (firebaseUser) {
        setAuthError('');
        await loadUserRecords(firebaseUser);
      } else {
        setAccount(null);
        setContact(null);
        setIsAdmin(false);
      }
    });
    return () => unsub();
  }, [loadUserRecords]);

  const signInWithGoogle = useCallback(async (): Promise<boolean> => {
    setAuthError('');
    setSigningIn(true);
    try {
      await signInWithPopup(auth, googleProvider);
      return true;
    } catch (err) {
      setAuthError(parseUserFacingError(err));
      return false;
    } finally {
      setSigningIn(false);
    }
  }, []);

  const signOutUser = useCallback(async () => {
    setAuthError('');
    await signOut(auth);
  }, []);

  const refreshProfile = useCallback(async () => {
    if (auth.currentUser) {
      await loadUserRecords(auth.currentUser);
    }
  }, [loadUserRecords]);

  const saveAccountProfile = useCallback(
    async (data: {
      displayName: string;
      accountType: AccountType;
      city: string;
      region: string;
    }) => {
      const current = auth.currentUser;
      if (!current) throw new Error('Please sign in first.');

      const safeAccountType: AccountType =
        data.accountType === 'coordinator' && !isAdmin ? 'donor' : data.accountType;

      const payload = {
        uid: current.uid,
        displayName: data.displayName.trim().slice(0, FIELD_LIMITS.displayNameMax) || 'Member',
        accountType: safeAccountType,
        city: data.city.trim().slice(0, FIELD_LIMITS.cityMax),
        region: data.region.trim().slice(0, FIELD_LIMITS.regionMax),
        createdAt: account?.createdAt ?? serverTimestamp(),
        updatedAt: serverTimestamp(),
      };

      const path = `users/${current.uid}`;
      try {
        await setDoc(doc(db, 'users', current.uid), payload, { merge: false });
        await loadUserRecords(current);
      } catch (err) {
        handleFirestoreError(err, OperationType.WRITE, path);
      }
    },
    [account, isAdmin, loadUserRecords]
  );

  const savePrivateContact = useCallback(
    async (data: {
      phone: string;
      preferredHospital: string;
      emergencyContactName: string;
      emergencyContactPhone: string;
    }) => {
      const current = auth.currentUser;
      if (!current) throw new Error('Please sign in first.');
      const email = (current.email ?? '').trim().slice(0, FIELD_LIMITS.emailMax);
      if (!email) throw new Error('Your account does not have a verified email address.');

      const payload = {
        uid: current.uid,
        email,
        phone: data.phone.trim().slice(0, FIELD_LIMITS.phoneMax),
        preferredHospital: data.preferredHospital.trim().slice(0, FIELD_LIMITS.hospitalNameMax),
        emergencyContactName: data.emergencyContactName.trim().slice(0, FIELD_LIMITS.displayNameMax),
        emergencyContactPhone: data.emergencyContactPhone.trim().slice(0, FIELD_LIMITS.phoneMax),
        updatedAt: serverTimestamp(),
      };

      const path = `contact_details/${current.uid}`;
      try {
        await setDoc(doc(db, 'contact_details', current.uid), payload, { merge: false });
        await loadUserRecords(current);
      } catch (err) {
        handleFirestoreError(err, OperationType.WRITE, path);
      }
    },
    [loadUserRecords]
  );

  return (
    <AuthContext.Provider
      value={{
        user,
        authReady,
        isAdmin,
        account,
        contact,
        loadingProfile,
        signingIn,
        authError,
        clearAuthError,
        signInWithGoogle,
        signOutUser,
        refreshProfile,
        saveAccountProfile,
        savePrivateContact,
      }}
    >
      {children}
    </AuthContext.Provider>
  );
}

export function useAuth() {
  const ctx = useContext(AuthContext);
  if (!ctx) throw new Error('useAuth must be used inside AuthProvider');
  return ctx;
}
