import { db } from "../firebase-config.js";
import {
  collection,
  getDocs,
  addDoc,
  deleteDoc,
  doc,
  query,
  orderBy,
} from "https://www.gstatic.com/firebasejs/10.7.1/firebase-firestore.js";

export async function initVouchers(container) {
  const vouchers = await fetchVouchers();
  renderVouchers(container, vouchers);
}

async function fetchVouchers() {
  const q = query(collection(db, "vouchers"), orderBy("expiryDate", "asc"));
  const snap = await getDocs(q);
  return snap.docs.map((doc) => ({ id: doc.id, ...doc.data() }));
}

function renderVouchers(container, vouchers) {
  const now = new Date();

  container.innerHTML = `
        <div style="display: flex; justify-content: space-between; align-items: center; margin-bottom: 20px;">
            <h1 class="section-title">Vouchers Management</h1>
            <button id="addVoucherBtn" class="btn-small"><i class="fas fa-plus"></i> Create Voucher</button>
        </div>
        
        <div class="table-container">
            <table>
                <thead>
                    <tr>
                        <th>Code</th>
                        <th>Discount (%)</th>
                        <th>Expiry Date</th>
                        <th>Status</th>
                        <th>Actions</th>
                    </tr>
                </thead>
                <tbody>
                    ${vouchers
                      .map((v) => {
                        let expiry = new Date();
                        if (v.expiryDate) {
                            if (typeof v.expiryDate.toDate === 'function') {
                                expiry = v.expiryDate.toDate();
                            } else {
                                expiry = new Date(v.expiryDate);
                            }
                        }
                        const isExpired = expiry < now;
                        return `
                            <tr>
                                <td style="font-family: monospace; font-weight: 700; color: var(--secondary-color);">${v.code}</td>
                                <td>${v.discount}%</td>
                                <td>${expiry.toLocaleDateString()}</td>
                                <td><span class="status-badge" style="background: ${isExpired ? "rgba(239,68,68,0.1)" : "rgba(16,185,129,0.1)"}; color: ${isExpired ? "var(--error)" : "var(--success)"}">${isExpired ? "Expired" : "Active"}</span></td>
                                <td>
                                    <button class="btn-delete-voucher btn-small" data-id="${v.id}" style="width: auto; background: var(--error); border: none;"><i class="fas fa-trash" style="color:white;"></i></button>
                                </td>
                            </tr>
                        `;
                      })
                      .join("")}
                </tbody>
            </table>
        </div>
    `;

  document
    .getElementById("addVoucherBtn")
    .addEventListener("click", () => showVoucherModal());

  container.querySelectorAll(".btn-delete-voucher").forEach((btn) => {
    btn.addEventListener("click", async () => {
      if (confirm("Delete this voucher?")) {
        await deleteDoc(doc(db, "vouchers", btn.dataset.id));
        window.showToast("Voucher deleted", "success");
        initVouchers(container);
      }
    });
  });
}

function showVoucherModal() {
  const modalRoot = document.getElementById("modal-root");

  modalRoot.innerHTML = `
        <div class="modal">
            <div class="modal-content" style="max-width: 400px;">
                <h2>Create New Voucher</h2>
                <form id="voucherForm">
                    <div class="form-group">
                        <label>Voucher Code</label>
                        <input type="text" id="vCode" placeholder="STARSBOX20" required style="text-transform: uppercase;">
                    </div>
                    <div class="form-group">
                        <label>Discount Percentage (%)</label>
                        <input type="number" id="vDiscount" min="1" max="100" required>
                    </div>
                    <div class="form-group">
                        <label>Expiry Date</label>
                        <input type="date" id="vExpiry" required>
                    </div>
                    <div style="display: flex; gap: 10px; margin-top: 20px;">
                        <button type="submit" class="btn-small">Create</button>
                        <button type="button" id="closeVModal" class="btn-small" style="background: var(--text-muted);">Cancel</button>
                    </div>
                </form>
            </div>
        </div>
    `;

  document
    .getElementById("closeVModal")
    .addEventListener("click", () => (modalRoot.innerHTML = ""));

  document
    .getElementById("voucherForm")
    .addEventListener("submit", async (e) => {
      e.preventDefault();
      const code = document.getElementById("vCode").value.toUpperCase();
      const discount = parseInt(document.getElementById("vDiscount").value);
      const expiryDate = new Date(document.getElementById("vExpiry").value);

      try {
        await addDoc(collection(db, "vouchers"), {
          code,
          discount,
          expiryDate,
          createdAt: new Date(),
        });
        modalRoot.innerHTML = "";
        initVouchers(
          document.querySelector(".main-content > div:last-child")
            .parentElement,
        );
        window.showToast("Voucher created!", "success");
      } catch (error) {
        window.showToast("Error creating voucher", "error");
      }
    });
}
