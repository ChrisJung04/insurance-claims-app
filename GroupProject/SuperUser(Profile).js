// profile.js
import { db, storage } from './firebaseInit.js';
import { doc, getDoc, setDoc } from "https://www.gstatic.com/firebasejs/10.13.2/firebase-firestore.js";
import { ref, uploadBytes, getDownloadURL } from "https://www.gstatic.com/firebasejs/10.13.2/firebase-storage.js";

// Load profile data
async function loadProfile() {
  const docRef = doc(db, "superusers", "profile");
  const docSnap = await getDoc(docRef);

  if (docSnap.exists()) {
    const data = docSnap.data();
    document.getElementById("fullName").value = data.name || "";
    document.getElementById("email").value = data.email || "";
    document.getElementById("phone").value = data.phone || "";
    document.getElementById("bio").value = data.bio || "";
    if (data.photoURL) document.getElementById("profilePic").src = data.photoURL;
  }
}

window.addEventListener("DOMContentLoaded", loadProfile);

// Profile picture preview
document.getElementById("profilePicInput").addEventListener("change", function(e){
  const file = e.target.files[0];
  if(file){
    const reader = new FileReader();
    reader.onload = (event) => {
      document.getElementById("profilePic").src = event.target.result;
    }
    reader.readAsDataURL(file);
  }
});

// Save profile
document.getElementById("profileForm").addEventListener("submit", async (e) => {
  e.preventDefault();

  const name = document.getElementById("fullName").value;
  const email = document.getElementById("email").value;
  const phone = document.getElementById("phone").value;
  const bio = document.getElementById("bio").value;
  const file = document.getElementById("profilePicInput").files[0];

  let photoURL = null;

  if(file){
    const storageRef = ref(storage, 'profile-pictures/' + Date.now() + '_' + file.name);
    await uploadBytes(storageRef, file);
    photoURL = await getDownloadURL(storageRef);
  }

  await setDoc(doc(db, "superusers", "profile"), {
    name, email, phone, bio, photoURL
  });

  alert("✅ Profile updated successfully!");
});

// Reset form
function resetForm() {
  document.getElementById("profileForm").reset();
  document.getElementById("profilePic").src = "img/default-profile.png";
  alert("Changes have been canceled.");
}
window.resetForm = resetForm; // Make accessible from HTML onclick
