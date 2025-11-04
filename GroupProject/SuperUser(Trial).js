import { initializeApp } from "https://www.gstatic.com/firebasejs/10.13.2/firebase-app.js";
import {
  getFirestore, collection, query, orderBy, onSnapshot,
  updateDoc, doc, serverTimestamp
} from "https://www.gstatic.com/firebasejs/10.13.2/firebase-firestore.js";

const firebaseConfig = {
  apiKey: "YOUR_API_KEY",
  authDomain: "YOUR_AUTH_DOMAIN",
  projectId: "YOUR_PROJECT_ID",
};

const app = initializeApp(firebaseConfig);
const db = getFirestore(app);

const tbody = document.getElementById("approvalTable");
const colRef = collection(db, "superuser_requests"); 
const q = query(colRef, orderBy("createdAt", "desc"));

onSnapshot(q, (snap) => {
  tbody.innerHTML = "";
  let pending = 0, approved = 0, denied = 0;

  snap.forEach((d) => {
    const r = d.data();
    const statusColor = r.status === "approved" ? "#22c55e" : r.status === "rejected" ? "#ef4444" : "#333";

    if (r.status === "pending") pending++;
    else if (r.status === "approved") approved++;
    else if (r.status === "rejected") denied++;

    const tr = document.createElement("tr");
    tr.innerHTML = `
      <td>${r.requesterUid ?? "—"}</td>
      <td>${r.requestedRole ?? "—"}</td>
      <td>${r.justification ?? "—"}</td>
      <td>${r.status === "pending" ? `
          <button class="approve-btn" data-id="${d.id}">Approve</button>
          <button class="reject-btn" data-id="${d.id}">Deny</button>
        ` : `<span style="color:${statusColor}; font-weight:600;">${r.status.charAt(0).toUpperCase() + r.status.slice(1)}</span>`}
      </td>
    `;
    tbody.appendChild(tr);
  });

  document.getElementById("pendingCount").innerText = pending;
  document.getElementById("approvedCount").innerText = approved;
  document.getElementById("deniedCount").innerText = denied;
});


tbody.addEventListener("click", async (e) => {
  if (!(e.target instanceof HTMLElement)) return;
  const id = e.target.getAttribute("data-id");
  if (!id) return;

  const docRef = doc(db, "superuser_requests", id);

  if (e.target.classList.contains("approve-btn")) {
    await updateDoc(docRef, { status: "approved", updatedAt: serverTimestamp() });
  }
  if (e.target.classList.contains("reject-btn")) {
    const reason = prompt("Enter rejection reason (optional):") ?? "";
    await updateDoc(docRef, { status: "rejected", rejectionReason: reason, updatedAt: serverTimestamp() });
  }
});
