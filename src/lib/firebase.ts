import { initializeApp } from "firebase/app";
import { getAuth } from "firebase/auth";
import { getFirestore } from "firebase/firestore";
import { getAnalytics, isSupported } from "firebase/analytics";

const firebaseConfig = {
  apiKey: "AIzaSyDEDUCuvAsYsQgB-w5m56FQ3Sk9S8j0zz0",
  authDomain: "p18-ai-personal-chef.firebaseapp.com",
  projectId: "p18-ai-personal-chef",
  storageBucket: "p18-ai-personal-chef.firebasestorage.app",
  messagingSenderId: "16656723650",
  appId: "1:16656723650:web:8e3a89663921d6df32955b",
  measurementId: "G-E4W0KW34J8"
};

// Initialize Firebase
export const app = initializeApp(firebaseConfig);
export const auth = getAuth(app);
export const db = getFirestore(app);

// Initialize Analytics safely
isSupported()
  .then((supported) => {
    if (supported) {
      getAnalytics(app);
    }
  })
  .catch((err) => {
    console.warn("Firebase Analytics is not supported in this environment:", err);
  });
