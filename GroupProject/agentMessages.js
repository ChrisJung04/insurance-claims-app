// Agent messaging: lists customers and opens a live chat thread with each one.
// Author: Chris Jung

import {
  initializeApp,
  getApp,
  getApps,
} from "https://www.gstatic.com/firebasejs/10.13.2/firebase-app.js";

import {
  getFirestore,
  collection,
  query,
  where,
  onSnapshot,
  addDoc,
  doc,
  setDoc,
  serverTimestamp,
} from "https://www.gstatic.com/firebasejs/10.13.2/firebase-firestore.js";

import {
  getAuth,
  onAuthStateChanged,
} from "https://www.gstatic.com/firebasejs/10.13.2/firebase-auth.js";

const firebaseConfig = {
  apiKey: "AIzaSyCELBwpHelzKUWrCir8OMsIH6PGySsaoD8",
  authDomain: "house-inventory-manager-a0c6f.firebaseapp.com",
  projectId: "house-inventory-manager-a0c6f",
};

let app;
if (!getApps().length) {
  app = initializeApp(firebaseConfig);
} else {
  app = getApp();
}

const db = getFirestore(app);
const auth = getAuth(app);

const searchInput = document.getElementById("conversationSearch");
const listEl = document.getElementById("conversationList");
const chatTitleEl = document.getElementById("chatTitle");
const chatSubtitleEl = document.getElementById("chatSubtitle");
const messageListEl = document.getElementById("messageList");
const chatEmptyEl = document.getElementById("chatEmpty");
const messageForm = document.getElementById("messageForm");
const messageInput = document.getElementById("messageInput");
const sendBtn = document.getElementById("sendBtn");

let currentAgent = null;
let allCustomers = [];
let filteredCustomers = [];
let activeCustomer = null;
let messagesUnsub = null;
let activeConversationId = null;

// Both sides build the same ID from the two UIDs, so agent and customer read one shared thread
function getConversationId(a, c) {
  return a < c ? `${a}_${c}` : `${c}_${a}`;
}

onAuthStateChanged(auth, (user) => {
  if (!user) return;
  currentAgent = user;
  loadCustomers();
});

function loadCustomers() {
  const usersRef = collection(db, "users");
  const q = query(usersRef, where("role", "==", "customer"));
  onSnapshot(q, (snap) => {
    allCustomers = snap.docs.map((d) => ({ id: d.id, ...d.data() }));
    allCustomers.sort((a, b) =>
      (a.name || "").localeCompare(b.name || "")
    );
    filteredCustomers = allCustomers;
    renderList();
  });
}

function renderList() {
  listEl.innerHTML = "";
  if (!filteredCustomers.length) {
    const empty = document.createElement("div");
    empty.className = "conversation-card";
    empty.textContent = "No customers found.";
    listEl.appendChild(empty);
    return;
  }

  filteredCustomers.forEach((cust) => {
    const card = document.createElement("div");
    card.className = "conversation-card";
    if (activeCustomer && activeCustomer.id === cust.id) {
      card.classList.add("active");
    }

    const initials =
      (cust.name || cust.email || "?")
        .split(" ")
        .map((x) => x[0])
        .join("")
        .slice(0, 2)
        .toUpperCase();

    const avatar = document.createElement("div");
    avatar.className = "conversation-avatar";
    avatar.textContent = initials;

    const main = document.createElement("div");
    main.className = "conversation-main";
    const nameEl = document.createElement("div");
    nameEl.className = "conversation-name";
    nameEl.textContent = cust.name || "Customer";
    const metaEl = document.createElement("div");
    metaEl.className = "conversation-meta";
    metaEl.textContent = cust.email || cust.id;
    main.append(nameEl, metaEl);

    card.append(avatar, main);

    card.addEventListener("click", () => selectCustomer(cust));
    listEl.appendChild(card);
  });
}

function selectCustomer(cust) {
  activeCustomer = cust;

  document
    .querySelectorAll(".conversation-card")
    .forEach((el) => el.classList.remove("active"));
  const activeCard = Array.from(
    document.querySelectorAll(".conversation-card")
  ).find((el) => el.textContent.includes(cust.name || cust.email || ""));
  activeCard?.classList.add("active");

  chatTitleEl.textContent = cust.name || "Customer";
  chatSubtitleEl.textContent = cust.email || cust.id;

  messageInput.disabled = false;
  sendBtn.disabled = false;

  openConversation();
}

function openConversation() {
  if (!currentAgent || !activeCustomer) return;

  const convId = getConversationId(currentAgent.uid, activeCustomer.id);
  activeConversationId = convId;

  if (messagesUnsub) messagesUnsub();

  const messagesRef = collection(db, "conversations", convId, "messages");
  const q = query(messagesRef);

  chatEmptyEl.style.display = "none";
  messageListEl.innerHTML = "";

  messagesUnsub = onSnapshot(q, (snap) => {
    messageListEl.innerHTML = "";

    if (snap.empty) {
      chatEmptyEl.style.display = "flex";
      return;
    }

    chatEmptyEl.style.display = "none";

    snap.docs
      .slice()
      .sort((a, b) => {
        const ta = a.data().createdAt?.seconds || 0;
        const tb = b.data().createdAt?.seconds || 0;
        return ta - tb;
      })
      .forEach((d) => {
        const m = d.data();
        const div = document.createElement("div");
        div.className =
          "message " + (m.senderRole === "agent" ? "agent" : "customer");
        // textContent, not innerHTML, so a message can't inject markup or scripts
        const textEl = document.createElement("div");
        textEl.textContent = m.text;
        const metaEl = document.createElement("div");
        metaEl.className = "message-meta";
        metaEl.textContent =
          m.senderRole === "agent" ? "You" : activeCustomer.name || "Customer";
        div.append(textEl, metaEl);
        messageListEl.appendChild(div);
      });

    messageListEl.scrollTop = messageListEl.scrollHeight;
  });
}

messageForm.addEventListener("submit", async (e) => {
  e.preventDefault();
  const text = messageInput.value.trim();
  if (!text || !currentAgent || !activeCustomer) return;

  const convId =
    activeConversationId ||
    getConversationId(currentAgent.uid, activeCustomer.id);

  const messagesRef = collection(db, "conversations", convId, "messages");
  const convRef = doc(db, "conversations", convId);

  await addDoc(messagesRef, {
    senderId: currentAgent.uid,
    senderRole: "agent",
    text,
    createdAt: serverTimestamp(),
  });

  // Conversation summary for the inbox list
  await setDoc(
    convRef,
    {
      agentId: currentAgent.uid,
      agentName:
        currentAgent.displayName || currentAgent.email || "Agent",
      customerId: activeCustomer.id,
      customerName: activeCustomer.name || "",
      lastMessage: text,
      updatedAt: serverTimestamp(),
    },
    { merge: true }
  );

  messageInput.value = "";
});

searchInput.addEventListener("input", () => {
  const term = searchInput.value.toLowerCase();
  filteredCustomers = allCustomers.filter((c) => {
    const name = (c.name || "").toLowerCase();
    const email = (c.email || "").toLowerCase();
    const id = (c.id || "").toLowerCase();
    return (
      name.includes(term) || email.includes(term) || id.includes(term)
    );
  });
  renderList();
});
