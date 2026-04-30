import { db } from "../firebase-config.js";
import {
  collection,
  query,
  where,
  getDocs,
  orderBy,
  limit,
} from "https://www.gstatic.com/firebasejs/10.7.1/firebase-firestore.js";

export async function initDashboard(container) {
  // Fetch stats
  const stats = await fetchStats();
  const recentOrders = await fetchRecentOrders();

  container.innerHTML = `
        <h1 class="section-title">Dashboard Overview</h1>
        
        <div class="stats-grid">
            <div class="stat-card">
                <span class="stat-label">Total Users</span>
                <span class="stat-value">${stats.totalUsers}</span>
            </div>
            <div class="stat-card">
                <span class="stat-label">Orders Today</span>
                <span class="stat-value">${stats.ordersToday}</span>
            </div>
            <div class="stat-card">
                <span class="stat-label">Revenue Today</span>
                <span class="stat-value">$${stats.revenueToday.toLocaleString()}</span>
            </div>
            <div class="stat-card">
                <span class="stat-label">Total Products</span>
                <span class="stat-value">${stats.totalProducts}</span>
            </div>
        </div>

        <div class="recent-orders-section" style="margin-top: 40px;">
            <h2 style="margin-bottom: 20px;">Recent Orders</h2>
            <div class="table-container">
                <table>
                    <thead>
                        <tr>
                            <th>Order ID</th>
                            <th>Customer</th>
                            <th>Total</th>
                            <th>Status</th>
                            <th>Date</th>
                        </tr>
                    </thead>
                    <tbody id="recent-orders-list">
                        ${recentOrders
                          .map((order) => {
                              const status = order.status || 'pending';
                              let dateStr = 'Unknown Date';
                              if (order.createdAt) {
                                  if (typeof order.createdAt.toDate === 'function') {
                                      dateStr = order.createdAt.toDate().toLocaleDateString();
                                  } else {
                                      dateStr = new Date(order.createdAt).toLocaleDateString();
                                  }
                              }
                              return `
                                <tr>
                                    <td>#${order.id.substring(0, 8)}</td>
                                    <td>${order.userName || "Guest"}</td>
                                    <td>$${(order.total || 0).toLocaleString()}</td>
                                    <td><span class="status-badge status-${status.replace(/\s+/g, "-")}">${status}</span></td>
                                    <td>${dateStr}</td>
                                </tr>
                              `;
                          })
                          .join("")}
                    </tbody>
                </table>
            </div>
        </div>
    `;
}

async function fetchStats() {
  const today = new Date();
  today.setHours(0, 0, 0, 0);

  // This is simplified. In a real app, you'd use aggregation or maintain counters.
  const usersSnap = await getDocs(collection(db, "users"));
  const productsSnap = await getDocs(collection(db, "products"));

  const ordersQuery = query(
    collection(db, "orders"),
    where("createdAt", ">=", today),
  );
  const ordersSnap = await getDocs(ordersQuery);

  let revenueToday = 0;
  ordersSnap.forEach((doc) => {
    revenueToday += doc.data().total;
  });

  return {
    totalUsers: usersSnap.size,
    totalProducts: productsSnap.size,
    ordersToday: ordersSnap.size,
    revenueToday: revenueToday,
  };
}

async function fetchRecentOrders() {
  const q = query(
    collection(db, "orders"),
    orderBy("createdAt", "desc"),
    limit(5),
  );
  const querySnapshot = await getDocs(q);
  const orders = [];

  for (const doc of querySnapshot.docs) {
    const orderData = doc.data();
    // Fetch user name if not in order doc
    let userName = orderData.userName;
    if (!userName) {
      const userSnap = await getDocs(
        query(collection(db, "users"), where("id", "==", orderData.userId)),
      );
      if (!userSnap.empty) {
        const userData = userSnap.docs[0].data();
        userName = `${userData.firstName} ${userData.lastName}`;
      }
    }
    orders.push({ id: doc.id, ...orderData, userName });
  }

  return orders;
}
