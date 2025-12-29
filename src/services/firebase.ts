import { initializeApp } from 'firebase/app';
import { getAuth } from 'firebase/auth';
import { getFirestore } from 'firebase/firestore';
import { getStorage } from 'firebase/storage';
import { getDatabase } from 'firebase/database';

// TODO: Replace with your Firebase Project Configuration
// You need to create a project in Firebase Console (https://console.firebase.google.com/)
// and enable Authentication (Google), Firestore, Storage, and Realtime Database.
const firebaseConfig = {
  apiKey: "AIzaSyDy8fy8C8B7E-YISm9VVNmIquh4zXs9Xig",
  authDomain: "ready-check-dota.firebaseapp.com",
  projectId: "ready-check-dota",
  storageBucket: "ready-check-dota.firebasestorage.app",
  messagingSenderId: "509159794054",
  appId: "1:509159794054:android:db991b339a5b760250f807",
  databaseURL: "https://ready-check-dota-default-rtdb.firebaseio.com"
};

const app = initializeApp(firebaseConfig);

export const auth = getAuth(app);
export const db = getFirestore(app);
export const storage = getStorage(app);
export const rtdb = getDatabase(app);

export default app;
