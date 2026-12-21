// Agent profile page: loads and saves the agent's record in the users collection.
// Author: Chris Jung


import { initializeApp } from "https://www.gstatic.com/firebasejs/10.13.2/firebase-app.js";
import {
  getAuth, onAuthStateChanged, connectAuthEmulator
} from "https://www.gstatic.com/firebasejs/10.13.2/firebase-auth.js";
import {
  getFirestore, connectFirestoreEmulator,
  doc, getDoc, setDoc, updateDoc, serverTimestamp
} from "https://www.gstatic.com/firebasejs/10.13.2/firebase-firestore.js";

const firebaseConfig = {
  apiKey: "AIzaSyCELBwpHelzKUWrCir8OMsIH6PGySsaoD8",
  authDomain: "house-inventory-manager-a0c6f.firebaseapp.com",
  projectId: "house-inventory-manager-a0c6f",
};

const app  = initializeApp(firebaseConfig);
const auth = getAuth(app);
const db   = getFirestore(app);

// Use the local Firebase emulators when running on this machine
if (["localhost","127.0.0.1"].includes(location.hostname)) {
  try {
    connectAuthEmulator(auth, "http://127.0.0.1:9099");
  } catch {
    // Already connected after a hot reload
  }
  connectFirestoreEmulator(db, "127.0.0.1", 8080);
  console.log("Using Firebase emulators");
}

const form       = document.getElementById("profileForm");
const roleEl     = document.getElementById("role");
const fullNameEl = document.getElementById("fullName");
const emailEl    = document.getElementById("email");
const phoneEl    = document.getElementById("phone");
const addressEl  = document.getElementById("address");
const bioEl      = document.getElementById("bio");
const picInput   = document.getElementById("picInput");
const profilePic = document.getElementById("profilePic");

roleEl.value = "agent";
roleEl.disabled = true;

picInput?.addEventListener("change", (e) => {
  const file = e.target.files?.[0];
  if (file) profilePic.src = URL.createObjectURL(file);
});

async function loadUserDoc(uid) {
  const ref = doc(db, "users", uid);
  const snap = await getDoc(ref);
  if (!snap.exists()) return null;
  const u = snap.data();

  if (u.name)       fullNameEl.value = u.name;
  if (u.email)      emailEl.value    = u.email;
  if (u.phone)      phoneEl.value    = u.phone;
  if (u.address)    addressEl.value  = u.address;
  if (u.bio)        bioEl.value      = u.bio;
  if (u.photoURL)   profilePic.src   = u.photoURL;

  return u;
}

async function saveUserDoc(uid) {
  const ref = doc(db, "users", uid);
  const payload = {
    role: "agent",
    name:   fullNameEl.value.trim(),
    email:  emailEl.value.trim(),
    phone:  phoneEl.value.trim(),
    address: addressEl.value.trim(),
    bio:     bioEl.value.trim(),
    photoURL: profilePic?.src || null,
    updatedAt: serverTimestamp(),
  };

  await setDoc(ref, payload, { merge: true });
}

function resetForm() {
  form.reset();
  if (auth.currentUser) {
    fullNameEl.value = auth.currentUser.displayName || fullNameEl.value;
    emailEl.value    = auth.currentUser.email || emailEl.value;
  }
  alert("Changes have been canceled.");
}
window.resetForm = resetForm;

form?.addEventListener("submit", async (e) => {
  e.preventDefault();
  const user = auth.currentUser;
  if (!user) {
    alert("You must be signed in to save your profile.");
    return;
  }
  try {
    await saveUserDoc(user.uid);
    alert("Profile saved.");
  } catch (err) {
    console.error(err);
    alert("Failed to save profile. Check console for details.");
  }
});

onAuthStateChanged(auth, async (user) => {
  if (!user) {
    console.warn("No user signed in. Using static placeholders.");
    return;
  }

  if (user.displayName) fullNameEl.value = user.displayName;
  if (user.email)       emailEl.value    = user.email;

  const existing = await loadUserDoc(user.uid);

  // First visit: create the agent's users record
  if (!existing) {
    await setDoc(doc(db, "users", user.uid), {
      role: "agent",
      name: fullNameEl.value || user.displayName || "",
      email: user.email || "",
      createdAt: serverTimestamp(),
      updatedAt: serverTimestamp(),
    }, { merge: true });
  }
});
