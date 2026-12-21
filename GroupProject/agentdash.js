// Agent dashboard: lists the claims assigned to the signed-in agent and sends
// approve/reject decisions to a supervisor for final sign-off.
// Author: Chris Jung

import {
  initializeApp,
  getApp,
  getApps
} from "https://www.gstatic.com/firebasejs/10.13.2/firebase-app.js";

import {
  getFirestore,
  collection,
  query,
  orderBy,
  onSnapshot,
  addDoc,
  updateDoc,
  doc,
  getDoc,
  serverTimestamp,
  where
} from "https://www.gstatic.com/firebasejs/10.13.2/firebase-firestore.js";

import {
  getAuth,
  onAuthStateChanged
} from "https://www.gstatic.com/firebasejs/10.13.2/firebase-auth.js";

const firebaseConfig = {
  apiKey: "AIzaSyCELBwpHelzKUWrCir8OMsIH6PGySsaoD8",
  authDomain: "house-inventory-manager-a0c6f.firebaseapp.com",
  projectId: "house-inventory-manager-a0c6f"
};

let app;
if (!getApps().length) {
  app = initializeApp(firebaseConfig);
} else {
  app = getApp();
}

const db = getFirestore(app);
const auth = getAuth(app);

let currentAgentId = null;
let claimsUnsubscribe = null;

(function initGreeting() {
  const el = document.getElementById("welcomeTitle");
  if (!el) return;

  onAuthStateChanged(auth, async (user) => {
    if (!user) {
      el.textContent = "Welcome, Agent!";
      return;
    }

    let display = user.displayName || (user.email ? user.email.split("@")[0] : null);

    try {
      const profileRef = doc(db, "users", user.uid);
      const snap = await getDoc(profileRef);
      if (snap.exists() && snap.data().name) {
        display = snap.data().name;
      }
    } catch (e) {
      // No profile record yet; keep the name from the auth account
    }

    el.textContent = `Welcome, ${display || "Agent"}!`;
  });
})();

const COL = "claims";
const FIELDS = {
  claimId: "claim_id",
  customer: "customer_name",
  item: "item_name",
  status: "status",
  createdAt: "date_submitted"
};

const tbody = document.getElementById("claimsBody");
const assignedEl = document.getElementById("assignedCount");
const pendingEl = document.getElementById("pendingCount");
const evidenceEl = document.getElementById("evidenceCount");

function escapeHtml(value) {
  return String(value)
    .replace(/&/g, "&amp;")
    .replace(/</g, "&lt;")
    .replace(/>/g, "&gt;")
    .replace(/"/g, "&quot;");
}

// Live listener on this agent's claims, newest first
function startClaimsListener(agentUid) {
  const colRef = collection(db, COL);
  const qClaims = query(
    colRef,
    where("assigned_agent", "==", agentUid),
    orderBy(FIELDS.createdAt, "desc")
  );

  if (claimsUnsubscribe) claimsUnsubscribe();

  claimsUnsubscribe = onSnapshot(qClaims, (snap) => {
    if (tbody) tbody.innerHTML = "";

    let totalAssigned = 0;
    let pending = 0;

    snap.forEach((d) => {
      const r = d.data();

      totalAssigned += 1;

      const claimId = r[FIELDS.claimId] ?? d.id.slice(0, 6);
      const customer = r[FIELDS.customer] ?? "—";
      const item = r[FIELDS.item] ?? "—";
      const status = r[FIELDS.status] ?? "Submitted";
      const pendingAction = r.agentPendingAction === true;

      if (status === "Submitted" || status === "Under Review") {
        pending += 1;
      }

      const approveDisabled = status === "Approved" || pendingAction;
      const rejectDisabled = status === "Rejected" || pendingAction;

      const tr = document.createElement("tr");
      tr.innerHTML = `
        <td>${escapeHtml(claimId)}</td>
        <td>${escapeHtml(customer)}</td>
        <td>${escapeHtml(item)}</td>
        <td class="status-cell">${escapeHtml(status)}</td>
        <td>
          <button class="approve-btn${approveDisabled ? " disabled" : ""}" data-id="${d.id}" ${approveDisabled ? "disabled" : ""}>Approve</button>
          <button class="reject-btn${rejectDisabled ? " disabled" : ""}" data-id="${d.id}" ${rejectDisabled ? "disabled" : ""}>Reject</button>
        </td>
      `;
      tbody.appendChild(tr);
    });

    if (assignedEl) assignedEl.textContent = String(totalAssigned);
    if (pendingEl) pendingEl.textContent = String(pending);
  });
}

onAuthStateChanged(auth, (user) => {
  if (!user) {
    currentAgentId = null;
    if (tbody) tbody.innerHTML = "";
    if (assignedEl) assignedEl.textContent = "0";
    if (pendingEl) pendingEl.textContent = "0";
    return;
  }
  currentAgentId = user.uid;
  startClaimsListener(user.uid);
});

// Count claims that have at least one evidence item attached
const claimItemsRef = collection(db, "claim_items");

onSnapshot(claimItemsRef, (snap) => {
  if (!evidenceEl) return;

  const claimIdsWithEvidence = new Set();

  snap.forEach((d) => {
    const r = d.data();
    if (r.claim_id !== undefined && r.claim_id !== null) {
      claimIdsWithEvidence.add(r.claim_id);
    }
  });

  evidenceEl.textContent = String(claimIdsWithEvidence.size);
});

tbody.addEventListener("click", async (e) => {
  const t = e.target;
  if (!(t instanceof HTMLElement)) return;

  const id = t.getAttribute("data-id");
  const row = t.closest("tr");
  const statusCell = row ? row.querySelector(".status-cell") : null;
  const currentStatus = statusCell ? statusCell.textContent.trim() : null;
  const ref = id ? doc(db, COL, id) : null;

  if (!currentAgentId && (t.classList.contains("approve-btn") || t.classList.contains("reject-btn"))) {
    alert("You must be logged in as an agent to take action.");
    return;
  }

  // Agent decisions go to agent_actions for supervisor approval. The claim is
  // flagged as pending so its buttons stay disabled until the supervisor acts.
  if (t.classList.contains("approve-btn")) {
    if (!ref || currentStatus === "Approved") return;
    try {
      await updateDoc(ref, { agentPendingAction: true });
      await addDoc(collection(db, "agent_actions"), {
        claimId: id,
        agentId: currentAgentId,
        agentDecision: "approved",
        agentReason: "",
        status: "pending",
        timestamp: serverTimestamp()
      });
    } catch (err) {
      await updateDoc(ref, { agentPendingAction: false });
    }
    return;
  }

  if (t.classList.contains("reject-btn")) {
    if (!ref || currentStatus === "Rejected") return;
    const reason = prompt("Enter reason for rejecting this claim (optional):") || "";
    try {
      await updateDoc(ref, { agentPendingAction: true });
      await addDoc(collection(db, "agent_actions"), {
        claimId: id,
        agentId: currentAgentId,
        agentDecision: "rejected",
        agentReason: reason,
        status: "pending",
        timestamp: serverTimestamp()
      });
    } catch (err) {
      await updateDoc(ref, { agentPendingAction: false });
    }
  }
});
