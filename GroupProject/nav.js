// Author: Tyler Skipworth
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
  if (!navLinks) return;

  auth.onAuthStateChanged(async (user) => {
    // Remove Login/Signup links if they exist
    const loginLink = document.getElementById('login-link');
    const signupLink = document.getElementById('signup-link');
    if (loginLink) loginLink.parentElement.remove();
    if (signupLink) signupLink.parentElement.remove();

    if (user) {
      try {
        // Fetch user role from Firestore
        const userDoc = await getDoc(doc(db, "users", user.uid));
        const role = userDoc.exists() ? userDoc.data().role : null;

        if (role) {
          // Determine dashboard link based on role
          let dashboardHref = "";
          switch (role) {
            case "user":
            case "users": // supports either 'user' or 'users'
              dashboardHref = "userDash.html";
              break;
            case "agent":
              dashboardHref = "agentDash.html";
              break;
            case "supervisor":
              dashboardHref = "superDash.html";
              break;
            default:
              dashboardHref = "userDash.html"; // fallback
          }

          // Add Dashboard link
          const dashboardLi = document.createElement('li');
          const dashboardA = document.createElement('a');
          dashboardA.textContent = "Dashboard";
          dashboardA.href = dashboardHref;
          dashboardLi.appendChild(dashboardA);
          navLinks.prepend(dashboardLi);
        }

        // If the user is a regular user, show an "Apply for Role" link
        if (role === "user" || role === "users") {
        const applyLi = document.createElement('li');
        const applyA = document.createElement('a');
        applyA.textContent = "Apply for Role";
        applyA.href = "apply-role.html";
        applyLi.appendChild(applyA);
        navLinks.appendChild(applyLi);
      }

        // Add Logout link
        const logoutLi = document.createElement('li');
        const logoutA = document.createElement('a');
        logoutA.textContent = "Logout";
        logoutA.href = "#";
        logoutA.addEventListener("click", async () => {
          await auth.signOut();
          location.reload();
        });
        logoutLi.appendChild(logoutA);
        navLinks.appendChild(logoutLi);

      } catch (err) {
        console.error("Error fetching user role:", err);
      }
    } else {
      // Not logged in — show Login + Signup
      const loginLi = document.createElement('li');
      const loginA = document.createElement('a');
      loginA.textContent = "Login";
      loginA.id = "login-link";
      loginA.href = "login.html";
      loginLi.appendChild(loginA);

      const signupLi = document.createElement('li');
      const signupA = document.createElement('a');
      signupA.textContent = "Sign Up";
      signupA.id = "signup-link";
      signupA.href = "signup.html";
      signupLi.appendChild(signupA);

      navLinks.appendChild(loginLi);
      navLinks.appendChild(signupLi);
    }
  });
});
