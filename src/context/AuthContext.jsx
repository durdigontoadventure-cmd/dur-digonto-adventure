import React, { createContext, useContext, useState, useEffect, useRef } from 'react';
import { onAuthStateChanged, signOut } from 'firebase/auth';
import { doc, getDoc, setDoc, onSnapshot } from 'firebase/firestore';
import { auth, db } from '../firebase/config';

const AuthContext = createContext();

export const AuthProvider = ({ children }) => {
  const [user, setUser] = useState(null);
  const [profile, setProfile] = useState(null);
  const [loading, setLoading] = useState(true);
  
  // ✅ useRef দিয়ে unsubscribeProfile সংরক্ষণ
  const unsubscribeProfileRef = useRef(null);

  useEffect(() => {
    const unsubscribeAuth = onAuthStateChanged(auth, async (currentUser) => {
      setUser(currentUser);

      if (currentUser) {
        const userRef = doc(db, 'users', currentUser.uid);
        
        // ✅ ডকুমেন্ট না থাকলে নতুন তৈরি করুন
        const userSnap = await getDoc(userRef);
        if (!userSnap.exists()) {
          try {
            await setDoc(userRef, {
              uid: currentUser.uid,
              email: currentUser.email || '',
              displayName: currentUser.displayName || 'User',
              photoURL: currentUser.photoURL || '',
              createdAt: new Date(),
              role: 'user',
              posts: [],
              friends: [],
              tripCount: 0
            });
            console.log('✅ New user document created!');
          } catch (error) {
            console.error('❌ Error creating user document:', error);
          }
        }

        // ✅ আগের লিসেনার থাকলে বন্ধ করুন
        if (unsubscribeProfileRef.current) {
          unsubscribeProfileRef.current();
        }

        // ✅ রিয়েল-টাইম প্রোফাইল লিসেনার
        unsubscribeProfileRef.current = onSnapshot(userRef, (docSnap) => {
          if (docSnap.exists()) {
            setProfile({ id: docSnap.id, ...docSnap.data() });
          } else {
            setProfile(null);
          }
          setLoading(false);
        }, (error) => {
          console.error("Profile listener error:", error);
          setLoading(false);
        });

      } else {
        setProfile(null);
        setLoading(false);
      }
    });

    return () => {
      unsubscribeAuth();
      if (unsubscribeProfileRef.current) {
        unsubscribeProfileRef.current();
      }
    };
  }, []);

  // ✅ Logout ফাংশন
  const logout = async () => {
    try {
      // ✅ প্রোফাইল লিসেনার বন্ধ করুন
      if (unsubscribeProfileRef.current) {
        unsubscribeProfileRef.current();
        unsubscribeProfileRef.current = null;
      }
      await signOut(auth);
      setUser(null);
      setProfile(null);
      localStorage.removeItem('dda-theme');
    } catch (error) {
      console.error('Logout error:', error);
      throw error;
    }
  };

  return (
    <AuthContext.Provider value={{ user, profile, loading, logout }}>
      {children}
    </AuthContext.Provider>
  );
};

export const useAuth = () => {
  const context = useContext(AuthContext);
  if (!context) {
    throw new Error('useAuth must be used within an AuthProvider');
  }
  return context;
};