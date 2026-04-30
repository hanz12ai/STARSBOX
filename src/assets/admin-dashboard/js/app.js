import { auth, db } from './firebase-config.js';
import { onAuthStateChanged, signOut } from "https://www.gstatic.com/firebasejs/10.7.1/firebase-auth.js";
import { doc, getDoc } from "https://www.gstatic.com/firebasejs/10.7.1/firebase-firestore.js";

// Module imports (will be created next)
import { initDashboard } from './modules/dashboard.js';
import { initProducts } from './modules/products.js';
import { initOrders } from './modules/orders.js';
import { initUsers } from './modules/users.js';
import { initCategories } from './modules/categories.js';
import { initVouchers } from './modules/vouchers.js';
import { initMessages } from './modules/messages.js';

const contentArea = document.getElementById('content-area');
const menuItems = document.querySelectorAll('.menu-item');
const logoutBtn = document.getElementById('logoutBtn');
const adminName = document.getElementById('adminName');
const adminAvatar = document.getElementById('adminAvatar');

// State
let currentUser = null;
let currentSection = 'dashboard';
let isLoggingOut = false;

// Auth Guard
onAuthStateChanged(auth, async (user) => {
    if (isLoggingOut) return;

    if (!user) {
        window.location.href = 'login.html';
        return;
    }

    try {
        const userDoc = await getDoc(doc(db, "users", user.uid));
        if (userDoc.exists() && userDoc.data().role === 'admin') {
            currentUser = { id: user.uid, ...userDoc.data() };
            updateAdminUI();
            loadSection(currentSection);
        } else {
            await signOut(auth);
            if (!isLoggingOut) window.location.href = 'login.html';
        }
    } catch (error) {
        console.error("Auth error:", error);
        if (!isLoggingOut) window.location.href = 'login.html';
    }
});

function updateAdminUI() {
    if (currentUser) {
        adminName.textContent = `${currentUser.firstName} ${currentUser.lastName}`;
        if (currentUser.profilePhoto) {
            adminAvatar.src = currentUser.profilePhoto;
        } else {
            adminAvatar.src = `https://ui-avatars.com/api/?name=${currentUser.firstName}+${currentUser.lastName}&background=2d6a4f&color=fff`;
        }
    }
}

// Navigation Logic
menuItems.forEach(item => {
    item.addEventListener('click', (e) => {
        if (item.id === 'logoutBtn') return;
        
        e.preventDefault();
        const section = item.getAttribute('data-section');
        
        // Update active class
        menuItems.forEach(mi => mi.classList.remove('active'));
        item.classList.add('active');
        
        loadSection(section);
    });
});

logoutBtn.addEventListener('click', async (e) => {
    e.preventDefault();
    if (confirm('Are you sure you want to logout?')) {
        isLoggingOut = true;
        await signOut(auth);
        window.location.href = 'http://localhost:8100/home';
    }
});

async function loadSection(section) {
    currentSection = section;
    showLoading();
    
    try {
        switch (section) {
            case 'dashboard':
                await initDashboard(contentArea);
                break;
            case 'products':
                await initProducts(contentArea);
                break;
            case 'orders':
                await initOrders(contentArea);
                break;
            case 'users':
                await initUsers(contentArea);
                break;
            case 'categories':
                await initCategories(contentArea);
                break;
            case 'vouchers':
                await initVouchers(contentArea);
                break;
            case 'messages':
                await initMessages(contentArea);
                break;
            default:
                contentArea.innerHTML = '<h2>Section not found</h2>';
        }
    } catch (error) {
        console.error(`Error loading section ${section}:`, error);
        contentArea.innerHTML = `<div class="error-state"><h2>Error</h2><p>${error.message}</p></div>`;
    }
}

function showLoading() {
    contentArea.innerHTML = `
        <div class="loading-state" style="display: flex; flex-direction: column; align-items: center; justify-content: center; height: 300px;">
            <div class="spinner" style="width: 40px; height: 40px; border-top-color: var(--primary-color);"></div>
            <p style="margin-top: 15px; color: var(--text-muted);">Loading ${currentSection}...</p>
        </div>
    `;
}

// Toast Utility
window.showToast = (message, type = 'info') => {
    const toast = document.getElementById('toast');
    toast.textContent = message;
    toast.className = `toast ${type}`;
    toast.classList.remove('hidden');
    
    setTimeout(() => {
        toast.classList.add('hidden');
    }, 3000);
};
