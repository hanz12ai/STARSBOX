import { db } from "../firebase-config.js";
import {
  collection,
  getDocs,
  addDoc,
  updateDoc,
  deleteDoc,
  doc,
  query,
  orderBy,
} from "https://www.gstatic.com/firebasejs/10.7.1/firebase-firestore.js";

export async function initCategories(container) {
  const categories = await fetchCategories();
  renderCategories(container, categories);
}

async function fetchCategories() {
  const q = query(collection(db, "categories"), orderBy("name"));
  const snap = await getDocs(q);
  return snap.docs.map((doc) => ({ id: doc.id, ...doc.data() }));
}

function renderCategories(container, categories) {
  container.innerHTML = `
        <div style="display: flex; justify-content: space-between; align-items: center; margin-bottom: 20px;">
            <h1 class="section-title">Categories Management</h1>
            <button id="addCategoryBtn" class="btn-small"><i class="fas fa-plus"></i> Add Category</button>
        </div>
        
        <div class="table-container" style="max-width: 600px;">
            <table>
                <thead>
                    <tr>
                        <th>Name</th>
                        <th>Actions</th>
                    </tr>
                </thead>
                <tbody>
                    ${categories
                      .map(
                        (c) => `
                        <tr>
                            <td>${c.name}</td>
                            <td>
                                <button class="btn-edit-cat btn-small" data-id="${c.id}" data-name="${c.name}" style="width: auto; background: var(--secondary-color); margin-right: 5px;"><i class="fas fa-edit"></i></button>
                                <button class="btn-delete-cat btn-small" data-id="${c.id}" style="width: auto; background: var(--error);"><i class="fas fa-trash"></i></button>
                            </td>
                        </tr>
                    `,
                      )
                      .join("")}
                </tbody>
            </table>
        </div>
    `;

  document
    .getElementById("addCategoryBtn")
    .addEventListener("click", () => showCategoryModal());

  container.querySelectorAll(".btn-edit-cat").forEach((btn) => {
    btn.addEventListener("click", () => {
      showCategoryModal({ id: btn.dataset.id, name: btn.dataset.name });
    });
  });

  container.querySelectorAll(".btn-delete-cat").forEach((btn) => {
    btn.addEventListener("click", async () => {
      if (
        confirm(
          "Are you sure? This won't delete products in this category, but they might not show up correctly in the app.",
        )
      ) {
        await deleteDoc(doc(db, "categories", btn.dataset.id));
        window.showToast("Category deleted", "success");
        initCategories(container);
      }
    });
  });
}

function showCategoryModal(category = null) {
  const isEdit = !!category;
  const modalRoot = document.getElementById("modal-root");

  modalRoot.innerHTML = `
        <div class="modal">
            <div class="modal-content" style="max-width: 400px;">
                <h2>${isEdit ? "Edit Category" : "Add Category"}</h2>
                <form id="categoryForm">
                    <div class="form-group">
                        <label>Category Name</label>
                        <input type="text" id="catName" value="${category?.name || ""}" required placeholder="e.g. Cold Drinks">
                    </div>
                    <div style="display: flex; gap: 10px; margin-top: 20px;">
                        <button type="submit" class="btn-small">${isEdit ? "Update" : "Save"}</button>
                        <button type="button" id="closeCatModal" class="btn-small" style="background: var(--text-muted);">Cancel</button>
                    </div>
                </form>
            </div>
        </div>
    `;

  document
    .getElementById("closeCatModal")
    .addEventListener("click", () => (modalRoot.innerHTML = ""));

  document
    .getElementById("categoryForm")
    .addEventListener("submit", async (e) => {
      e.preventDefault();
      const name = document.getElementById("catName").value;

      try {
        if (isEdit) {
          await updateDoc(doc(db, "categories", category.id), { name });
        } else {
          await addDoc(collection(db, "categories"), { name });
        }
        modalRoot.innerHTML = "";
        initCategories(
          document.querySelector(".main-content > div:last-child")
            .parentElement,
        );
        window.showToast("Category saved!", "success");
      } catch (error) {
        window.showToast("Error saving category", "error");
      }
    });
}
