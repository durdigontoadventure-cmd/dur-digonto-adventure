import {
  createUserWithEmailAndPassword,
  signInWithEmailAndPassword,
  signInWithPopup,
  signOut,
  updateProfile,
  sendPasswordResetEmail,
} from 'firebase/auth';
import { doc, setDoc, serverTimestamp } from 'firebase/firestore';
import { auth, db, googleProvider } from './config';

export const registerWithEmail = async (email, password, name, username) => {
  const res = await createUserWithEmailAndPassword(auth, email, password);
  await updateProfile(res.user, { displayName: name });
  await setDoc(doc(db, 'users', res.user.uid), {
    uid: res.user.uid,
    name,
    username: username.toLowerCase(),
    email,
    avatar: '',
    cover: '',
    bio: '',
    location: '',
    phone: '',
    role: 'user',
    verified: false,
    followersCount: 0,
    followingCount: 0,
    tripCount: 0,
    totalKm: 0,
    badges: [],
    savedPosts: [],
    emergencyContacts: [],
    createdAt: serverTimestamp(),
  });
  return res.user;
};

export const loginWithEmail = (email, password) =>
  signInWithEmailAndPassword(auth, email, password);

export const loginWithGoogle = async () => {
  const res = await signInWithPopup(auth, googleProvider);
  await setDoc(doc(db, 'users', res.user.uid), {
    uid: res.user.uid,
    name: res.user.displayName || '',
    email: res.user.email,
    avatar: res.user.photoURL || '',
    role: 'user',
    createdAt: serverTimestamp(),
  }, { merge: true });
  return res.user;
};

export const logout = () => signOut(auth);

export const resetPassword = (email) => sendPasswordResetEmail(auth, email);