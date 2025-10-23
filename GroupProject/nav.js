// nav.js
import { getAuth } from "https://www.gstatic.com/firebasejs/12.4.0/firebase-auth.js";
import { getFirestore, doc, getDoc } from "https://www.gstatic.com/firebasejs/12.4.0/firebase-firestore.js";
import { initializeApp } from "https://www.gstatic.com/firebasejs/12.4.0/firebase-app.js";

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

document.addEventListener("DOMContentLoaded", async () => {
    const navLinks = document.getElementById('nav-links');
    
    // Wait for Firebase Auth state
    auth.onAuthStateChanged(async (user) => {
        // Remove Login/Signup if present
        const loginLink = document.getElementById('login-link');
        const signupLink = document.getElementById('signup-link');
        if (loginLink) loginLink.parentElement.remove();
        if (signupLink) signupLink.parentElement.remove();

        if (user) {
            // Get user role from Firestore
            const userDoc = await getDoc(doc(db, "users", user.uid));
            const role = userDoc.exists() ? userDoc.data().role : null;

            // Add Dashboard link
            if (role) {
                const dashboardLi = document.createElement('li');
                const dashboardA = document.createElement('a');
                dashboardA.textContent = 'Dashboard';
                dashboardA.href = role === 'user' ? 'userDash.html' : 'agentDash.html';
                dashboardLi.appendChild(dashboardA);
                navLinks.prepend(dashboardLi);
            }

            // Add Logout link
            const logoutLi = document.createElement('li');
            const logoutA = document.createElement('a');
            logoutA.textContent = 'Logout';
            logoutA.href = '#';
            logoutA.addEventListener('click', async () => {
                await auth.signOut();
                location.reload();
            });
            logoutLi.appendChild(logoutA);
            navLinks.appendChild(logoutLi);
        } else {
            // Not logged in: optionally keep Login/Signup
            const loginLi = document.createElement('li');
            const loginA = document.createElement('a');
            loginA.textContent = 'Login';
            loginA.id = 'login-link';
            loginA.href = 'login.html';
            loginLi.appendChild(loginA);

            const signupLi = document.createElement('li');
            const signupA = document.createElement('a');
            signupA.textContent = 'Sign Up';
            signupA.id = 'signup-link';
            signupA.href = 'signup.html';
            signupLi.appendChild(signupA);

            navLinks.appendChild(loginLi);
            navLinks.appendChild(signupLi);
        }
    });
});
