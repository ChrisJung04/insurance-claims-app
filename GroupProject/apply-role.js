// Author: bnoor-22
/**
 * apply-role.js
 * Handles role application submissions with validation and duplicate checking
 */

import { initializeApp } from "https://www.gstatic.com/firebasejs/10.13.2/firebase-app.js";
import { 
  getAuth, 
  onAuthStateChanged 
} from "https://www.gstatic.com/firebasejs/10.13.2/firebase-auth.js";
import { 
  getFirestore, 
  collection, 
  addDoc, 
  query,
  where,
  getDocs,
  doc,
  getDoc,
  serverTimestamp 
} from "https://www.gstatic.com/firebasejs/10.13.2/firebase-firestore.js";

// Firebase Configuration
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

// DOM Elements
const form = document.getElementById("roleApplicationForm");
const submitBtn = document.getElementById("submitBtn");
const statusMessage = document.getElementById("statusMessage");

let currentUser = null;

/**
 * Show status message to user
 */
function showStatus(message, type) {
  statusMessage.textContent = message;
  statusMessage.className = `status-message ${type}`;
  statusMessage.style.display = 'block';
  
  // Auto-hide after 5 seconds for success messages
  if (type === 'success') {
    setTimeout(() => {
      statusMessage.style.display = 'none';
    }, 5000);
  }
}

/**
 * Check if user already has a pending or approved request
 */
async function checkExistingRequest(userId) {
  try {
    const q = query(
      collection(db, 'roleRequests'),
      where('requesterUid', '==', userId)
    );
    
    const querySnapshot = await getDocs(q);
    
    if (!querySnapshot.empty) {
      // Get the most recent request
      const requests = querySnapshot.docs.map(doc => ({
        id: doc.id,
        ...doc.data()
      }));
      
      // Sort by createdAt descending
      requests.sort((a, b) => {
        const aTime = a.createdAt?.toMillis() || 0;
        const bTime = b.createdAt?.toMillis() || 0;
        return bTime - aTime;
      });
      
      const latestRequest = requests[0];
      const status = latestRequest.status?.toLowerCase() || 'pending';
      
      return {
        exists: true,
        status: status,
        role: latestRequest.requestedRole
      };
    }
    
    return { exists: false };
    
  } catch (error) {
    console.error('Error checking existing requests:', error);
    return { exists: false };
  }
}

/**
 * Get user data from Firestore
 */
async function getUserData(userId) {
  try {
    const userDoc = await getDoc(doc(db, 'users', userId));
    if (userDoc.exists()) {
      return userDoc.data();
    }
    return null;
  } catch (error) {
    console.error('Error fetching user data:', error);
    return null;
  }
}

/**
 * Auth State Change Handler
 */
onAuthStateChanged(auth, async (user) => {
  if (!user) {
    showStatus('Please sign in to apply for a role.', 'error');
    setTimeout(() => {
      window.location.href = "login.html";
    }, 2000);
    return;
  }
  
  currentUser = user;
  
  // Check for existing requests
  const existingRequest = await checkExistingRequest(user.uid);
  
  if (existingRequest.exists) {
    const status = existingRequest.status;
    const role = existingRequest.role;
    
    if (status === 'pending') {
      showStatus(
        `⏳ You already have a pending ${role} application. Please wait for administrator review.`,
        'warning'
      );
      submitBtn.disabled = true;
      form.style.opacity = '0.6';
    } else if (status === 'approved') {
      showStatus(
        `✅ Your ${role} application has been approved! Please sign out and sign back in to access your new role.`,
        'success'
      );
      submitBtn.disabled = true;
      form.style.opacity = '0.6';
    } else if (status === 'rejected') {
      showStatus(
        `❌ Your previous ${role} application was not approved. You can submit a new application.`,
        'info'
      );
    }
  }
});

/**
 * Form Submission Handler
 */
form.addEventListener("submit", async (e) => {
  e.preventDefault();
  
  const user = auth.currentUser;
  if (!user) {
    showStatus('Please sign in to submit an application.', 'error');
    return;
  }
  
  const requestedRole = document.getElementById("role").value;
  const justification = document.getElementById("reason").value.trim();
  
  // Validation
  if (!["agent", "supervisor"].includes(requestedRole)) {
    showStatus('Please select a valid role (Agent or Supervisor).', 'error');
    return;
  }
  
  if (!justification || justification.length < 20) {
    showStatus('Please provide a detailed explanation (at least 20 characters).', 'error');
    return;
  }
  
  // Check for existing pending/approved requests
  const existingRequest = await checkExistingRequest(user.uid);
  if (existingRequest.exists && 
      (existingRequest.status === 'pending' || existingRequest.status === 'approved')) {
    showStatus(
      `You already have a ${existingRequest.status} ${existingRequest.role} application.`,
      'warning'
    );
    return;
  }
  
  // Disable form during submission
  submitBtn.disabled = true;
  submitBtn.textContent = 'Submitting...';
  submitBtn.style.opacity = '0.6';
  
  try {
    // Get user data for additional info
    const userData = await getUserData(user.uid);
    const userName = userData?.name || user.displayName || user.email.split('@')[0];
    
    // Create role request document
    await addDoc(collection(db, "roleRequests"), {
      requesterUid: user.uid,
      requesterEmail: user.email,
      requesterName: userName,
      requestedRole: requestedRole,
      justification: justification,
      status: "pending",
      createdAt: serverTimestamp(),
      updatedAt: serverTimestamp()
    });
    
    showStatus(
      `✅ Your ${requestedRole} application has been submitted successfully! A supervisor will review it soon.`,
      'success'
    );
    
    // Reset form
    form.reset();
    
    // Keep button disabled to prevent duplicate submissions
    setTimeout(() => {
      showStatus(
        '⏳ Your application is pending review. You will be notified once it has been processed.',
        'info'
      );
      form.style.opacity = '0.6';
    }, 3000);
    
  } catch (err) {
    console.error("Firestore Error:", err.code, err.message);
    
    let errorMsg = "Error submitting application. ";
    
    if (err.code === 'permission-denied') {
      errorMsg += "You don't have permission to submit role requests. Please contact support.";
    } else if (err.code === 'unavailable') {
      errorMsg += "Network error. Please check your connection and try again.";
    } else {
      errorMsg += err.message;
    }
    
    showStatus(errorMsg, 'error');
    
    // Re-enable button on error
    submitBtn.disabled = false;
    submitBtn.textContent = 'Submit Application';
    submitBtn.style.opacity = '1';
  }
});
