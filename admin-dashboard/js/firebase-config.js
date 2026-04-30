// Firebase configuration from environment.ts
const firebaseConfig = {
    apiKey: "AIzaSyB078kNVu7NOobEY3kJGeT3aFn8HubNZW8",
    authDomain: "starsbox-f57d2.firebaseapp.com",
    projectId: "starsbox-f57d2",
    storageBucket: "starsbox-f57d2.firebasestorage.app",
    messagingSenderId: "49354843254",
    appId: "1:49354843254:web:ddc6a590d0c05301552b57",
    measurementId: "G-1Z5DW6QQ6K"
};

// Import the functions you need from the SDKs you need
import { initializeApp } from "https://www.gstatic.com/firebasejs/10.7.1/firebase-app.js";
import { getAuth } from "https://www.gstatic.com/firebasejs/10.7.1/firebase-auth.js";
import { getFirestore } from "https://www.gstatic.com/firebasejs/10.7.1/firebase-firestore.js";
import { getStorage } from "https://www.gstatic.com/firebasejs/10.7.1/firebase-storage.js";

// Initialize Firebase
const app = initializeApp(firebaseConfig);
const auth = getAuth(app);
const db = getFirestore(app);
const storage = getStorage(app);

export { auth, db, storage };
