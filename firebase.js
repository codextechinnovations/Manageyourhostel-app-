import { initializeApp } from "firebase/app";
import { getFirestore } from "firebase/firestore";
import { getAuth } from "firebase/auth";
const firebaseConfig = {
  apiKey: "AIzaSyAFwLpu0bBBBWaoogWJuTSc2ji23-R40vg",
  authDomain: "myhostel-a1777.firebaseapp.com",
  projectId: "myhostel-a1777",
  storageBucket: "myhostel-a1777.firebasestorage.app",
  messagingSenderId: "798779110658",
  appId: "1:798779110658:web:54878c2e01d7dae3347e1b",
};

const app = initializeApp(firebaseConfig);
export const auth = getAuth(app);
export const db = getFirestore(app);