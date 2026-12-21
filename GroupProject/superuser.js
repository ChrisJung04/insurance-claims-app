// Author: bnoor-22

// Handles all 4 superuser pages:
// 1. Overview Dashboard (superDash.html)
// 2. Agent Applications (superAgentApprove.html) 
// 3. Agent Decision Review (on superDash.html)
// 4. Profile Page (superProfile.html)

import { db, storage } from './firebaseInit.js';
import { 
  collection, 
  query, 
  orderBy, 
  onSnapshot, 
  doc, 
  getDoc,
  setDoc,
  updateDoc, 
  serverTimestamp,
  where,
  getDocs
} from "https://www.gstatic.com/firebasejs/10.13.2/firebase-firestore.js";
import { 
  ref, 
  uploadBytes, 
  getDownloadURL 
} from "https://www.gstatic.com/firebasejs/10.13.2/firebase-storage.js";


// PAGE 1: OVERVIEW DASHBOARD 
(superDash.html)
function initOverviewDashboard() {
  const overviewCards = document.querySelector('.cards');
  const agentOversightTable = document.querySelector('table tbody');
  const assignTable = document.getElementById('assignTable');
  
  if (!overviewCards) return; // Not on overview page

  console.log("Initializing Overview Dashboard...");

  // Load dashboard statistics
  async function loadDashboardStats() {
    try {
      // Total Claims
      const claimsSnapshot = await getDocs(collection(db, "claims"));
      const totalClaims = claimsSnapshot.size;
      
      // Pending Agent Actions
      const pendingActionsQuery = query(
        collection(db, "agent_actions"),
        where("superuser_status", "==", "pending")
      );
      const pendingSnapshot = await getDocs(pendingActionsQuery);
      const pendingActions = pendingSnapshot.size;
      
      // Completed Actions
      const completedActionsQuery = query(
        collection(db, "agent_actions"),
        where("superuser_status", "in", ["approved", "rejected"])
      );
      const completedSnapshot = await getDocs(completedActionsQuery);
      const completedActions = completedSnapshot.size;
      
      // Claims Assigned
      const assignedClaimsQuery = query(
        collection(db, "claims"),
        where("agent_assigned", "!=", null)
      );
      const assignedSnapshot = await getDocs(assignedClaimsQuery);
      const assignedClaims = assignedSnapshot.size;

      // Update cards
      const cards = document.querySelectorAll('.card p strong');
      if (cards[0]) cards[0].textContent = totalClaims;
      if (cards[1]) cards[1].textContent = pendingActions;
      if (cards[2]) cards[2].textContent = completedActions;
      if (cards[3]) cards[3].textContent = assignedClaims;
      
    } catch (error) {
      console.error("Error loading dashboard stats:", error);
    }
  }

  // Load Agent Oversight Table (Agent Actions pending review)
  function loadAgentOversight() {
    if (!agentOversightTable) return;
    
    const actionsRef = collection(db, "agent_actions");
    const q = query(actionsRef, orderBy("timestamp", "desc"));
    
    onSnapshot(q, (snapshot) => {
      agentOversightTable.innerHTML = "";
      
      snapshot.forEach((docSnap) => {
        const action = docSnap.data();
        const statusColor = action.superuser_status === "approved" ? "#22c55e" : 
                           action.superuser_status === "rejected" ? "#ef4444" : "#f59e0b";
        
        const tr = document.createElement("tr");
        tr.innerHTML = `
          <td>${action.action_id || docSnap.id}</td>
          <td>${action.agent_name || "Unknown Agent"}</td>
          <td>${action.claim_id || "—"}</td>
          <td>${action.action_taken || "—"}</td>
          <td><span style="color:${statusColor}; font-weight:600;">${action.superuser_status || "Pending"}</span></td>
          <td>
            ${action.superuser_status === "pending" ? `
              <button class="approve-btn" data-id="${docSnap.id}">Approve</button>
              <button class="reject-btn" data-id="${docSnap.id}">Reject</button>
              <button class="comment-btn" data-id="${docSnap.id}">Comment</button>
            ` : `<span style="color:${statusColor}">Reviewed</span>`}
          </td>
        `;
        agentOversightTable.appendChild(tr);
      });
    });
    
    // Handle button clicks
    agentOversightTable.addEventListener("click", async (e) => {
      if (!(e.target instanceof HTMLElement)) return;
      const id = e.target.getAttribute("data-id");
      if (!id) return;
      
      const actionRef = doc(db, "agent_actions", id);
      
      try {
        if (e.target.classList.contains("approve-btn")) {
          // Get the action data to find the claim
          const actionSnap = await getDoc(actionRef);
          const actionData = actionSnap.data();
          
          // Update agent action status
          await updateDoc(actionRef, { 
            superuser_status: "approved", 
            reviewed_at: serverTimestamp() 
          });
          
          // Update the actual claim status based on agent's action
          if (actionData.claim_id) {
            const claimRef = doc(db, "claims", actionData.claim_id);
            
            // If agent approved the claim, mark it as approved
            if (actionData.action_taken === "approved" || actionData.action_taken === "Approved claim") {
              await updateDoc(claimRef, { 
                status: "approved",
                final_decision: "approved",
                superuser_approved_at: serverTimestamp()
              });
            }
            // If agent rejected the claim, mark it as rejected
            else if (actionData.action_taken === "rejected" || actionData.action_taken === "Rejected claim") {
              await updateDoc(claimRef, { 
                status: "rejected",
                final_decision: "rejected",
                superuser_approved_at: serverTimestamp()
              });
            }
          }
          
          alert("✅ Agent action approved! Claim status updated.");
        }
        
        if (e.target.classList.contains("reject-btn")) {
          const reason = prompt("Enter rejection reason (optional):") || "";
          
          // Get the action data to find the claim
          const actionSnap = await getDoc(actionRef);
          const actionData = actionSnap.data();
          
          // Update agent action status
          await updateDoc(actionRef, { 
            superuser_status: "rejected", 
            rejection_reason: reason,
            reviewed_at: serverTimestamp() 
          });
          
          // Revert claim back to "under review" so it can be reassigned or reviewed again
          if (actionData.claim_id) {
            const claimRef = doc(db, "claims", actionData.claim_id);
            await updateDoc(claimRef, { 
              status: "under_review",
              rejection_note: "Agent's decision was rejected by superuser. Needs re-evaluation.",
              superuser_rejection_reason: reason,
              superuser_rejected_at: serverTimestamp()
            });
          }
          
          alert("❌ Agent action rejected! Claim reverted to under review.");
        }
        
        if (e.target.classList.contains("comment-btn")) {
          const comment = prompt("Enter your comment:");
          if (comment) {
            await updateDoc(actionRef, { 
              superuser_comment: comment,
              commented_at: serverTimestamp() 
            });
            alert("💬 Comment added!");
          }
        }
      } catch (error) {
        console.error("Error updating agent action:", error);
        alert("❌ Failed to update. Please try again.");
      }
    });
  }

  // Load Assign/Approve Claims Table
  function loadAssignTable() {
    if (!assignTable) return;
    
    const tbody = assignTable.querySelector('tbody');
    const claimsRef = collection(db, "claims");
    const q = query(claimsRef, where("status", "==", "submitted"));
    
    onSnapshot(q, (snapshot) => {
      tbody.innerHTML = "";
      
      snapshot.forEach((docSnap) => {
        const claim = docSnap.data();
        
        const tr = document.createElement("tr");
        tr.innerHTML = `
          <td>${docSnap.id}</td>
          <td>${claim.customer_name || "—"}</td>
          <td>${claim.item_name || "—"}</td>
          <td>${claim.status || "Submitted"}</td>
          <td><button class="assign-btn" data-id="${docSnap.id}">Assign</button></td>
        `;
        tbody.appendChild(tr);
      });
    });
    
    // Handle assign button
    tbody.addEventListener("click", async (e) => {
      if (e.target.classList.contains("assign-btn")) {
        const claimId = e.target.getAttribute("data-id");
        const agentEmail = prompt("Enter agent email to assign:");
        
        if (agentEmail) {
          try {
            await updateDoc(doc(db, "claims", claimId), {
              agent_assigned: agentEmail,
              status: "assigned",
              assigned_at: serverTimestamp()
            });
            alert("✅ Claim assigned to agent!");
          } catch (error) {
            console.error("Error assigning claim:", error);
            alert("❌ Failed to assign claim");
          }
        }
      }
    });
  }

  // Initialize all dashboard components
  loadDashboardStats();
  loadAgentOversight();
  loadAssignTable();
}

// ============================================
// PAGE 2: AGENT APPLICATIONS (superAgentApprove.html)
// ============================================
function initAgentApplications() {
  const approvalTable = document.getElementById("approvalTable");
  if (!approvalTable) return; // Not on agent approval page
  
  // Check if this is the agent applications page (not agent actions)
  const pageTitle = document.querySelector('.topbar h1');
  if (!pageTitle || !pageTitle.textContent.includes("Agent Approval Requests")) return;

  console.log("Initializing Agent Applications...");

  const pendingCountEl = document.getElementById("pendingCount");
  const approvedCountEl = document.getElementById("approvedCount");
  const deniedCountEl = document.getElementById("deniedCount");

  // Reference to agent application requests
  const colRef = collection(db, "agent_applications");
  const q = query(colRef, orderBy("createdAt", "desc"));

  // Listen to real-time updates
  onSnapshot(q, (snap) => {
    approvalTable.innerHTML = "";
    let pending = 0, approved = 0, denied = 0;

    snap.forEach((d) => {
      const agent = d.data();
      const statusColor = agent.status === "approved" ? "#22c55e" : 
                         agent.status === "rejected" ? "#ef4444" : "#333";

      // Count statuses
      if (agent.status === "pending") pending++;
      else if (agent.status === "approved") approved++;
      else if (agent.status === "rejected") denied++;

      // Create table row
      const tr = document.createElement("tr");
      tr.innerHTML = `
        <td>${agent.name || "—"}</td>
        <td>${agent.email || "—"}</td>
        <td>${agent.experience || "—"}</td>
        <td>${agent.region || "—"}</td>
        <td>${agent.reason || "—"}</td>
        <td>
          ${agent.status === "pending" ? `
            <button class="approve-btn" data-id="${d.id}">Approve</button>
            <button class="reject-btn" data-id="${d.id}">Deny</button>
          ` : `<span style="color:${statusColor}; font-weight:600;">
               ${agent.status.charAt(0).toUpperCase() + agent.status.slice(1)}
             </span>`}
        </td>
      `;
      approvalTable.appendChild(tr);
    });

    // Update dashboard cards
    if (pendingCountEl) pendingCountEl.innerText = pending;
    if (approvedCountEl) approvedCountEl.innerText = approved;
    if (deniedCountEl) deniedCountEl.innerText = denied;
  });

  // Handle Approve/Deny button clicks
  approvalTable.addEventListener("click", async (e) => {
    if (!(e.target instanceof HTMLElement)) return;
    const id = e.target.getAttribute("data-id");
    if (!id) return;

    const docRef = doc(db, "agent_applications", id);

    try {
      if (e.target.classList.contains("approve-btn")) {
        await updateDoc(docRef, { 
          status: "approved", 
          updatedAt: serverTimestamp() 
        });
        alert("✅ Agent application approved!");
      }

      if (e.target.classList.contains("reject-btn")) {
        const reason = prompt("Enter rejection reason (optional):") || "";
        await updateDoc(docRef, { 
          status: "rejected", 
          rejectionReason: reason, 
          updatedAt: serverTimestamp() 
        });
        alert("❌ Agent application rejected!");
      }
    } catch (error) {
      console.error("Error updating agent application:", error);
      alert("Failed to update application. Please try again.");
    }
  });

  // Refresh button
  window.refreshTable = () => {
    alert("Table refreshed!");
  };
}

// PAGE 3: AGENT DECISION REVIEW
// (This uses same table as Page 2, handled by dashboard.js)
// Already covered in initAgentApplications above


// PAGE 4: PROFILE PAGE (superProfile.html)

function initProfilePage() {
  const profileForm = document.getElementById("profileForm");
  if (!profileForm) return; // Not on profile page

  console.log("Initializing Profile Page...");

  // Load profile data
  async function loadProfile() {
    try {
      const docRef = doc(db, "superusers", "profile");
      const docSnap = await getDoc(docRef);
      
      if (docSnap.exists()) {
        const data = docSnap.data();
        const fullNameEl = document.getElementById("fullName");
        const emailEl = document.getElementById("email");
        const phoneEl = document.getElementById("phone");
        const bioEl = document.getElementById("bio");
        const profilePicEl = document.getElementById("profilePic");
        
        if (fullNameEl) fullNameEl.value = data.name || "";
        if (emailEl) emailEl.value = data.email || "";
        if (phoneEl) phoneEl.value = data.phone || "";
        if (bioEl) bioEl.value = data.bio || "";
        if (profilePicEl && data.photoURL) profilePicEl.src = data.photoURL;
      }
    } catch (error) {
      console.error("Error loading profile:", error);
      alert("Failed to load profile data");
    }
  }

  // Profile picture preview
  const profilePicInput = document.getElementById("profilePicInput");
  if (profilePicInput) {
    profilePicInput.addEventListener("change", function(e) {
      const file = e.target.files[0];
      if (file) {
        const reader = new FileReader();
        reader.onload = (event) => {
          const profilePic = document.getElementById("profilePic");
          if (profilePic) profilePic.src = event.target.result;
        };
        reader.readAsDataURL(file);
      }
    });
  }

  // Save profile
  profileForm.addEventListener("submit", async (e) => {
    e.preventDefault();

    try {
      const name = document.getElementById("fullName").value;
      const email = document.getElementById("email").value;
      const phone = document.getElementById("phone").value;
      const bio = document.getElementById("bio").value;
      const file = profilePicInput?.files[0];

      let photoURL = null;
      if (file) {
        const storageRef = ref(storage, 'profile-pictures/' + Date.now() + '_' + file.name);
        await uploadBytes(storageRef, file);
        photoURL = await getDownloadURL(storageRef);
      }

      const profileData = { name, email, phone, bio };
      if (photoURL) profileData.photoURL = photoURL;

      await setDoc(doc(db, "superusers", "profile"), profileData, { merge: true });
      alert("✅ Profile updated successfully!");
    } catch (error) {
      console.error("Error saving profile:", error);
      alert("❌ Failed to save profile. Please try again.");
    }
  });

  // Reset form
  window.resetForm = function() {
    profileForm.reset();
    const profilePic = document.getElementById("profilePic");
    if (profilePic) profilePic.src = "img/default-profile.png";
    alert("Changes have been canceled.");
  };

  // Load profile on page load
  loadProfile();
}

// INITIALIZE ALL PAGES

window.addEventListener("DOMContentLoaded", () => {
  console.log("Superuser JS loaded");
  
  // Initialize appropriate page based on elements present
  initOverviewDashboard();
  initAgentApplications();
  initProfilePage();
});
