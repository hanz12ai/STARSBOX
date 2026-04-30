import { db } from "../firebase-config.js";
import {
  collection,
  getDocs,
  addDoc,
  query,
  orderBy,
  where,
  serverTimestamp,
} from "https://www.gstatic.com/firebasejs/10.7.1/firebase-firestore.js";

export async function initMessages(container) {
  const messages = await fetchMessages();
  renderMessages(container, messages);
}

async function fetchMessages() {
  const q = query(collection(db, "messages"), orderBy("createdAt", "desc"));
  const snap = await getDocs(q);
  return snap.docs.map((doc) => ({ id: doc.id, ...doc.data() }));
}

function renderMessages(container, messages) {
  container.innerHTML = `
        <h1 class="section-title">Inbox / Messages</h1>
        
        <div class="messages-container" style="display: grid; grid-template-columns: 350px 1fr; gap: 20px; background: var(--white); border-radius: 15px; height: calc(100vh - 200px); box-shadow: var(--box-shadow); overflow: hidden;">
            <div class="message-list" style="border-right: 1px solid #eee; overflow-y: auto;">
                ${messages.length === 0 ? '<div style="padding: 20px; text-align: center; color: var(--text-muted);">No messages yet</div>' : ""}
                ${messages
                  .map(
                    (m) => `
                    <div class="message-item" data-id="${m.id}" style="padding: 15px; border-bottom: 1px solid #f5f5f5; cursor: pointer; transition: background 0.2s;">
                        <div style="display: flex; justify-content: space-between; align-items: flex-start;">
                            <strong style="font-size: 0.9rem;">${m.userName || "User"}</strong>
                            <small style="color: var(--text-muted); font-size: 0.7rem;">${m.createdAt ? (typeof m.createdAt.toDate === 'function' ? m.createdAt.toDate().toLocaleDateString() : new Date(m.createdAt).toLocaleDateString()) : ""}</small>
                        </div>
                        <p style="font-size: 0.8rem; color: var(--text-muted); white-space: nowrap; overflow: hidden; text-overflow: ellipsis; margin-top: 5px;">${m.lastMessage || "Open to view"}</p>
                    </div>
                `,
                  )
                  .join("")}
            </div>
            
            <div id="message-detail" style="display: flex; flex-direction: column; padding: 20px; text-align: center; justify-content: center; color: var(--text-muted);">
                <i class="fas fa-comments" style="font-size: 3rem; margin-bottom: 20px; opacity: 0.3;"></i>
                <p>Select a conversation to view or reply</p>
            </div>
        </div>
    `;

  container.querySelectorAll(".message-item").forEach((item) => {
    item.addEventListener("click", () => {
      const message = messages.find((m) => m.id === item.dataset.id);
      renderMessageDetail(document.getElementById("message-detail"), message);

      // Highlight selected
      container
        .querySelectorAll(".message-item")
        .forEach((mi) => (mi.style.background = "transparent"));
      item.style.background = "rgba(45, 106, 79, 0.05)";
    });
  });
}

function renderMessageDetail(container, message) {
  container.style.textAlign = "left";
  container.style.justifyContent = "flex-start";
  container.innerHTML = `
        <div style="flex: 1; overflow-y: auto; padding-right: 10px;" id="chat-history">
            <div style="margin-bottom: 20px;">
                <h3 style="color: var(--primary-color);">${message.userName}</h3>
                <p style="font-size: 0.8rem; color: var(--text-muted);">User ID: ${message.userId}</p>
            </div>
            <hr style="border: 0; border-top: 1px solid #eee; margin-bottom: 20px;">
            
            <div class="chat-bubbles">
                <!-- If the schema includes a 'messages' array within the doc -->
                ${(message.conversation || [])
                  .map(
                    (c) => `
                    <div style="margin-bottom: 15px; display: flex; flex-direction: column; align-items: ${c.sender === "admin" ? "flex-end" : "flex-start"};">
                        <div style="background: ${c.sender === "admin" ? "var(--primary-color)" : "#f0f0f0"}; color: ${c.sender === "admin" ? "white" : "black"}; padding: 10px 15px; border-radius: 18px; max-width: 80%; font-size: 0.9rem;">
                            ${c.text}
                        </div>
                        <small style="font-size: 0.65rem; color: var(--text-muted); margin-top: 3px;">${c.timestamp ? (typeof c.timestamp.toDate === 'function' ? c.timestamp.toDate().toLocaleTimeString() : new Date(c.timestamp).toLocaleTimeString()) : ""}</small>
                    </div>
                `,
                  )
                  .join("")}
            </div>
        </div>
        
        <div style="margin-top: 20px; border-top: 1px solid #eee; padding-top: 20px;">
            <form id="replyForm" style="display: flex; gap: 10px;">
                <input type="text" id="replyText" placeholder="Type your reply..." style="flex: 1; padding: 12px; border: 1px solid #ddd; border-radius: 25px;" required>
                <button type="submit" style="width: auto; border-radius: 50%; width: 45px; height: 45px; padding: 0;"><i class="fas fa-paper-plane"></i></button>
            </form>
        </div>
    `;

  document.getElementById("replyForm").addEventListener("submit", async (e) => {
    e.preventDefault();
    const replyText = document.getElementById("replyText").value;
    const replyBtn = e.target.querySelector("button");

    replyBtn.disabled = true;

    try {
      // This assumes a specific structure for messages: e.g., updating a 'conversation' array
      // or adding a new doc to a subcollection. I'll stick to a common pattern.
      const { doc, updateDoc, arrayUnion } =
        await import("https://www.gstatic.com/firebasejs/10.7.1/firebase-firestore.js");

      await updateDoc(doc(db, "messages", message.id), {
        conversation: arrayUnion({
          sender: "admin",
          text: replyText,
          timestamp: new Date(),
        }),
        lastMessage: replyText,
        updatedAt: new Date(),
      });

      document.getElementById("replyText").value = "";
      window.showToast("Reply sent!", "success");
      // Re-render locally for speed
      const chatHistory = document
        .getElementById("chat-history")
        .querySelector(".chat-bubbles");
      const bubble = document.createElement("div");
      bubble.style =
        "margin-bottom: 15px; display: flex; flex-direction: column; align-items: flex-end;";
      bubble.innerHTML = `
                <div style="background: var(--primary-color); color: white; padding: 10px 15px; border-radius: 18px; max-width: 80%; font-size: 0.9rem;">
                    ${replyText}
                </div>
                <small style="font-size: 0.65rem; color: var(--text-muted); margin-top: 3px;">Just now</small>
            `;
      chatHistory.appendChild(bubble);
      chatHistory.parentElement.scrollTop =
        chatHistory.parentElement.scrollHeight;
    } catch (error) {
      console.error(error);
      window.showToast("Error sending reply", "error");
    } finally {
      replyBtn.disabled = false;
    }
  });

  // Scroll to bottom
  const history = document.getElementById("chat-history");
  history.scrollTop = history.scrollHeight;
}
