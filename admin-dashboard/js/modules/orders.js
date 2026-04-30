import { db } from "../firebase-config.js";
import {
  collection,
  getDocs,
  updateDoc,
  doc,
  query,
  orderBy,
  where,
} from "https://www.gstatic.com/firebasejs/10.7.1/firebase-firestore.js";

export async function initOrders(container) {
  const orders = await fetchOrders();
  renderOrders(container, orders);
}

async function fetchOrders(status = "all") {
  let q;
  if (status === "all") {
    q = query(collection(db, "orders"), orderBy("createdAt", "desc"));
  } else {
    q = query(
      collection(db, "orders"),
      where("status", "==", status),
      orderBy("createdAt", "desc"),
    );
  }
  const snap = await getDocs(q);
  return snap.docs.map((doc) => ({ id: doc.id, ...doc.data() }));
}

function renderOrders(container, orders) {
  container.innerHTML = `
        <div style="display: flex; justify-content: space-between; align-items: center; margin-bottom: 20px;">
            <h1 class="section-title">Orders Management</h1>
            <div class="filters">
                <select id="statusFilter" style="padding: 8px; border-radius: 8px;">
                    <option value="all">All Status</option>
                    <option value="preparing">Preparing</option>
                    <option value="out for delivery">Out for Delivery</option>
                    <option value="delivered">Delivered</option>
                </select>
            </div>
        </div>
        
        <div class="table-container">
            <table>
                <thead>
                    <tr>
                        <th>Order ID</th>
                        <th>Items</th>
                        <th>Total</th>
                        <th>Status</th>
                        <th>Date</th>
                        <th>Actions</th>
                    </tr>
                </thead>
                <tbody id="orders-list">
                    ${renderOrderRows(orders)}
                </tbody>
            </table>
        </div>
    `;

  document
    .getElementById("statusFilter")
    .addEventListener("change", async (e) => {
      const filteredOrders = await fetchOrders(e.target.value);
      document.getElementById("orders-list").innerHTML =
        renderOrderRows(filteredOrders);
      attachOrderListeners(container);
    });

  attachOrderListeners(container);
}

function renderOrderRows(orders) {
  return orders
    .map((o) => {
      const status = o.status || 'pending';
      let dateStr = 'Unknown Date';
      if (o.createdAt) {
          if (typeof o.createdAt.toDate === 'function') {
              dateStr = o.createdAt.toDate().toLocaleString();
          } else {
              dateStr = new Date(o.createdAt).toLocaleString();
          }
      }
      const itemsList = o.items ? o.items.map((i) => `${i.quantity}x ${i.name}`).join("<br>") : 'No items';
      const totalStr = (o.total || 0).toLocaleString();
      return `
        <tr>
            <td title="${o.id}">#${o.id.substring(0, 8)}</td>
            <td>${itemsList}</td>
            <td>$${totalStr}</td>
            <td><span class="status-badge status-${status.replace(/\s+/g, "-")}">${status}</span></td>
            <td>${dateStr}</td>
            <td>
                <select class="change-status" data-id="${o.id}" style="padding: 5px; border-radius: 5px; font-size: 0.8rem;">
                    <option value="pending" ${status === "pending" ? "selected" : ""}>Pending</option>
                    <option value="preparing" ${status === "preparing" ? "selected" : ""}>Preparing</option>
                    <option value="out for delivery" ${status === "out for delivery" ? "selected" : ""}>Out for Delivery</option>
                    <option value="delivered" ${status === "delivered" ? "selected" : ""}>Delivered</option>
                </select>
                <button class="btn-view-details btn-small" data-id='${JSON.stringify(o.id)}' style="width: auto; background: var(--primary-light); margin-left: 5px;"><i class="fas fa-eye"></i></button>
            </td>
        </tr>
      `;
    })
    .join("");
}

function attachOrderListeners(container) {
  container.querySelectorAll(".change-status").forEach((select) => {
    select.addEventListener("change", async (e) => {
      const orderId = e.target.dataset.id;
      const newStatus = e.target.value;

      try {
        await updateDoc(doc(db, "orders", orderId), {
          status: newStatus,
          updatedAt: new Date(),
        });
        window.showToast(`Order status updated to ${newStatus}`, "success");
        // Could refresh here, but updating the UI badge is smoother
        const badge = e.target.closest("tr").querySelector(".status-badge");
        badge.className = `status-badge status-${newStatus.replace(/\s+/g, "-")}`;
        badge.textContent = newStatus;
      } catch (error) {
        console.error(error);
        window.showToast("Error updating status", "error");
      }
    });
  });

  container.querySelectorAll(".btn-view-details").forEach((btn) => {
    btn.addEventListener("click", () => {
      const orderId = JSON.parse(btn.dataset.id);
      showOrderDetails(orderId);
    });
  });
}

async function showOrderDetails(orderId) {
  // Implement modal for full order details
  window.showToast(`Viewing details for ${orderId}`, "info");
  // For brevity, skipping the full detail modal in this iteration unless requested
}
