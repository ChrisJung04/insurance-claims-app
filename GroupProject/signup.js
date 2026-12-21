// Author: Evan Drye
// Import Firebase SDKs
import { initializeApp } from "https://www.gstatic.com/firebasejs/12.4.0/firebase-app.js";
import { getAuth, createUserWithEmailAndPassword } from "https://www.gstatic.com/firebasejs/12.4.0/firebase-auth.js";
import { getFirestore, doc, setDoc, serverTimestamp } from "https://www.gstatic.com/firebasejs/12.4.0/firebase-firestore.js";

// Firebase config
const firebaseConfig = {
  apiKey: "AIzaSyCELBwpHelzKUWrCir8OMsIH6PGySsaoD8",
  authDomain: "house-inventory-manager-a0c6f.firebaseapp.com",
  projectId: "house-inventory-manager-a0c6f",
  storageBucket: "house-inventory-manager-a0c6f.firebasestorage.app",
  messagingSenderId: "57099653619",
  appId: "1:57099653619:web:84b76a502af09f60194286"
};

const app = initializeApp(firebaseConfig);
const auth = getAuth(app);
const db = getFirestore(app);

document.addEventListener("DOMContentLoaded", () => {
  const form = document.querySelector(".auth-form");
  const nameInput = document.getElementById("name");
  const emailInput = document.getElementById("email");
  const passwordInput = document.getElementById("password");
  const confirmPasswordInput = document.getElementById("confirm-password");

  form.addEventListener("submit", async (e) => {
    e.preventDefault();

    const name = nameInput.value.trim();
    const email = emailInput.value.trim();
    const password = passwordInput.value;
    const confirm = confirmPasswordInput.value;

    if (password !== confirm) {
      alert("Passwords do not match!");
      return;
    }

    try {
   
      const { user } = await createUserWithEmailAndPassword(auth, email, password);

      
      await setDoc(doc(db, "users", user.uid), {
        name,
        email,
        role: "user",
        createdAt: serverTimestamp(),   
        lastLogin: serverTimestamp()
      });

      alert(`Welcome, ${name}! Your account has been created.`);
      form.reset();

      window.location.replace("login.html");
      
    } catch (err) {
      console.error("Signup error:", err);
      alert(`Error: ${err.message}`);
    }
  });
});
