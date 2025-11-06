// agent_dash_test.js  — dashboard + Auth-based greeting

// --- Firebase imports ---
import { initializeApp } from "https://www.gstatic.com/firebasejs/10.13.2/firebase-app.js";
import {
  getFirestore, connectFirestoreEmulator,
  collection, query, orderBy, onSnapshot,
  addDoc, updateDoc, doc, getDoc, serverTimestamp
} from "https://www.gstatic.com/firebasejs/10.13.2/firebase-firestore.js";
import {
  getAuth, onAuthStateChanged
} from "https://www.gstatic.com/firebasejs/10.13.2/firebase-auth.js";

// --- Your project config (public) ---
const firebaseConfig = {
  apiKey: "AIzaSyCELBwpHelzKUWrCir8OMsIH6PGySsaoD8",
  authDomain: "house-inventory-manager-a0c6f.firebaseapp.com",
  projectId: "house-inventory-manager-a0c6f",
};

// --- Init app, db, auth ---
const app = initializeApp(firebaseConfig);
const db  = getFirestore(app);
const auth = getAuth(app);

// --- Use Firestore Emulator only when local ---
if (["localhost", "127.0.0.1"].includes(location.hostname)) {
  connectFirestoreEmulator(db, "127.0.0.1", 8080);
  console.log("✅ Using Firestore Emulator");
}

// --- Greeting: "Welcome, <name>!" ---
// Looks for #welcomeTitle in your HTML. Works with/without users/{uid}.name
(async function initGreeting() {
  const el = document.getElementById("welcomeTitle");
  if (!el) return; // safe if element not present

  onAuthStateChanged(auth, async (user) => {
    if (!user) {
      el.textContent = "Welcome, Agent!";
      return;
    }

    // Start with best available identity
    let display = user.displayName || (user.email ? user.email.split("@")[0] : null);

    // Prefer Firestore profile name if available: users/{uid}.name
    try {
      const profileRef = doc(db, "users", user.uid);
      const snap = await getDoc(profileRef);
      if (snap.exists() && snap.data().name) {
        display = snap.data().name;
      }
    } catch (e) {
      console.warn("Could not read user profile:", e);
    }

    el.textContent = `Welcome, ${display || "Agent"}!`;
  });
})();

// --- Collection + field mapping (matches your screenshot) ---
const COL = "agent_requests";
const FIELDS = {
  claimId:   "agent_request_id",  // number/string
  customer:  "customer_name",     // string
  item:      "item_name",         // string
  status:    "status",            // "Submitted" | "Under Review" | "Approved" | "Rejected"
  createdAt: "request_date",      // Firestore Timestamp
};

// --- Table target ---
const tbody = document.getElementById("claimsBody");

// --- Live query: newest first ---
const colRef = collection(db, COL);
const q = query(colRef, orderBy(FIELDS.createdAt, "desc"));

onSnapshot(q, (snap) => {
  tbody && (tbody.innerHTML = "");
  snap.forEach((d) => {
    const r = d.data();

    // Graceful fallbacks if any field missing
    const claimId  = r[FIELDS.claimId] ?? d.id.slice(0, 6);
    const customer = r[FIELDS.customer] ?? "—";
    const item     = r[FIELDS.item] ?? "—";
    const status   = r[FIELDS.status] ?? "Submitted";

    const tr = document.createElement("tr");
    tr.innerHTML = `
      <td>${claimId}</td>
      <td>${customer}</td>
      <td>${item}</td>
      <td>${status}</td>
      <td>
        <button class="review-btn"  data-id="${d.id}">Review</button>
        <button class="approve-btn" data-id="${d.id}">Approve</button>
        <button class="reject-btn"  data-id="${d.id}">Reject</button>
        <button class="status-btn"  data-id="${d.id}">Update Status</button>
      </td>
    `;
    tbody?.appendChild(tr);
  });
});

// --- Row action handlers (writes to string "status") ---
tbody?.addEventListener("click", async (e) => {
  const t = e.target;
  if (!(t instanceof HTMLElement)) return;
  const id = t.getAttribute("data-id");
  if (!id) return;

  const ref = doc(db, COL, id);

  if (t.classList.contains("approve-btn")) {
    await updateDoc(ref, { [FIELDS.status]: "Approved" });
  } else if (t.classList.contains("reject-btn")) {
    await updateDoc(ref, { [FIELDS.status]: "Rejected" });
  } else if (t.classList.contains("status-btn")) {
    const next = prompt("Enter status (Submitted, Under Review, Approved, Rejected):");
    if (next && next.trim()) {
      await updateDoc(ref, { [FIELDS.status]: next.trim() });
    }
  }
});

// --- Optional: seed button to create a test claim quickly ---
// Add <button id="seedBtn">➕ Add Test Claim</button> in your HTML if you want to use it.
document.getElementById("seedBtn")?.addEventListener("click", async () => {
  const ref = await addDoc(colRef, {
    [FIELDS.claimId]: Math.floor(200 + Math.random() * 800),
    [FIELDS.customer]: "Test Customer",
    [FIELDS.item]: "Test Item",
    [FIELDS.status]: "Submitted",
    [FIELDS.createdAt]: serverTimestamp(),
  });
  console.log("Seeded claim:", ref.id);
});
