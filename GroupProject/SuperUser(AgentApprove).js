// dashboard.js
import { db } from './firebaseInit.js';
import { collection, query, orderBy, onSnapshot, doc, updateDoc, serverTimestamp } 
  from "https://www.gstatic.com/firebasejs/10.13.2/firebase-firestore.js";

// Get table and counter elements
const tbody = document.getElementById("approvalTable");
if(!tbody) return; // Only run on dashboard page

const pendingCountEl = document.getElementById("pendingCount");
const approvedCountEl = document.getElementById("approvedCount");
const deniedCountEl = document.getElementById("deniedCount");

// Reference to Firestore collection
const colRef = collection(db, "superuser_requests");
const q = query(colRef, orderBy("createdAt", "desc"));

// Listen to real-time updates
onSnapshot(q, (snap) => {
  tbody.innerHTML = "";
  let pending = 0, approved = 0, denied = 0;

  snap.forEach((d) => {
    const r = d.data();
    const statusColor = r.status === "approved" ? "#22c55e" : r.status === "rejected" ? "#ef4444" : "#333";

    // Count statuses
    if(r.status === "pending") pending++;
    else if(r.status === "approved") approved++;
    else if(r.status === "rejected") denied++;

    // Create table row
    const tr = document.createElement("tr");
    tr.innerHTML = `
      <td>${r.requesterUid ?? "—"}</td>
      <td>${r.requestedRole ?? "—"}</td>
      <td>${r.justification ?? "—"}</td>
      <td>
        ${r.status === "pending" ? `
          <button class="approve-btn" data-id="${d.id}">Approve</button>
          <button class="reject-btn" data-id="${d.id}">Deny</button>
        ` : `<span style="color:${statusColor}; font-weight:600;">
             ${r.status.charAt(0).toUpperCase() + r.status.slice(1)}
           </span>`}
      </td>
    `;
    tbody.appendChild(tr);
  });

  // Update dashboard cards
  pendingCountEl.innerText = pending;
  approvedCountEl.innerText = approved;
  deniedCountEl.innerText = denied;
});

// Handle Approve/Deny button clicks
tbody.addEventListener("click", async (e) => {
  if (!(e.target instanceof HTMLElement)) return;
  const id = e.target.getAttribute("data-id");
  if (!id) return;

  const docRef = doc(db, "superuser_requests", id);

  if (e.target.classList.contains("approve-btn")) {
    await updateDoc(docRef, { status: "approved", updatedAt: serverTimestamp() });
    alert("Request approved successfully!");
  }
  if (e.target.classList.contains("reject-btn")) {
    const reason = prompt("Enter rejection reason (optional):") ?? "";
    await updateDoc(docRef, { status: "rejected", rejectionReason: reason, updatedAt: serverTimestamp() });
    alert(" Request rejected successfully!");
  }
});

// Optional manual refresh button
window.refreshTable = () => {
  alert("Table refreshed!");
  // onSnapshot updates automatically, so no action needed
};
