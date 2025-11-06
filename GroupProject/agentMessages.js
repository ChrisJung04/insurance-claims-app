import { initializeApp } from "https://www.gstatic.com/firebasejs/10.13.2/firebase-app.js";
import {
  getAuth, onAuthStateChanged
} from "https://www.gstatic.com/firebasejs/10.13.2/firebase-auth.js";
import {
  getFirestore, connectFirestoreEmulator,
  doc, setDoc, getDoc, addDoc, collection,
  serverTimestamp, query, orderBy, onSnapshot
} from "https://www.gstatic.com/firebasejs/10.13.2/firebase-firestore.js";

const firebaseConfig = {
  apiKey: "AIzaSyCELBwpHelzKUWrCir8OMsIH6PGySsaoD8",
  authDomain: "house-inventory-manager-a0c6f.firebaseapp.com",
  projectId: "house-inventory-manager-a0c6f",
};

const app  = initializeApp(firebaseConfig);
const auth = getAuth(app);
const db   = getFirestore(app);

if (["localhost", "127.0.0.1"].includes(location.hostname)) {
  connectFirestoreEmulator(db, "127.0.0.1", 8080);
  console.log("Firestore Emulator connected");
}

const customerCards    = document.querySelectorAll('.customer-card');
const chatCustomerName = document.getElementById('chatCustomerName');
const chatCustomerId   = document.getElementById('chatCustomerId');
const messageList      = document.getElementById('messageList');
const messageInput     = document.getElementById('messageInput');
const messageForm      = document.getElementById('messageForm');

let activeCustomer = { id: 'CUST001', name: 'John Doe' };
let unsubMessages = null;  
let agent = { uid: null, name: null, email: null };

function threadIdFor(agentUid, customerId) {
  return `agent:${agentUid}__customer:${customerId}`;
}

function renderMessage({ senderType, text }) {
  const el = document.createElement('div');
  el.className = `message ${senderType === 'agent' ? 'agent' : 'customer'}`;
  el.textContent = text;
  messageList.appendChild(el);
  messageList.scrollTop = messageList.scrollHeight;
}

function clearMessages() {
  messageList.innerHTML = '';
}

function listenToThread(agentUid, customer) {
  if (unsubMessages) {
    unsubMessages();
    unsubMessages = null;
  }

  const tid = threadIdFor(agentUid, customer.id);

  const threadRef = doc(db, "threads", tid);
  setDoc(threadRef, {
    type: "agent-customer",
    agentUid,
    customerId: customer.id,
    customerName: customer.name,
    updatedAt: serverTimestamp()
  }, { merge: true }).catch(console.error);

  const msgsRef = collection(db, "threads", tid, "messages");
  const q = query(msgsRef, orderBy("createdAt", "asc"));

  clearMessages();
  unsubMessages = onSnapshot(q, (snap) => {
    clearMessages();
    snap.forEach((docSnap) => {
      const m = docSnap.data();
      renderMessage(m);
    });
  }, (err) => console.error("onSnapshot error:", err));
}

async function sendMessage(text) {
  if (!agent.uid) return;
  const tid = threadIdFor(agent.uid, activeCustomer.id);
  const msgsRef = collection(db, "threads", tid, "messages");

  await addDoc(msgsRef, {
    text,
    senderType: "agent",         
    senderUid: agent.uid,         
    createdAt: serverTimestamp()
  });

  await setDoc(doc(db, "threads", tid), {
    updatedAt: serverTimestamp()
  }, { merge: true });
}

customerCards.forEach(card => {
  card.addEventListener('click', () => {
    customerCards.forEach(c => c.classList.remove('active'));
    card.classList.add('active');

    activeCustomer = { id: card.dataset.id, name: card.dataset.name };
    chatCustomerName.textContent = activeCustomer.name;
    chatCustomerId.textContent   = `Customer ID: ${activeCustomer.id}`;

    if (agent.uid) {
      listenToThread(agent.uid, activeCustomer);
    }
  });
});

messageForm.addEventListener('submit', async (e) => {
  e.preventDefault();
  const text = messageInput.value.trim();
  if (!text || !agent.uid) return;

  await sendMessage(text);
  messageInput.value = "";
});

onAuthStateChanged(auth, async (user) => {
  if (!user) {
    console.warn("No user signed in. Messages will not send.");
    return;
  }

  agent.uid   = user.uid;
  agent.email = user.email || null;
  agent.name  = user.displayName || "Agent";

  listenToThread(agent.uid, activeCustomer);
});
