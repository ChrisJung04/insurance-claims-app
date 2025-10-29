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
  if (!user) window.location.href = "login.html";
});

form.addEventListener("submit", async (e) => {
  e.preventDefault();
  const user = auth.currentUser;
  if (!user) return;

  const requestedRole = document.getElementById("role").value;       // "agent" | "supervisor"
  const justification = document.getElementById("reason").value.trim();

  if (!["agent","supervisor"].includes(requestedRole)) {
    alert("Please choose Agent or Supervisor.");
    return;
  }
  if (!justification) {
    alert("Please complete all fields.");
    return;
  }

  try {
    await addDoc(collection(db, "roleRequests"), {
      requesterUid: user.uid,
      requestedRole,
      justification,
      status: "pending",
      createdAt: serverTimestamp(),
      updatedAt: serverTimestamp()
    });

    alert(`Your ${requestedRole} application has been submitted for review.`);
    form.reset();
  } catch (err) {
    console.error("Firestore Error:", err.code, err.message);
    alert("Error submitting application: " + err.message);
  }
});
