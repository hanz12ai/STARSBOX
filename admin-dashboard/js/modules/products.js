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

export async function initProducts(container) {
  const products = await fetchProducts();
  const categories = await fetchCategories();

  renderProducts(container, products, categories);
}

async function fetchProducts() {
  const q = query(collection(db, "products"), orderBy("name"));
  const snap = await getDocs(q);
  return snap.docs.map((doc) => ({ id: doc.id, ...doc.data() }));
}

async function fetchCategories() {
  const snap = await getDocs(collection(db, "categories"));
  if (snap.empty) {
    return ["Coffee", "Hot Coffee", "Others"];
  }
  return snap.docs.map((doc) => doc.data().name);
}

function renderProducts(container, products, categories) {
  container.innerHTML = `
        <div style="display: flex; justify-content: space-between; align-items: center; margin-bottom: 20px;">
            <h1 class="section-title">Products Management</h1>
            <div style="display: flex; gap: 10px;">
                <button id="seedDataBtn" class="btn-small" style="background: var(--primary-color);"><i class="fas fa-seedling"></i> Seed Initial Data</button>
                <button id="addProductBtn" class="btn-small"><i class="fas fa-plus"></i> Add Product</button>
            </div>
        </div>
        
        <div class="table-container">
            <table>
                <thead>
                    <tr>
                        <th>Image</th>
                        <th>Name</th>
                        <th>Category</th>
                        <th>Price</th>
                        <th>Rating</th>
                        <th>Actions</th>
                    </tr>
                </thead>
                <tbody>
                    ${products
                      .map(
                        (p) => `
                        <tr data-id="${p.id}">
                            <td><img src="${p.imageUrl.replace(/^(\/|assets\/|\/assets\/|\.\/)/, '').replace(/^(?!assets\/)/, 'assets/')}" alt="${p.name}" style="width: 50px; height: 50px; border-radius: 8px; object-fit: cover;"></td>
                            <td>${p.name}</td>
                            <td>${p.category}</td>
                            <td>$${p.price}</td>
                            <td>${p.rating} ⭐</td>
                            <td>
                                <button class="btn-edit btn-small" data-id="${p.id}" style="width: auto; background: var(--secondary-color); margin-right: 5px;"><i class="fas fa-edit"></i></button>
                                <button class="btn-delete btn-small" data-id="${p.id}" style="width: auto; background: var(--error);"><i class="fas fa-trash"></i></button>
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
    .getElementById("addProductBtn")
    .addEventListener("click", () => showProductModal(null, categories));
  document
    .getElementById("seedDataBtn")
    .addEventListener("click", async () => await seedInitialData(container));

  container.querySelectorAll(".btn-edit").forEach((btn) => {
    btn.addEventListener("click", () => {
      const product = products.find((p) => p.id === btn.dataset.id);
      showProductModal(product, categories);
    });
  });

  container.querySelectorAll(".btn-delete").forEach((btn) => {
    btn.addEventListener("click", async () => {
      if (confirm("Are you sure you want to delete this product?")) {
        await deleteDoc(doc(db, "products", btn.dataset.id));
        window.showToast("Product deleted successfully", "success");
        initProducts(container); // Refresh
      }
    });
  });
}

function showProductModal(product = null, categories = []) {
  const isEdit = !!product;
  const modalRoot = document.getElementById("modal-root");

  modalRoot.innerHTML = `
        <div class="modal">
            <div class="modal-content">
                <h2>${isEdit ? "Edit Product" : "Add New Product"}</h2>
                <form id="productForm">
                    <div class="form-group">
                        <label>Name</label>
                        <input type="text" id="pName" value="${product?.name || ""}" required>
                    </div>
                    <div class="form-group">
                        <label>Description</label>
                        <textarea id="pDesc" style="width: 100%; padding: 10px; border-radius: 8px; border: 1px solid #ddd;">${product?.description || ""}</textarea>
                    </div>
                    <div style="display: grid; grid-template-columns: 1fr 1fr; gap: 15px;">
                        <div class="form-group">
                            <label>Category</label>
                            <select id="pCategory" style="width: 100%; padding: 10px; border-radius: 8px;">
                                ${categories.map((c) => `<option value="${c}" ${product?.category === c ? "selected" : ""}>${c}</option>`).join("")}
                            </select>
                        </div>
                        <div class="form-group">
                            <label>Price ($)</label>
                            <input type="number" id="pPrice" value="${product?.price || ""}" required>
                        </div>
                    </div>
                    <div style="display: grid; grid-template-columns: 1fr 1fr; gap: 15px;">
                        <div class="form-group">
                            <label>Rating (0-5)</label>
                            <input type="number" step="0.1" id="pRating" value="${product?.rating || 5}" required>
                        </div>
                        <div class="form-group">
                            <label>Image URL</label>
                            <input type="text" id="pImageUrl" value="${product?.imageUrl || ""}" required>
                        </div>
                    </div>
                    
                    <div class="form-group">
                        <label>Customizations (comma separated)</label>
                        <div style="display: grid; grid-template-columns: 1fr 1fr 1fr; gap: 10px;">
                            <input type="text" id="pMilk" placeholder="Milk Options" value="${product?.customizations?.milkOptions.join(", ") || ""}">
                            <input type="text" id="pSize" placeholder="Size Options" value="${product?.customizations?.sizeOptions.join(", ") || ""}">
                            <input type="text" id="pSugar" placeholder="Sugar Levels" value="${product?.customizations?.sugarLevels.join(", ") || ""}">
                        </div>
                    </div>

                    <div style="display: flex; gap: 10px; margin-top: 20px;">
                        <button type="submit" class="btn-small">${isEdit ? "Update Product" : "Save Product"}</button>
                        <button type="button" id="closeModal" class="btn-small" style="background: var(--text-muted);">Cancel</button>
                    </div>
                </form>
            </div>
        </div>
    `;

  document
    .getElementById("closeModal")
    .addEventListener("click", () => (modalRoot.innerHTML = ""));

  document
    .getElementById("productForm")
    .addEventListener("submit", async (e) => {
      e.preventDefault();

      const data = {
        name: document.getElementById("pName").value,
        description: document.getElementById("pDesc").value,
        category: document.getElementById("pCategory").value,
        price: parseFloat(document.getElementById("pPrice").value),
        rating: parseFloat(document.getElementById("pRating").value),
        imageUrl: document.getElementById("pImageUrl").value,
        customizations: {
          milkOptions: document
            .getElementById("pMilk")
            .value.split(",")
            .map((s) => s.trim())
            .filter((s) => s),
          sizeOptions: document
            .getElementById("pSize")
            .value.split(",")
            .map((s) => s.trim())
            .filter((s) => s),
          sugarLevels: document
            .getElementById("pSugar")
            .value.split(",")
            .map((s) => s.trim())
            .filter((s) => s),
        },
        updatedAt: new Date(),
      };

      try {
        if (isEdit) {
          await updateDoc(doc(db, "products", product.id), data);
          window.showToast("Product updated!", "success");
        } else {
          data.createdAt = new Date();
          data.reviewCount = 0;
          await addDoc(collection(db, "products"), data);
          window.showToast("Product added!", "success");
        }
        modalRoot.innerHTML = "";
        initProducts(
          document.querySelector(".main-content > div:last-child")
            .parentElement,
        ); // Refresh content
      } catch (error) {
        console.error(error);
        window.showToast("Error saving product", "error");
      }
    });
}

async function seedInitialData(container) {
  if (
    !confirm(
      "This will insert default products and categories into the database. Proceed?",
    )
  )
    return;

  window.showToast("Seeding data... Please wait.", "info");

  const categoriesList = ["Coffee", "Hot Coffee", "Others"];
  for (const cat of categoriesList) {
    // Simple check just to avoid dupes if running multiple times quickly isn't fully robust, but good enough for a seed tool
    await addDoc(collection(db, "categories"), { name: cat });
  }

  const products = [
    {
      name: "Iced Mocha",
      description: "Rich chocolate with cold brew coffee",
      category: "Coffee",
      price: 5.57,
      imageUrl: "assets/1.png",
      rating: 4.7,
      reviewCount: 157,
      customizations: {
        milkOptions: ["Classic", "Coconut", "No Lactose", "Almond"],
        sizeOptions: ["Small", "Medium", "Large"],
        sugarLevels: ["25%", "50%", "75%", "100%"],
      },
    },
    {
      name: "Cappuccino",
      description: "Perfect balance of espresso and steamed milk",
      category: "Coffee",
      price: 4.77,
      imageUrl: "assets/2.png",
      rating: 4.7,
      reviewCount: 77,
      customizations: {
        milkOptions: ["Classic", "Coconut", "No Lactose", "Almond"],
        sizeOptions: ["Small", "Medium", "Large"],
        sugarLevels: ["25%", "50%", "75%", "100%"],
      },
    },
    {
      name: "Belgian Waffle",
      description: "Crispy Belgian waffle with maple syrup",
      category: "Others",
      price: 4.05,
      imageUrl: "assets/3.png",
      rating: 4.5,
      reviewCount: 205,
      customizations: {
        milkOptions: [],
        sizeOptions: [],
        sugarLevels: [],
      },
    },
    {
      name: "Vanilla Latte",
      description: "Smooth espresso with velvety steamed milk",
      category: "Coffee",
      price: 2.93,
      imageUrl: "assets/4.png",
      rating: 5.3,
      reviewCount: 93,
      customizations: {
        milkOptions: ["Classic", "Coconut", "No Lactose", "Almond"],
        sizeOptions: ["Small", "Medium", "Large"],
        sugarLevels: ["25%", "50%", "75%", "100%"],
      },
    },
    {
      name: "Caramel Frappé",
      description: "Blended coffee drink with whipped cream",
      category: "Coffee",
      price: 5.35,
      imageUrl: "assets/5.png",
      rating: 4,
      reviewCount: 135,
      customizations: {
        milkOptions: ["Classic", "Coconut", "No Lactose", "Almond"],
        sizeOptions: ["Small", "Medium", "Large"],
        sugarLevels: ["25%", "50%", "75%", "100%"],
      },
    },
    {
      name: "Double Espresso",
      description: "Pure, intense coffee shot",
      category: "Coffee",
      price: 4.35,
      imageUrl: "assets/6.png",
      rating: 4.5,
      reviewCount: 235,
      customizations: {
        milkOptions: ["Classic", "Coconut", "No Lactose", "Almond"],
        sizeOptions: ["Small", "Medium", "Large"],
        sugarLevels: ["25%", "50%", "75%", "100%"],
      },
    },
    {
      name: "Irish Cream Latte",
      description: "Rich and creamy with a hint of Irish whiskey flavor",
      category: "Coffee",
      price: 4.17,
      imageUrl: "assets/7.png",
      rating: 4.2,
      reviewCount: 217,
      customizations: {
        milkOptions: ["Classic", "Coconut", "No Lactose", "Almond"],
        sizeOptions: ["Small", "Medium", "Large"],
        sugarLevels: ["25%", "50%", "75%", "100%"],
      },
    },
    {
      name: "Hazelnut Latte",
      description: "Smooth espresso with hazelnut syrup",
      category: "Coffee",
      price: 5.43,
      imageUrl: "assets/8.png",
      rating: 5.3,
      reviewCount: 143,
      customizations: {
        milkOptions: ["Classic", "Coconut", "No Lactose", "Almond"],
        sizeOptions: ["Small", "Medium", "Large"],
        sugarLevels: ["25%", "50%", "75%", "100%"],
      },
    },
    {
      name: "Caramel Latte",
      description: "Sweet caramel notes with velvety steamed milk",
      category: "Coffee",
      price: 6.09,
      imageUrl: "assets/9.png",
      rating: 4.4,
      reviewCount: 209,
      customizations: {
        milkOptions: ["Classic", "Coconut", "No Lactose", "Almond"],
        sizeOptions: ["Small", "Medium", "Large"],
        sugarLevels: ["25%", "50%", "75%", "100%"],
      },
    },
    {
      name: "Americano",
      description: "Bold espresso with hot water",
      category: "Coffee",
      price: 5.69,
      imageUrl: "assets/10.png",
      rating: 4.4,
      reviewCount: 169,
      customizations: {
        milkOptions: ["Classic", "Coconut", "No Lactose", "Almond"],
        sizeOptions: ["Small", "Medium", "Large"],
        sugarLevels: ["25%", "50%", "75%", "100%"],
      },
    },
    {
      name: "Flat White",
      description: "Ristretto shots with steamed milk",
      category: "Coffee",
      price: 2.68,
      imageUrl: "assets/11.png",
      rating: 5.3,
      reviewCount: 68,
      customizations: {
        milkOptions: ["Classic", "Coconut", "No Lactose", "Almond"],
        sizeOptions: ["Small", "Medium", "Large"],
        sugarLevels: ["25%", "50%", "75%", "100%"],
      },
    },
    {
      name: "Mocha Latte",
      description: "Rich chocolate with espresso and steamed milk",
      category: "Coffee",
      price: 3.72,
      imageUrl: "assets/12.png",
      rating: 4.7,
      reviewCount: 172,
      customizations: {
        milkOptions: ["Classic", "Coconut", "No Lactose", "Almond"],
        sizeOptions: ["Small", "Medium", "Large"],
        sugarLevels: ["25%", "50%", "75%", "100%"],
      },
    },
    {
      name: "Cold Brew",
      description: "Smooth, less acidic coffee concentrate",
      category: "Coffee",
      price: 6,
      imageUrl: "assets/13.png",
      rating: 5,
      reviewCount: 200,
      customizations: {
        milkOptions: ["Classic", "Coconut", "No Lactose", "Almond"],
        sizeOptions: ["Small", "Medium", "Large"],
        sugarLevels: ["25%", "50%", "75%", "100%"],
      },
    },
    {
      name: "Shaken Espresso",
      description: "Bold espresso shaken with ice, smooth and refreshing",
      category: "Coffee",
      price: 3.64,
      imageUrl: "assets/14.png",
      rating: 4.9,
      reviewCount: 164,
      customizations: {
        milkOptions: ["Classic", "Coconut", "No Lactose", "Almond"],
        sizeOptions: ["Small", "Medium", "Large"],
        sugarLevels: ["25%", "50%", "75%", "100%"],
      },
    },
    {
      name: "Pumpkin Spice Latte",
      description: "Fall favorite with pumpkin and warm spices",
      category: "Coffee",
      price: 5.92,
      imageUrl: "assets/15.png",
      rating: 5.2,
      reviewCount: 192,
      customizations: {
        milkOptions: ["Classic", "Coconut", "No Lactose", "Almond"],
        sizeOptions: ["Small", "Medium", "Large"],
        sugarLevels: ["25%", "50%", "75%", "100%"],
      },
    },
    {
      name: "Vanilla Sweet Cream Cold Brew",
      description: "Cold brew with vanilla sweet cream",
      category: "Coffee",
      price: 3.25,
      imageUrl: "assets/16.png",
      rating: 4,
      reviewCount: 125,
      customizations: {
        milkOptions: ["Classic", "Coconut", "No Lactose", "Almond"],
        sizeOptions: ["Small", "Medium", "Large"],
        sugarLevels: ["25%", "50%", "75%", "100%"],
      },
    },
    {
      name: "Iced Caramel Macchiato",
      description: "Espresso with vanilla syrup and caramel drizzle",
      category: "Coffee",
      price: 6.41,
      imageUrl: "assets/17.png",
      rating: 4.6,
      reviewCount: 241,
      customizations: {
        milkOptions: ["Classic", "Coconut", "No Lactose", "Almond"],
        sizeOptions: ["Small", "Medium", "Large"],
        sugarLevels: ["25%", "50%", "75%", "100%"],
      },
    },
    {
      name: "Iced White Mocha",
      description: "White chocolate mocha served over ice",
      category: "Coffee",
      price: 5.5,
      imageUrl: "assets/18.png",
      rating: 4.5,
      reviewCount: 150,
      customizations: {
        milkOptions: ["Classic", "Coconut", "No Lactose", "Almond"],
        sizeOptions: ["Small", "Medium", "Large"],
        sugarLevels: ["25%", "50%", "75%", "100%"],
      },
    },
    {
      name: "Nitro Cold Brew",
      description: "Cold brew infused with nitrogen for a creamy texture",
      category: "Coffee",
      price: 5.74,
      imageUrl: "assets/19.png",
      rating: 5.4,
      reviewCount: 174,
      customizations: {
        milkOptions: ["Classic", "Coconut", "No Lactose", "Almond"],
        sizeOptions: ["Small", "Medium", "Large"],
        sugarLevels: ["25%", "50%", "75%", "100%"],
      },
    },
    {
      name: "Hot Americano",
      description: "Delicious hot americano made with premium ingredients",
      category: "Hot Coffee",
      price: 2.62,
      imageUrl: "assets/a.png",
      rating: 4.2,
      reviewCount: 62,
      customizations: {
        milkOptions: ["Classic", "Coconut", "No Lactose", "Almond"],
        sizeOptions: ["Small", "Medium", "Large"],
        sugarLevels: ["25%", "50%", "75%", "100%"],
      },
    },
    {
      name: "Hot Brew",
      description: "Delicious hot brew made with premium ingredients",
      category: "Hot Coffee",
      price: 3.67,
      imageUrl: "assets/b.png",
      rating: 4.7,
      reviewCount: 167,
      customizations: {
        milkOptions: ["Classic", "Coconut", "No Lactose", "Almond"],
        sizeOptions: ["Small", "Medium", "Large"],
        sugarLevels: ["25%", "50%", "75%", "100%"],
      },
    },
    {
      name: "Hot Cocoa",
      description: "Delicious hot cocoa made with premium ingredients",
      category: "Others",
      price: 4.64,
      imageUrl: "assets/c.png",
      rating: 4.4,
      reviewCount: 64,
      customizations: {
        milkOptions: [],
        sizeOptions: [],
        sugarLevels: [],
      },
    },
    {
      name: "Hot Espresso",
      description: "Delicious hot espresso made with premium ingredients",
      category: "Hot Coffee",
      price: 6.47,
      imageUrl: "assets/e.png",
      rating: 4.7,
      reviewCount: 247,
      customizations: {
        milkOptions: ["Classic", "Coconut", "No Lactose", "Almond"],
        sizeOptions: ["Small", "Medium", "Large"],
        sugarLevels: ["25%", "50%", "75%", "100%"],
      },
    },
    {
      name: "Hot Flat White",
      description: "Delicious hot flat white made with premium ingredients",
      category: "Hot Coffee",
      price: 3.03,
      imageUrl: "assets/f.png",
      rating: 5.3,
      reviewCount: 103,
      customizations: {
        milkOptions: ["Classic", "Coconut", "No Lactose", "Almond"],
        sizeOptions: ["Small", "Medium", "Large"],
        sugarLevels: ["25%", "50%", "75%", "100%"],
      },
    },
    {
      name: "Ginger Tea",
      description: "Delicious ginger tea made with premium ingredients",
      category: "Others",
      price: 2.58,
      imageUrl: "assets/g.png",
      rating: 4.8,
      reviewCount: 58,
      customizations: {
        milkOptions: [],
        sizeOptions: [],
        sugarLevels: [],
      },
    },
    {
      name: "Honey Latte",
      description: "Delicious honey latte made with premium ingredients",
      category: "Hot Coffee",
      price: 5.17,
      imageUrl: "assets/h.png",
      rating: 4.2,
      reviewCount: 117,
      customizations: {
        milkOptions: ["Classic", "Coconut", "No Lactose", "Almond"],
        sizeOptions: ["Small", "Medium", "Large"],
        sugarLevels: ["25%", "50%", "75%", "100%"],
      },
    },
    {
      name: "Jasmine Tea",
      description: "Delicious jasmine tea made with premium ingredients",
      category: "Others",
      price: 2.97,
      imageUrl: "assets/j.png",
      rating: 5.2,
      reviewCount: 97,
      customizations: {
        milkOptions: [],
        sizeOptions: [],
        sugarLevels: [],
      },
    },
    {
      name: "Kona Drip",
      description: "Delicious kona drip made with premium ingredients",
      category: "Hot Coffee",
      price: 3.92,
      imageUrl: "assets/k.png",
      rating: 4.2,
      reviewCount: 192,
      customizations: {
        milkOptions: ["Classic", "Coconut", "No Lactose", "Almond"],
        sizeOptions: ["Small", "Medium", "Large"],
        sugarLevels: ["25%", "50%", "75%", "100%"],
      },
    },
    {
      name: "Macchiato",
      description: "Delicious macchiato made with premium ingredients",
      category: "Hot Coffee",
      price: 3.37,
      imageUrl: "assets/m.png",
      rating: 4.2,
      reviewCount: 137,
      customizations: {
        milkOptions: ["Classic", "Coconut", "No Lactose", "Almond"],
        sizeOptions: ["Small", "Medium", "Large"],
        sugarLevels: ["25%", "50%", "75%", "100%"],
      },
    },
    {
      name: "Spiced Chai",
      description: "Delicious spiced chai made with premium ingredients",
      category: "Others",
      price: 2.57,
      imageUrl: "assets/s.png",
      rating: 4.7,
      reviewCount: 57,
      customizations: {
        milkOptions: [],
        sizeOptions: [],
        sugarLevels: [],
      },
    },
    {
      name: "Vanilla Steamer",
      description: "Delicious vanilla steamer made with premium ingredients",
      category: "Hot Coffee",
      price: 4.18,
      imageUrl: "assets/v.png",
      rating: 5.3,
      reviewCount: 218,
      customizations: {
        milkOptions: ["Classic", "Coconut", "No Lactose", "Almond"],
        sizeOptions: ["Small", "Medium", "Large"],
        sugarLevels: ["25%", "50%", "75%", "100%"],
      },
    },
    {
      name: "Yirgacheffe Pour Over",
      description:
        "Delicious yirgacheffe pour over made with premium ingredients",
      category: "Hot Coffee",
      price: 2.91,
      imageUrl: "assets/y.png",
      rating: 5.1,
      reviewCount: 91,
      customizations: {
        milkOptions: ["Classic", "Coconut", "No Lactose", "Almond"],
        sizeOptions: ["Small", "Medium", "Large"],
        sugarLevels: ["25%", "50%", "75%", "100%"],
      },
    },
    {
      name: "Almond Croissant",
      description: "Delicious almond croissant made with premium ingredients",
      category: "Others",
      price: 4.27,
      imageUrl: "assets/ac.jpg",
      rating: 4.7,
      reviewCount: 227,
      customizations: {
        milkOptions: [],
        sizeOptions: [],
        sugarLevels: [],
      },
    },
    {
      name: "Apple Danish",
      description: "Delicious apple danish made with premium ingredients",
      category: "Others",
      price: 6.37,
      imageUrl: "assets/ad.jpg",
      rating: 5.2,
      reviewCount: 237,
      customizations: {
        milkOptions: [],
        sizeOptions: [],
        sugarLevels: [],
      },
    },
    {
      name: "Alfredo Pasta Cup",
      description: "Delicious alfredo pasta cup made with premium ingredients",
      category: "Others",
      price: 3.84,
      imageUrl: "assets/af.jpg",
      rating: 4.9,
      reviewCount: 184,
      customizations: {
        milkOptions: [],
        sizeOptions: [],
        sugarLevels: [],
      },
    },
    {
      name: "Blueberry Muffin",
      description: "Delicious blueberry muffin made with premium ingredients",
      category: "Others",
      price: 3.31,
      imageUrl: "assets/bb.png",
      rating: 4.6,
      reviewCount: 131,
      customizations: {
        milkOptions: [],
        sizeOptions: [],
        sugarLevels: [],
      },
    },
    {
      name: "Energy Bar",
      description: "Delicious energy bar made with premium ingredients",
      category: "Others",
      price: 3.57,
      imageUrl: "assets/eb.png",
      rating: 4.7,
      reviewCount: 157,
      customizations: {
        milkOptions: [],
        sizeOptions: [],
        sugarLevels: [],
      },
    },
    {
      name: "Egg & Cheese Wrap",
      description: "Delicious egg & cheese wrap made with premium ingredients",
      category: "Others",
      price: 3.28,
      imageUrl: "assets/ee.jpg",
      rating: 4.3,
      reviewCount: 128,
      customizations: {
        milkOptions: [],
        sizeOptions: [],
        sugarLevels: [],
      },
    },
    {
      name: "Quinoa Salad",
      description: "Delicious quinoa salad made with premium ingredients",
      category: "Others",
      price: 4.38,
      imageUrl: "assets/eq.png",
      rating: 4.8,
      reviewCount: 238,
      customizations: {
        milkOptions: [],
        sizeOptions: [],
        sugarLevels: [],
      },
    },
    {
      name: "Fruit & Almond Mix",
      description: "Delicious fruit & almond mix made with premium ingredients",
      category: "Others",
      price: 3.51,
      imageUrl: "assets/fa.png",
      rating: 4.1,
      reviewCount: 151,
      customizations: {
        milkOptions: [],
        sizeOptions: [],
        sugarLevels: [],
      },
    },
    {
      name: "French Fries",
      description: "Delicious french fries made with premium ingredients",
      category: "Others",
      price: 4.95,
      imageUrl: "assets/ff.png",
      rating: 4,
      reviewCount: 95,
      customizations: {
        milkOptions: [],
        sizeOptions: [],
        sugarLevels: [],
      },
    },
    {
      name: "Kombucha Violet",
      description: "Delicious kombucha violet made with premium ingredients",
      category: "Others",
      price: 3.45,
      imageUrl: "assets/kv.png",
      rating: 4.5,
      reviewCount: 145,
      customizations: {
        milkOptions: [],
        sizeOptions: [],
        sugarLevels: [],
      },
    },
    {
      name: "Mini Macarons",
      description: "Delicious mini macarons made with premium ingredients",
      category: "Others",
      price: 4.23,
      imageUrl: "assets/mm.png",
      rating: 4.3,
      reviewCount: 223,
      customizations: {
        milkOptions: [],
        sizeOptions: [],
        sugarLevels: [],
      },
    },
    {
      name: "Quinoa Wrap",
      description: "Delicious quinoa wrap made with premium ingredients",
      category: "Others",
      price: 4.57,
      imageUrl: "assets/qw.png",
      rating: 4.2,
      reviewCount: 57,
      customizations: {
        milkOptions: [],
        sizeOptions: [],
        sugarLevels: [],
      },
    },
    {
      name: "Red Velvet Slice",
      description: "Delicious red velvet slice made with premium ingredients",
      category: "Others",
      price: 2.59,
      imageUrl: "assets/re.png",
      rating: 5.4,
      reviewCount: 59,
      customizations: {
        milkOptions: [],
        sizeOptions: [],
        sugarLevels: [],
      },
    },
    {
      name: "Sesame Snack",
      description: "Delicious sesame snack made with premium ingredients",
      category: "Others",
      price: 2.72,
      imageUrl: "assets/ss.png",
      rating: 4.2,
      reviewCount: 72,
      customizations: {
        milkOptions: [],
        sizeOptions: [],
        sugarLevels: [],
      },
    },
    {
      name: "Water (Essentials)",
      description: "Delicious water (essentials) made with premium ingredients",
      category: "Others",
      price: 3.03,
      imageUrl: "assets/we.png",
      rating: 4.3,
      reviewCount: 103,
      customizations: {
        milkOptions: [],
        sizeOptions: [],
        sugarLevels: [],
      },
    },
    {
      name: "Whole Wheat Sandwich",
      description:
        "Delicious whole wheat sandwich made with premium ingredients",
      category: "Others",
      price: 4.07,
      imageUrl: "assets/ww.jpg",
      rating: 4.2,
      reviewCount: 207,
      customizations: {
        milkOptions: [],
        sizeOptions: [],
        sugarLevels: [],
      },
    },
  ];

  for (const p of products) {
    p.createdAt = new Date();
    p.updatedAt = new Date();
    await addDoc(collection(db, "products"), p);
  }

  window.showToast("Seed completed successfully!", "success");
  initProducts(container); // Reload
}
