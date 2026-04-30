import { db } from "../firebase-config.js";
import {
  collection,
  getDocs,
  updateDoc,
  doc,
  query,
  orderBy,
} from "https://www.gstatic.com/firebasejs/10.7.1/firebase-firestore.js";

export async function initUsers(container) {
  const users = await fetchUsers();
  renderUsers(container, users);
}

async function fetchUsers() {
  const q = query(collection(db, "users"), orderBy("createdAt", "desc"));
  const snap = await getDocs(q);
  return snap.docs.map((doc) => ({ id: doc.id, ...doc.data() }));
}

function renderUsers(container, users) {
  container.innerHTML = `
        <h1 class="section-title">Users Management</h1>
        
        <div class="table-container">
            <table>
                <thead>
                    <tr>
                        <th>Avatar</th>
                        <th>Name</th>
                        <th>Email</th>
                        <th>Balance</th>
                        <th>Role</th>
                        <th>Joined</th>
                        <th>Actions</th>
                    </tr>
                </thead>
                <tbody>
                    ${users
                      .map(
                        (u) => {
                            let dateStr = "N/A";
                            if (u.createdAt) {
                                if (typeof u.createdAt.toDate === 'function') {
                                    dateStr = u.createdAt.toDate().toLocaleDateString();
                                } else {
                                    dateStr = new Date(u.createdAt).toLocaleDateString();
                                }
                            }
                            return `
                                <tr>
                                    <td><img src="${u.profilePhoto || `https://ui-avatars.com/api/?name=${u.firstName}+${u.lastName}&background=random`}" style="width: 40px; height: 40px; border-radius: 50%;"></td>
                                    <td>${u.firstName} ${u.lastName}</td>
                                    <td>${u.email}</td>
                                    <td>$${u.balance?.toLocaleString() || 0}</td>
                                    <td><span class="status-badge" style="background: ${u.role === "admin" ? "rgba(45, 106, 79, 0.1)" : "rgba(0,0,0,0.05)"}; color: ${u.role === "admin" ? "var(--primary-color)" : "var(--text-muted)"}">${u.role || "user"}</span></td>
                                    <td>${dateStr}</td>
                                    <td>
                                        <button class="btn-toggle-admin btn-small" data-id="${u.id}" data-role="${u.role || "user"}" style="width: auto; background: ${u.role === "admin" ? "var(--error)" : "var(--primary-color)"}; border: none; color: white;">
                                            ${u.role === "admin" ? "Remove Admin" : "Make Admin"}
                                        </button>
                                    </td>
                                </tr>
                            `;
                        }
                      )
                      .join("")}
                </tbody>
            </table>
        </div>
    `;

  container.querySelectorAll(".btn-toggle-admin").forEach((btn) => {
    btn.addEventListener("click", async () => {
      const userId = btn.dataset.id;
      const currentRole = btn.dataset.role;
      const newRole = currentRole === "admin" ? "user" : "admin";

      if (
        confirm(
          `Are you sure you want to change this user's role to ${newRole}?`,
        )
      ) {
        try {
          await updateDoc(doc(db, "users", userId), {
            role: newRole,
            updatedAt: new Date(),
          });
          window.showToast("User role updated successfully", "success");
          initUsers(container); // Refresh
        } catch (error) {
          console.error(error);
          window.showToast("Error updating role", "error");
        }
      }
    });
  });
}
