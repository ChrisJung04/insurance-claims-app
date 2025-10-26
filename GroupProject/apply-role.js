import { initializeApp } from "https://www.gstatic.com/firebasejs/12.4.0/firebase-app.js";
import { getAuth, onAuthStateChanged } from "https://www.gstatic.com/firebasejs/12.4.0/firebase-auth.js";
import { getFirestore, collection, addDoc, serverTimestamp } from "https://www.gstatic.com/firebasejs/12.4.0/firebase-firestore.js";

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

const form = document.getElementById("roleApplicationForm");

onAuthStateChanged(auth, (user) => {
  if (!user) {
    window.location.href = "login.html";
  }
});

form.addEventListener("submit", async (e) => {
  e.preventDefault();
  const user = auth.currentUser;
  if (!user) return;

  const selectedRole = document.getElementById("role").value;
  const reason = document.getElementById("reason").value.trim();

  if (!selectedRole || !reason) {
    alert("Please complete all fields.");
    return;
  }

  try {
    let collectionName;
    if (selectedRole === "agent") {
      collectionName = "agent-request";
    } else if (selectedRole === "supervisor") {
      collectionName = "superuser-requests";
    } else {
      alert("Invalid role selected.");
      return;
    }

    await addDoc(collection(db, collectionName), {
      user_id: user.uid,              // use Firebase UID instead of number
      is_approved: false,
      request_date: serverTimestamp(),
      reason: reason
    });

    alert(`Your ${selectedRole} application has been submitted for review.`);
    form.reset();

  } catch (err) {
  console.error("🔥 Firestore Error:", err.code, err.message);
  alert("Error submitting application: " + err.message);
}
});
