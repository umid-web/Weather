import { useEffect } from 'react';
import { onAuthStateChanged } from 'firebase/auth';
import { doc, getDoc, serverTimestamp, setDoc } from 'firebase/firestore';
import { auth, db } from '../firebase';

export const useSyncUser = () => {
  useEffect(() => {
    if (!auth || !db) return undefined;

    const unsubscribe = onAuthStateChanged(auth, async (user) => {
      if (!user) return;

      try {
        const userRef = doc(db, 'users', user.uid);
        const userSnapshot = await getDoc(userRef);
        const timestamps = { updatedAt: serverTimestamp() };

        await setDoc(userRef, userSnapshot.exists()
          ? timestamps
          : {
              displayName: user.displayName || '',
              email: user.email || '',
              createdAt: serverTimestamp(),
              ...timestamps,
            },
          { merge: true },
        );
      } catch (error) {
        console.error('User profile sync failed:', error);
      }
    });

    return unsubscribe;
  }, []);
};
