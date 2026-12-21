// Claim review page: shows pending claims with their evidence photo and lets
// the agent approve or reject them.
// Author: Chris Jung


import { initializeApp } from "https://www.gstatic.com/firebasejs/10.13.2/firebase-app.js";
import {
  getFirestore, connectFirestoreEmulator,
  collection, query, where, orderBy, onSnapshot,
  updateDoc, doc, getDoc, addDoc, serverTimestamp
} from "https://www.gstatic.com/firebasejs/10.13.2/firebase-firestore.js";


const firebaseConfig = {
  apiKey: "AIzaSyCELBwpHelzKUWrCir8OMsIH6PGySsaoD8",
  authDomain: "house-inventory-manager-a0c6f.firebaseapp.com",
  projectId: "house-inventory-manager-a0c6f",
};


const app = initializeApp(firebaseConfig);
const db  = getFirestore(app);


if (["localhost", "127.0.0.1"].includes(location.hostname)) {
  connectFirestoreEmulator(db, "127.0.0.1", 8080);
  console.log("✅ Using Firestore Emulator");
}


const COL = "claims";
const FIELDS = {
  code: "claim_code",
  customer: "customer_name",
  submittedAt: "submitted_at",
  issue: "issue",
  image: "image_url",
  status: "status",
};


const tbody = document.getElementById("claimsTable");
const modalEl = document.getElementById("imageModal");
const modalImg = document.getElementById("claimImage");
const modalDesc = document.getElementById("claimDescription");


function escapeHtml(value) {
  return String(value)
    .replace(/&/g, "&amp;")
    .replace(/</g, "&lt;")
    .replace(/>/g, "&gt;")
    .replace(/"/g, "&quot;");
}

function fmtDate(ts) {
  if (!ts?.toDate) return "—";
  const d = ts.toDate();
  return d.toLocaleDateString(undefined, { month: "short", day: "2-digit", year: "numeric" });
}

function openModal(imageSrc, description) {
  if (modalEl) {
    modalImg.src = imageSrc || "";
    modalDesc.textContent = description || "";
    modalEl.style.display = "block";
  }
}

function closeModal() {
  if (modalEl) {
    modalEl.style.display = "none";
    modalImg.src = "";
    modalDesc.textContent = "";
  }
}

window.closeModal = closeModal;

// Claims still waiting on a decision, newest first
const colRef = collection(db, COL);
const q = query(
  colRef,
  where(FIELDS.status, "in", ["Pending", "Submitted"]),
  orderBy(FIELDS.submittedAt, "desc")
);

onSnapshot(q, (snap) => {
  tbody.innerHTML = "";
  snap.forEach((d) => {
    const r = d.data();
    const tr = document.createElement("tr");

    const code   = r[FIELDS.code] ?? d.id.slice(0, 6);
    const name   = r[FIELDS.customer] ?? "—";
    const date   = fmtDate(r[FIELDS.submittedAt]);
    const issue  = r[FIELDS.issue] ?? "—";
    const img    = r[FIELDS.image] ?? "";

    tr.innerHTML = `
      <td>${escapeHtml(code)}</td>
      <td>${escapeHtml(name)}</td>
      <td>${escapeHtml(date)}</td>
      <td>${escapeHtml(issue)}</td>
      <td>
        <button class="view-btn" data-id="${d.id}">View</button>
      </td>
      <td>
        <button class="approve-btn" data-id="${d.id}">Approve</button>
        <button class="reject-btn"  data-id="${d.id}">Reject</button>
      </td>
    `;


    tr.querySelector(".view-btn")?.addEventListener("click", () => {
      openModal(img, issue);
    });

    tr.querySelector(".approve-btn")?.addEventListener("click", async () => {
      await updateDoc(doc(db, COL, d.id), { [FIELDS.status]: "Approved" });
      alert(`Claim ${code} approved.`);
    });

    tr.querySelector(".reject-btn")?.addEventListener("click", async () => {
      await updateDoc(doc(db, COL, d.id), { [FIELDS.status]: "Rejected" });
      alert(`Claim ${code} rejected.`);
    });

    tbody.appendChild(tr);
  });
});

