/* =====================================================
   GREENLEAF - ADMIN DASHBOARD CONTROLLER (admin.js)
   ===================================================== */

const API_BASE_URL = (typeof window !== "undefined" && window.API_BASE_URL)
    ? window.API_BASE_URL
    : (typeof getApiBaseUrl === "function" ? getApiBaseUrl() : "http://localhost:5000");

function getAdminAuthHeaders() {
    const token = typeof getToken === "function" ? getToken() : localStorage.getItem("greenleafToken");
    const user = typeof getCurrentUser === "function" ? getCurrentUser() : (function() {
        try { return JSON.parse(localStorage.getItem("greenleafUser") || "null"); } catch(e) { return null; }
    })();
    const headers = { "Content-Type": "application/json" };
    if (token) {
        headers["Authorization"] = `Bearer ${token}`;
    }
    if (user && user.id) {
        headers["x-user-id"] = user.id;
    }
    if (user && user.email) {
        headers["x-user-email"] = user.email;
    }
    return headers;
}

function logoutUser() {
    if (typeof clearToken === "function") clearToken();
    else localStorage.removeItem("greenleafToken");

    if (typeof clearCurrentUser === "function") clearCurrentUser();
    else localStorage.removeItem("greenleafUser");

    localStorage.removeItem("greenleafToken");
    localStorage.removeItem("greenleafUser");

    window.location.href = "../index.html";
}

let isDashboardInitialized = false;

function setupDashboardUI() {
    if (isDashboardInitialized) return;
    isDashboardInitialized = true;

    // 1. Initialize custom dropdowns
    initCustomDropdowns();

    // 2. Setup Tab Switching
    setupAdminTabs();

    // 3. Setup Modals and Event Listeners
    setupPlantModalEvents();
    setupPlantImageHandlers();
    setupLocalGalleryPicker();
    setupTestimonialModalEvents();
    setupNotificationModalEvents();
    setupCouponModalEvents();
    setupSearchFilters();
    setupOrderSearchFilters();
    setupCouponSearchFilters();
    setupAnnouncementEvents();
}

function refreshAdminData() {
    loadAdminStats();
    loadAdminOrders();
    loadAdminCoupons();
    loadAdminPlants();
    loadAdminTestimonials();
    loadAdminCustomers();
    loadAdminAnnouncement();
    loadAdminNotifications();
}

function initAdminDashboard(user) {
    // Set admin user name tag
    const adminUserTag = document.getElementById("adminUserTag");
    if (adminUserTag && user && user.name) {
        adminUserTag.textContent = (user.name || "Admin").split(" ")[0] + " (Admin)";
    }

    // Hide auth modal
    const authModal = document.getElementById("adminAuthModal");
    if (authModal) {
        authModal.style.display = "none";
    }

    setupDashboardUI();
    refreshAdminData();
}

function promptAdminLogin() {
    const authModal = document.getElementById("adminAuthModal");
    if (authModal) {
        authModal.style.display = "flex";
    }
}

async function handleAdminModalLogin() {
    const emailInput = document.getElementById("adminLoginEmail");
    const passwordInput = document.getElementById("adminLoginPassword");
    const errorEl = document.getElementById("adminLoginErrorMsg");
    const submitBtn = document.getElementById("adminLoginSubmitBtn");

    const email = emailInput ? emailInput.value.trim() : "";
    const password = passwordInput ? passwordInput.value : "";

    if (!email || !password) {
        if (errorEl) {
            errorEl.textContent = "Please enter both email and password.";
            errorEl.style.display = "block";
        }
        return;
    }

    if (errorEl) errorEl.style.display = "none";
    if (submitBtn) {
        submitBtn.disabled = true;
        submitBtn.innerHTML = '<i class="fa-solid fa-spinner fa-spin"></i> Authenticating...';
    }

    try {
        const res = await fetch(`${API_BASE_URL}/api/auth/login`, {
            method: "POST",
            headers: { "Content-Type": "application/json" },
            body: JSON.stringify({ email, password })
        });
        const data = await res.json();

        if (data.success && data.user) {
            if (data.user.role !== "admin") {
                if (errorEl) {
                    errorEl.textContent = "Access Denied: Only niranjanasrizz18@gmail.com has Administrator privileges.";
                    errorEl.style.display = "block";
                }
                return;
            }

            if (typeof setToken === "function" && data.token) setToken(data.token);
            else if (data.token) localStorage.setItem("greenleafToken", data.token);

            if (typeof setCurrentUser === "function") setCurrentUser(data.user);
            else localStorage.setItem("greenleafUser", JSON.stringify(data.user));

            showToast(`Welcome, ${data.user.name.split(" ")[0]}! Admin access granted 🌿`, "success");
            initAdminDashboard(data.user);
        } else {
            if (errorEl) {
                errorEl.textContent = data.message || "Invalid email or password.";
                errorEl.style.display = "block";
            }
        }
    } catch (err) {
        console.error("Admin login error:", err);
        if (errorEl) {
            errorEl.textContent = "Network error connecting to server. Please try again.";
            errorEl.style.display = "block";
        }
    } finally {
        if (submitBtn) {
            submitBtn.disabled = false;
            submitBtn.innerHTML = '<i class="fa-solid fa-right-to-bracket"></i> Sign In to Admin Panel';
        }
    }
}

document.addEventListener("DOMContentLoaded", function () {
    const adminLogoutBtn = document.getElementById("adminLogoutBtn");
    if (adminLogoutBtn) {
        adminLogoutBtn.addEventListener("click", function (e) {
            e.preventDefault();
            logoutUser();
        });
    }

    // Always wire up all UI interactions, tabs, modals, and search filters
    setupDashboardUI();

    const user = typeof getCurrentUser === "function" ? getCurrentUser() : (function() {
        try { return JSON.parse(localStorage.getItem("greenleafUser") || "null"); } catch(e) { return null; }
    })();

    if (user && user.role === "admin") {
        initAdminDashboard(user);
    } else {
        refreshAdminData();
        promptAdminLogin();
    }
});

/* =====================================================
   TABS SWITCHING
   ===================================================== */
function switchAdminTab(targetTabId) {
    if (!targetTabId) return;
    let targetId = targetTabId;
    if (!targetId.endsWith("Tab")) {
        targetId = targetId + "Tab";
    }

    const tabs = document.querySelectorAll(".admin-tab");
    const contents = document.querySelectorAll(".admin-tab-content");

    tabs.forEach((t) => {
        const dataTab = t.getAttribute("data-tab");
        if (dataTab === targetId || dataTab === targetTabId) {
            t.classList.add("active");
        } else {
            t.classList.remove("active");
        }
    });

    contents.forEach((c) => {
        if (c.id === targetId || c.id === targetTabId) {
            c.classList.add("active");
            c.style.display = "block";
        } else {
            c.classList.remove("active");
            c.style.display = "none";
        }
    });
}
window.switchAdminTab = switchAdminTab;

function setupAdminTabs() {
    const tabs = document.querySelectorAll(".admin-tab");

    tabs.forEach(function (tab) {
        tab.addEventListener("click", function () {
            const targetId = tab.getAttribute("data-tab");
            switchAdminTab(targetId);
        });
    });

    // Quick Action shortcuts from Overview tab
    const quickAddPlantBtn = document.getElementById("quickAddPlantBtn");
    if (quickAddPlantBtn) {
        quickAddPlantBtn.addEventListener("click", function () {
            switchAdminTab("plantsTab");
            openAddPlantModal();
        });
    }

    const quickAddTestimonialBtn = document.getElementById("quickAddTestimonialBtn");
    if (quickAddTestimonialBtn) {
        quickAddTestimonialBtn.addEventListener("click", function () {
            switchAdminTab("testimonialsTab");
            openAddTestimonialModal();
        });
    }

    const quickManageAnnBtn = document.getElementById("quickManageAnnBtn");
    if (quickManageAnnBtn) {
        quickManageAnnBtn.addEventListener("click", function () {
            switchAdminTab("announcementTab");
        });
    }

    const quickAddNotifBtn = document.getElementById("quickAddNotifBtn");
    if (quickAddNotifBtn) {
        quickAddNotifBtn.addEventListener("click", function () {
            switchAdminTab("notificationsTab");
            openAddNotificationModal();
        });
    }
}

/* =====================================================
   KPI METRICS STATS
   ===================================================== */
let cachedStats = {};

function loadAdminStats() {
    fetch(`${API_BASE_URL}/api/admin/stats`, { headers: getAdminAuthHeaders() })
        .then((res) => res.json())
        .then((data) => {
            if (data.success && data.stats) {
                cachedStats = data.stats;
                const totalOrdersEl = document.getElementById("kpiTotalOrders");
                const totalRevEl = document.getElementById("kpiTotalRevenue");
                const totalPlantsEl = document.getElementById("kpiTotalPlants");
                const pubPlantsEl = document.getElementById("kpiPublishedPlants");
                const testsEl = document.getElementById("kpiTestimonials");
                const usersEl = document.getElementById("kpiTotalUsers");
                const custBadge = document.getElementById("customerCountBadge");

                if (totalOrdersEl) totalOrdersEl.textContent = data.stats.totalOrders || 0;
                if (totalRevEl) totalRevEl.textContent = "₹" + (data.stats.totalRevenue || 0);
                if (totalPlantsEl) totalPlantsEl.textContent = data.stats.totalPlants;
                if (pubPlantsEl) pubPlantsEl.textContent = data.stats.publishedPlants;
                if (testsEl) testsEl.textContent = data.stats.publishedTestimonials;
                if (usersEl) usersEl.textContent = data.stats.totalUsers;
                if (custBadge) custBadge.textContent = data.stats.totalUsers;

                const notifsEl = document.getElementById("kpiNotifications");
                if (notifsEl) {
                    notifsEl.textContent = data.stats.publishedNotifications !== undefined ? data.stats.publishedNotifications : (data.stats.totalNotifications || 0);
                }
            }
        })
        .catch((err) => {
            console.error("Error loading stats:", err);
        });
}

/* =====================================================
   PLANTS CATALOG MANAGEMENT (CRUD)
   ===================================================== */
let allAdminPlants = [];

function loadAdminPlants() {
    const tableBody = document.getElementById("adminPlantsTableBody");
    if (!tableBody) return;

    fetch(`${API_BASE_URL}/api/plants?all=true`, { headers: getAdminAuthHeaders() })
        .then((res) => res.json())
        .then((data) => {
            if (data.success) {
                allAdminPlants = data.plants || [];
                renderAdminPlantsTable(allAdminPlants);
                populateAdminPlantDropdown();
                loadAdminStats();
            }
        })
        .catch((err) => {
            console.error("Error loading plants:", err);
            tableBody.innerHTML = `
                <tr>
                    <td colspan="6" style="text-align: center; padding: 30px; color: #dc2626;">
                        Failed to load plants from database. Make sure backend is running.
                    </td>
                </tr>
            `;
        });
}

function renderAdminPlantsTable(plants) {
    const tableBody = document.getElementById("adminPlantsTableBody");
    if (!tableBody) return;

    if (!plants || plants.length === 0) {
        tableBody.innerHTML = `
            <tr>
                <td colspan="6" style="text-align: center; padding: 50px 20px;">
                    <div style="font-size: 32px; color: #cbd5e1; margin-bottom: 10px;"><i class="fa-solid fa-seedling"></i></div>
                    <strong style="color: #475569; font-size: 16px; display: block; margin-bottom: 6px;">No plant products yet</strong>
                    <p style="color: #94a3b8; font-size: 13.5px; margin-bottom: 18px;">Click "Add Plant" above to add your first plant to the catalog!</p>
                    <button type="button" class="admin-btn admin-btn-primary" onclick="openAddPlantModal()">
                        <i class="fa-solid fa-plus"></i> Add First Plant
                    </button>
                </td>
            </tr>
        `;
        return;
    }

    let html = "";
    plants.forEach((plant) => {
        const isPub = plant.isPublished;
        const statusLabel = isPub ? "Live on Store" : "Draft / Hidden";
        const statusClass = isPub ? "published" : "draft";
        const statusIcon = isPub ? "fa-circle-check" : "fa-eye-slash";

        // Normalize image src
        const imgSrc = resolveAdminImgSrc(plant.image);
        const isPetFriendly = Boolean(plant.is_pet_safe);
        const petBadgeHtml = isPetFriendly
            ? `<span style="display: inline-flex; align-items: center; gap: 4px; font-size: 11px; font-weight: 700; color: #166534; background: #dcfce7; padding: 2px 7px; border-radius: 6px; margin-top: 4px;"><i class="fa-solid fa-shield-dog"></i> Pet Safe</span>`
            : `<span style="display: inline-flex; align-items: center; gap: 4px; font-size: 11px; font-weight: 600; color: #9a3412; background: #ffedd5; padding: 2px 7px; border-radius: 6px; margin-top: 4px;"><i class="fa-solid fa-triangle-exclamation"></i> Non-Pet</span>`;

        html += `
            <tr data-plant-id="${plant.id}">
                <td>
                    <div class="admin-plant-row">
                        <img src="${imgSrc}" alt="${plant.name}" class="admin-plant-img" onerror="this.src='../images/plants/money-plant.jpeg'">
                        <div>
                            <div class="admin-plant-name">${plant.name}</div>
                            <div class="admin-plant-cat">ID: ${plant.id}</div>
                        </div>
                    </div>
                </td>
                <td>
                    <div style="display: flex; flex-direction: column; align-items: flex-start;">
                        <span style="font-weight: 600; color: #334155;">${plant.category || "General"}</span>
                        ${petBadgeHtml}
                    </div>
                </td>
                <td>
                    <strong style="color: #2f7d32; font-size: 15px;">₹${plant.price}</strong>
                    <div style="font-size: 11.5px; color: #64748b; margin-top: 2px;">Stock: ${plant.stock_quantity !== undefined ? plant.stock_quantity : 25}</div>
                </td>
                <td>
                    <span style="color: #f59e0b; font-weight: 600;">
                        <i class="fa-solid fa-star"></i> ${plant.rating || 5.0}
                    </span>
                </td>
                <td>
                    <button type="button" class="status-badge ${statusClass}" onclick="togglePlantStatus('${plant.id}', ${isPub})" title="Click to toggle publish status">
                        <i class="fa-solid ${statusIcon}"></i>
                        <span>${statusLabel}</span>
                    </button>
                </td>
                <td style="text-align: right;">
                    <div class="action-btn-group" style="justify-content: flex-end;">
                        <a href="plant-detail.html?id=${plant.id}" target="_blank" class="action-icon-btn" title="Preview Product on Store">
                            <i class="fa-solid fa-arrow-up-right-from-square"></i>
                        </a>
                        <button type="button" class="action-icon-btn" onclick="openEditPlantModal('${plant.id}')" title="Edit Plant">
                            <i class="fa-solid fa-pen"></i>
                        </button>
                        <button type="button" class="action-icon-btn delete" onclick="confirmDeletePlant('${plant.id}', '${plant.name.replace(/'/g, "\\'")}')" title="Delete Plant">
                            <i class="fa-solid fa-trash-can"></i>
                        </button>
                    </div>
                </td>
            </tr>
        `;
    });

    tableBody.innerHTML = html;
}

// Toggle Plant Status
window.togglePlantStatus = function (id, currentStatus) {
    const newStatus = !currentStatus;
    fetch(`${API_BASE_URL}/api/plants/${id}`, {
        method: "PUT",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ isPublished: newStatus })
    })
        .then((res) => res.json())
        .then((data) => {
            if (data.success) {
                showToast(
                    newStatus ? "Plant published! Now visible in store." : "Plant unpublished. Hidden from store.",
                    newStatus ? "success" : "info"
                );
                loadAdminPlants();
            } else {
                showToast(data.message || "Failed to update plant status", "error");
            }
        })
        .catch((err) => {
            showToast("Network error updating status", "error");
        });
};

// Delete Plant Confirmation
window.confirmDeletePlant = function (id, name) {
    showConfirmDialog({
        title: "Delete Plant Product?",
        message: `Are you sure you want to permanently delete "${name}" from the store catalog? This action cannot be undone.`,
        confirmText: "Delete Plant",
        cancelText: "Keep Product",
        type: "danger",
        onConfirm: function () {
            fetch(`${API_BASE_URL}/api/plants/${id}`, {
                method: "DELETE"
            })
                .then((res) => res.json())
                .then((data) => {
                    if (data.success) {
                        showToast(`"${name}" was deleted successfully.`, "success");
                        loadAdminPlants();
                    } else {
                        showToast(data.message || "Could not delete plant", "error");
                    }
                })
                .catch((err) => {
                    showToast("Network error during delete", "error");
                });
        }
    });
};

/* =====================================================
   PLANT MODAL (ADD / EDIT)
   ===================================================== */
function setupPlantModalEvents() {
    const openAddBtn = document.getElementById("openAddPlantModalBtn");
    const closeBtn = document.getElementById("closePlantModalBtn");
    const cancelBtn = document.getElementById("cancelPlantModalBtn");
    const modalOverlay = document.getElementById("plantModalOverlay");
    const plantForm = document.getElementById("plantForm");

    if (openAddBtn) openAddBtn.addEventListener("click", openAddPlantModal);
    if (closeBtn) closeBtn.addEventListener("click", closePlantModal);
    if (cancelBtn) cancelBtn.addEventListener("click", closePlantModal);

    if (modalOverlay) {
        modalOverlay.addEventListener("click", function (e) {
            if (e.target === modalOverlay) closePlantModal();
        });
    }

    // Preset Front View image dropdown selection handler
    const presetWrap = document.getElementById("plantPresetImageWrap");
    if (presetWrap) {
        presetWrap.addEventListener("customDropdownChange", function (e) {
            const imgInput = document.getElementById("plantFormImage");
            if (imgInput && e.detail && e.detail.value) {
                imgInput.value = e.detail.value;
                updatePlantImagePreview(e.detail.value);
            }
        });
    }

    // Preset Top View image dropdown selection handler
    const presetTopWrap = document.getElementById("plantPresetTopImageWrap");
    if (presetTopWrap) {
        presetTopWrap.addEventListener("customDropdownChange", function (e) {
            const topImgInput = document.getElementById("plantFormTopImage");
            if (topImgInput && e.detail && e.detail.value) {
                topImgInput.value = e.detail.value;
                updatePlantTopImagePreview(e.detail.value);
            }
        });
    }

    if (plantForm) {
        plantForm.addEventListener("submit", function (e) {
            e.preventDefault();

            const formId = document.getElementById("plantFormId").value;
            const name = document.getElementById("plantFormName").value.trim();
            const price = parseFloat(document.getElementById("plantFormPrice").value);
            const rating = parseFloat(document.getElementById("plantFormRating").value) || 5.0;
            const image = document.getElementById("plantFormImage").value.trim();
            if (!image) {
                showToast("Please upload a front view image, pick from stock gallery, or enter an image path.", "warning");
                return;
            }
            const topViewImage = document.getElementById("plantFormTopImage")
                ? document.getElementById("plantFormTopImage").value.trim()
                : "";
            const desc = document.getElementById("plantFormDesc").value.trim();
            const watering = document.getElementById("plantFormWatering").value.trim();
            const sunlight = document.getElementById("plantFormSunlight").value.trim();
            const height = document.getElementById("plantFormHeight").value.trim();
            const potSize = document.getElementById("plantFormPotSize").value.trim();
            const place = document.getElementById("plantFormPlace").value.trim();
            const careTips = document.getElementById("plantFormCareTips").value.trim();
            const isPublished = document.getElementById("plantFormPublished").checked;

            // Get category from custom dropdown
            let category = "Indoor Plant";
            const catWrap = document.getElementById("plantFormCategoryWrap");
            const activeCatOpt = catWrap ? catWrap.querySelector(".custom-dropdown-opt.active") : null;
            if (activeCatOpt) category = activeCatOpt.getAttribute("data-value") || activeCatOpt.textContent.trim();

            // Get care level from custom dropdown
            let careLevel = "Easy - Beginner Friendly";
            const careWrap = document.getElementById("plantFormCareLevelWrap");
            const activeCareOpt = careWrap ? careWrap.querySelector(".custom-dropdown-opt.active") : null;
            if (activeCareOpt) careLevel = activeCareOpt.getAttribute("data-value") || activeCareOpt.textContent.trim();

            // Parse benefits list
            const rawBenefits = document.getElementById("plantFormBenefits").value;
            const benefits = rawBenefits
                .split("\n")
                .map((b) => b.trim())
                .filter((b) => b.length > 0);

            // Pet Safety & PDP Badge Settings
            const petSafeSelect = document.getElementById("plantFormPetSafe");
            const is_pet_safe = petSafeSelect ? Number(petSafeSelect.value) === 1 : false;
            const petBadgeCheck = document.getElementById("plantFormPetBadge");
            const pet_safety_badge = petBadgeCheck ? (petBadgeCheck.checked ? 1 : 0) : 1;

            // Quiz Recommendation Settings
            const quizLightSelect = document.getElementById("plantFormQuizLight");
            const quiz_light = quizLightSelect ? quizLightSelect.value : "indirect";
            const quizWaterSelect = document.getElementById("plantFormQuizWater");
            const quiz_water = quizWaterSelect ? quizWaterSelect.value : "moderate";
            const stockQtyInput = document.getElementById("plantFormStockQty");
            const stock_quantity = stockQtyInput ? parseInt(stockQtyInput.value, 10) || 25 : 25;

            const payload = {
                name,
                category,
                price,
                rating,
                image,
                topViewImage,
                description: desc,
                watering,
                sunlight,
                height,
                potSize,
                plantType: category,
                suitablePlace: place,
                careLevel,
                careInstructions: careTips,
                benefits,
                stock_quantity,
                is_pet_safe,
                pet_safety_badge,
                quiz_light,
                quiz_water,
                isPublished
            };

            const isEdit = Boolean(formId);
            const url = isEdit ? `${API_BASE_URL}/api/plants/${formId}` : `${API_BASE_URL}/api/plants`;
            const method = isEdit ? "PUT" : "POST";

            fetch(url, {
                method: method,
                headers: { "Content-Type": "application/json" },
                body: JSON.stringify(payload)
            })
                .then((res) => res.json())
                .then((data) => {
                    if (data.success) {
                        showToast(
                            isEdit ? `"${name}" updated successfully!` : `"${name}" added to catalog!`,
                            "success"
                        );
                        closePlantModal();
                        loadAdminPlants();
                        fetch(`${API_BASE_URL}/api/plants`)
                            .then((r) => r.json())
                            .then((all) => {
                                if (all.success && Array.isArray(all.plants)) {
                                    localStorage.setItem("greenleaf_plants_cache", JSON.stringify(all.plants));
                                }
                            })
                            .catch(() => {});
                    } else {
                        showToast(data.message || "Failed to save plant", "error");
                    }
                })
                .catch((err) => {
                    showToast("Network error while saving plant", "error");
                });
        });
    }
}

/* =====================================================
   LOCALHOST IMAGE UPLOADER & PREVIEWS
   ===================================================== */
function resolveAdminImgSrc(src) {
    if (!src) return "../images/plants/money-plant.jpeg";
    if (src.startsWith("http://") || src.startsWith("https://") || src.startsWith("data:")) {
        return src;
    }
    if (src.startsWith("../")) {
        return src;
    }
    if (src.startsWith("/")) {
        return ".." + src;
    }
    return "../" + src;
}

function updatePlantImagePreview(src) {
    const previewCard = document.getElementById("plantImagePreviewCard");
    const previewImg = document.getElementById("plantImagePreviewImg");
    const previewPath = document.getElementById("plantImagePreviewPath");
    const previewMeta = document.getElementById("plantImagePreviewMeta");
    const val = (src || "").trim();

    if (!val) {
        if (previewCard) previewCard.style.display = "none";
        if (previewImg) previewImg.src = "";
        if (previewPath) previewPath.textContent = "";
        if (previewMeta) previewMeta.textContent = "";
        return;
    }

    if (previewCard) {
        previewCard.style.display = "flex";
    }
    if (previewImg) {
        previewImg.src = resolveAdminImgSrc(val);
    }
    if (previewPath) {
        previewPath.textContent = val;
    }
    if (previewMeta) {
        if (val.startsWith("uploads/")) {
            previewMeta.textContent = "Uploaded Localhost Photo • Ready";
            previewMeta.style.color = "#2563eb";
        } else if (val.startsWith("images/plants/")) {
            previewMeta.textContent = "Localhost Stock Photo • Ready";
            previewMeta.style.color = "#059669";
        } else if (val.startsWith("data:")) {
            previewMeta.textContent = "Base64 Embedded Image • Ready";
            previewMeta.style.color = "#7c3aed";
        } else {
            previewMeta.textContent = "Custom Image URL • Ready";
            previewMeta.style.color = "#059669";
        }
    }
}

function updatePlantTopImagePreview(src) {
    const previewCard = document.getElementById("plantTopImagePreviewCard");
    const previewImg = document.getElementById("plantTopImagePreviewImg");
    const previewPath = document.getElementById("plantTopImagePreviewPath");
    const previewMeta = document.getElementById("plantTopImagePreviewMeta");
    const val = (src || "").trim();

    if (!val) {
        if (previewCard) previewCard.style.display = "none";
        if (previewImg) previewImg.src = "";
        if (previewPath) previewPath.textContent = "";
        if (previewMeta) previewMeta.textContent = "";
        return;
    }

    if (previewCard) {
        previewCard.style.display = "flex";
    }
    if (previewImg) {
        previewImg.src = resolveAdminImgSrc(val);
    }
    if (previewPath) {
        previewPath.textContent = val;
    }
    if (previewMeta) {
        if (val.startsWith("uploads/")) {
            previewMeta.textContent = "Uploaded Top View Photo • Ready";
            previewMeta.style.color = "#2563eb";
        } else if (val.startsWith("images/diff_angle/")) {
            previewMeta.textContent = "Top-Angle Stock Photo • Ready";
            previewMeta.style.color = "#059669";
        } else if (val.startsWith("data:")) {
            previewMeta.textContent = "Base64 Embedded Top View • Ready";
            previewMeta.style.color = "#7c3aed";
        } else {
            previewMeta.textContent = "Custom Top View URL • Ready";
            previewMeta.style.color = "#059669";
        }
    }
}

function setupPlantImageHandlers() {
    // 1. Front View Image Handlers
    const fileInput = document.getElementById("plantFormImageFile");
    const textInput = document.getElementById("plantFormImage");
    const resetBtn = document.getElementById("resetPlantImageBtn");

    // Live typing preview
    if (textInput) {
        textInput.addEventListener("input", function () {
            updatePlantImagePreview(this.value);
        });
        textInput.addEventListener("change", function () {
            updatePlantImagePreview(this.value);
        });
    }

    // Reset / Clear button
    if (resetBtn) {
        resetBtn.addEventListener("click", function () {
            if (textInput) {
                textInput.value = "";
                if (fileInput) fileInput.value = "";
                updatePlantImagePreview("");
                showToast("Front view image cleared", "info");
            }
        });
    }

    // Front View file upload handling
    if (fileInput) {
        fileInput.addEventListener("change", function () {
            const file = this.files && this.files[0];
            if (!file) return;

            if (!file.type.startsWith("image/")) {
                showToast("Please select a valid image file (PNG, JPG, WebP)", "error");
                return;
            }

            if (file.size > 15 * 1024 * 1024) {
                showToast("Image is too large. Max size is 15MB", "error");
                return;
            }

            showToast("Uploading front view image to server...", "info");

            const formData = new FormData();
            formData.append("image", file);

            fetch(`${API_BASE_URL}/api/upload`, {
                method: "POST",
                body: formData
            })
                .then((res) => res.json())
                .then((data) => {
                    if (data.success && data.path) {
                        if (textInput) {
                            textInput.value = data.path;
                            updatePlantImagePreview(data.path);
                        }
                        showToast("Front view image uploaded & attached! 📷", "success");
                        loadLocalGalleryImages();
                    } else {
                        fallbackLocalFileReader(file, textInput, updatePlantImagePreview);
                    }
                })
                .catch((err) => {
                    console.warn("Upload endpoint failed, falling back to FileReader:", err);
                    fallbackLocalFileReader(file, textInput, updatePlantImagePreview);
                });
        });
    }

    // 2. Top View Image Handlers
    const topFileInput = document.getElementById("plantFormTopImageFile");
    const topTextInput = document.getElementById("plantFormTopImage");
    const topResetBtn = document.getElementById("resetPlantTopImageBtn");

    // Live typing preview
    if (topTextInput) {
        topTextInput.addEventListener("input", function () {
            updatePlantTopImagePreview(this.value);
        });
        topTextInput.addEventListener("change", function () {
            updatePlantTopImagePreview(this.value);
        });
    }

    // Reset / Clear button
    if (topResetBtn) {
        topResetBtn.addEventListener("click", function () {
            if (topTextInput) {
                topTextInput.value = "";
                if (topFileInput) topFileInput.value = "";
                updatePlantTopImagePreview("");
                showToast("Top view image cleared", "info");
            }
        });
    }

    // Top View file upload handling
    if (topFileInput) {
        topFileInput.addEventListener("change", function () {
            const file = this.files && this.files[0];
            if (!file) return;

            if (!file.type.startsWith("image/")) {
                showToast("Please select a valid image file (PNG, JPG, WebP)", "error");
                return;
            }

            if (file.size > 15 * 1024 * 1024) {
                showToast("Image is too large. Max size is 15MB", "error");
                return;
            }

            showToast("Uploading top view image to server...", "info");

            const formData = new FormData();
            formData.append("image", file);

            fetch(`${API_BASE_URL}/api/upload`, {
                method: "POST",
                body: formData
            })
                .then((res) => res.json())
                .then((data) => {
                    if (data.success && data.path) {
                        if (topTextInput) {
                            topTextInput.value = data.path;
                            updatePlantTopImagePreview(data.path);
                        }
                        showToast("Top view image uploaded & attached! 📷", "success");
                    } else {
                        fallbackLocalFileReader(file, topTextInput, updatePlantTopImagePreview);
                    }
                })
                .catch((err) => {
                    console.warn("Upload endpoint failed, falling back to FileReader:", err);
                    fallbackLocalFileReader(file, topTextInput, updatePlantTopImagePreview);
                });
        });
    }

    function fallbackLocalFileReader(file, targetInput, previewFn) {
        const reader = new FileReader();
        reader.onload = function (e) {
            const base64 = e.target.result;
            if (targetInput) {
                targetInput.value = base64;
                if (previewFn) previewFn(base64);
            }
            showToast("Loaded image directly from local file 🌿", "success");
        };
        reader.readAsDataURL(file);
    }
}

/* =====================================================
   LOCAL STOCK GALLERY PICKER (50+ PLANTS)
   ===================================================== */
let localGalleryCache = [];

function setupLocalGalleryPicker() {
    const openBtn = document.getElementById("openLocalGalleryBtn");
    const closeBtn = document.getElementById("closeLocalGalleryBtn");
    const cancelBtn = document.getElementById("cancelLocalGalleryBtn");
    const overlay = document.getElementById("localGalleryModalOverlay");
    const searchInput = document.getElementById("gallerySearchInput");

    if (openBtn) openBtn.addEventListener("click", openLocalGalleryModal);
    if (closeBtn) closeBtn.addEventListener("click", closeLocalGalleryModal);
    if (cancelBtn) cancelBtn.addEventListener("click", closeLocalGalleryModal);

    if (overlay) {
        overlay.addEventListener("click", function (e) {
            if (e.target === overlay) closeLocalGalleryModal();
        });
    }

    if (searchInput) {
        searchInput.addEventListener("input", function () {
            const query = this.value.toLowerCase().trim();
            const filtered = localGalleryCache.filter((item) =>
                item.name.toLowerCase().includes(query) ||
                item.path.toLowerCase().includes(query) ||
                item.category.toLowerCase().includes(query)
            );
            renderLocalGalleryGrid(filtered);
        });
    }

    // Pre-load gallery data on startup
    loadLocalGalleryImages();
}

function loadLocalGalleryImages() {
    const countBadge = document.getElementById("galleryCountBadge");

    fetch(`${API_BASE_URL}/api/local-images`)
        .then((res) => res.json())
        .then((data) => {
            if (data.success && Array.isArray(data.images)) {
                localGalleryCache = data.images;
                if (countBadge) countBadge.textContent = `${data.images.length} Local Photos`;
                renderLocalGalleryGrid(localGalleryCache);
                populatePresetDropdown(localGalleryCache);
            }
        })
        .catch((err) => {
            console.error("Local gallery load error:", err);
        });
}

function renderLocalGalleryGrid(images) {
    const grid = document.getElementById("localGalleryGrid");
    if (!grid) return;

    if (!images || images.length === 0) {
        grid.innerHTML = `
            <div style="grid-column: 1 / -1; text-align: center; padding: 40px; color: #64748b;">
                <i class="fa-solid fa-image" style="font-size: 32px; color: #cbd5e1; margin-bottom: 10px; display: block;"></i>
                <p>No matching local images found.</p>
            </div>
        `;
        return;
    }

    const currentVal = document.getElementById("plantFormImage")?.value || "";

    grid.innerHTML = images
        .map((img) => {
            const isSelected = currentVal === img.path;
            const thumbSrc = resolveAdminImgSrc(img.path);
            const tag = img.type === "Custom Upload" ? "Upload" : "Stock";
            const tagStyle = img.type === "Custom Upload" ? 'style="color: #2563eb; background: #eff6ff;"' : "";

            return `
                <div class="admin-gallery-item ${isSelected ? "selected" : ""}" data-path="${img.path}" title="Select ${img.name}">
                    <div class="admin-gallery-item-img">
                        <img src="${thumbSrc}" alt="${img.name}" loading="lazy" onerror="this.src='../images/plants/money-plant.jpeg'">
                    </div>
                    <div class="admin-gallery-item-name">${img.name}</div>
                    <span class="admin-gallery-item-tag" ${tagStyle}>${tag}</span>
                </div>
            `;
        })
        .join("");

    // Attach click listeners
    grid.querySelectorAll(".admin-gallery-item").forEach((item) => {
        item.addEventListener("click", function () {
            const chosenPath = this.getAttribute("data-path");
            const imageInput = document.getElementById("plantFormImage");
            if (imageInput) {
                imageInput.value = chosenPath;
                updatePlantImagePreview(chosenPath);
            }
            closeLocalGalleryModal();
            showToast(`Selected "${this.querySelector('.admin-gallery-item-name').textContent}"! 🌿`, "success");
        });
    });
}

function populatePresetDropdown(images) {
    const menu = document.getElementById("plantPresetImageMenu");
    if (!menu || !images || images.length === 0) return;

    menu.innerHTML = images
        .map((img) => `<div class="custom-dropdown-opt" data-value="${img.path}">${img.name}</div>`)
        .join("");

    // Rebind dropdown handlers
    initCustomDropdowns();
}

function openLocalGalleryModal() {
    const overlay = document.getElementById("localGalleryModalOverlay");
    if (overlay) {
        overlay.classList.add("active");
        if (localGalleryCache.length === 0) {
            loadLocalGalleryImages();
        } else {
            renderLocalGalleryGrid(localGalleryCache);
        }
    }
}

function closeLocalGalleryModal() {
    const overlay = document.getElementById("localGalleryModalOverlay");
    if (overlay) overlay.classList.remove("active");
}

window.openAddPlantModal = function () {
    const titleEl = document.getElementById("plantModalTitle");
    const formIdEl = document.getElementById("plantFormId");
    const plantForm = document.getElementById("plantForm");

    if (titleEl) titleEl.textContent = "Add New Plant Product";
    if (formIdEl) formIdEl.value = "";
    if (plantForm) plantForm.reset();

    const isPubEl = document.getElementById("plantFormPublished");
    if (isPubEl) isPubEl.checked = true;

    // Default Pet Safety & Quiz fields
    const petSafeSelect = document.getElementById("plantFormPetSafe");
    if (petSafeSelect) petSafeSelect.value = "1";
    const petBadgeCheck = document.getElementById("plantFormPetBadge");
    if (petBadgeCheck) petBadgeCheck.checked = true;
    const quizLightSelect = document.getElementById("plantFormQuizLight");
    if (quizLightSelect) quizLightSelect.value = "indirect";
    const quizWaterSelect = document.getElementById("plantFormQuizWater");
    if (quizWaterSelect) quizWaterSelect.value = "moderate";
    const stockQtyInput = document.getElementById("plantFormStockQty");
    if (stockQtyInput) stockQtyInput.value = "25";

    // Ensure image inputs are blank and previews are hidden by default
    const imgInput = document.getElementById("plantFormImage");
    if (imgInput) imgInput.value = "";
    const fileInput = document.getElementById("plantFormImageFile");
    if (fileInput) fileInput.value = "";
    updatePlantImagePreview("");

    const topImgInput = document.getElementById("plantFormTopImage");
    if (topImgInput) topImgInput.value = "";
    const topFileInput = document.getElementById("plantFormTopImageFile");
    if (topFileInput) topFileInput.value = "";
    updatePlantTopImagePreview("");

    const overlay = document.getElementById("plantModalOverlay");
    if (overlay) overlay.classList.add("active");
};

window.openEditPlantModal = function (id) {
    const plant = allAdminPlants.find((p) => p.id === id);
    if (!plant) {
        showToast("Plant details not found", "error");
        return;
    }

    const titleEl = document.getElementById("plantModalTitle");
    const formIdEl = document.getElementById("plantFormId");

    if (titleEl) titleEl.textContent = `Edit Plant: ${plant.name}`;
    if (formIdEl) formIdEl.value = plant.id;

    document.getElementById("plantFormName").value = plant.name || "";
    document.getElementById("plantFormPrice").value = plant.price || 0;
    document.getElementById("plantFormRating").value = plant.rating || 5.0;
    document.getElementById("plantFormImage").value = plant.image || "";
    if (document.getElementById("plantFormTopImage")) {
        document.getElementById("plantFormTopImage").value = plant.topViewImage || "";
    }
    document.getElementById("plantFormDesc").value = plant.description || "";
    document.getElementById("plantFormWatering").value = plant.watering || "";
    document.getElementById("plantFormSunlight").value = plant.sunlight || "";
    document.getElementById("plantFormHeight").value = plant.height || "";
    document.getElementById("plantFormPotSize").value = plant.potSize || "";
    document.getElementById("plantFormPlace").value = plant.suitablePlace || "";
    document.getElementById("plantFormCareTips").value = plant.careInstructions || "";
    document.getElementById("plantFormPublished").checked = Boolean(plant.isPublished);

    // Pet Safety & Quiz fields
    const petSafeSelect = document.getElementById("plantFormPetSafe");
    if (petSafeSelect) petSafeSelect.value = plant.is_pet_safe ? "1" : "0";
    const petBadgeCheck = document.getElementById("plantFormPetBadge");
    if (petBadgeCheck) petBadgeCheck.checked = plant.pet_safety_badge !== undefined ? Boolean(plant.pet_safety_badge) : true;
    const quizLightSelect = document.getElementById("plantFormQuizLight");
    if (quizLightSelect) quizLightSelect.value = plant.quiz_light || "indirect";
    const quizWaterSelect = document.getElementById("plantFormQuizWater");
    if (quizWaterSelect) quizWaterSelect.value = plant.quiz_water || "moderate";
    const stockQtyInput = document.getElementById("plantFormStockQty");
    if (stockQtyInput) stockQtyInput.value = plant.stock_quantity !== undefined ? plant.stock_quantity : 25;

    // Update live previews for existing plant
    updatePlantImagePreview(plant.image || "");
    updatePlantTopImagePreview(plant.topViewImage || "");

    // Format benefits
    const benefitsArr = Array.isArray(plant.benefits) ? plant.benefits : [];
    document.getElementById("plantFormBenefits").value = benefitsArr.join("\n");

    const overlay = document.getElementById("plantModalOverlay");
    if (overlay) overlay.classList.add("active");
};

function closePlantModal() {
    const overlay = document.getElementById("plantModalOverlay");
    if (overlay) overlay.classList.remove("active");
}

/* =====================================================
   TESTIMONIALS MANAGEMENT (Post/Publish/Unpublish)
   ==================================================== */
let allAdminTestimonials = [];

function loadAdminTestimonials() {
    const tableBody = document.getElementById("adminTestimonialsTableBody");
    if (!tableBody) return;

    fetch(`${API_BASE_URL}/api/testimonials?all=true`, { headers: getAdminAuthHeaders() })
        .then((res) => res.json())
        .then((data) => {
            if (data.success) {
                allAdminTestimonials = data.testimonials || [];
                renderAdminTestimonialsTable(allAdminTestimonials);
                loadAdminStats();
            }
        })
        .catch((err) => {
            console.error("Error loading testimonials:", err);
            tableBody.innerHTML = `
                <tr>
                    <td colspan="6" style="text-align: center; padding: 30px; color: #dc2626;">
                        Failed to load customer testimonials.
                    </td>
                </tr>
            `;
        });
}

function renderAdminTestimonialsTable(testimonials) {
    const tableBody = document.getElementById("adminTestimonialsTableBody");
    if (!tableBody) return;

    if (!testimonials || testimonials.length === 0) {
        tableBody.innerHTML = `
            <tr>
                <td colspan="6" style="text-align: center; padding: 50px 20px;">
                    <div style="font-size: 32px; color: #cbd5e1; margin-bottom: 10px;"><i class="fa-solid fa-comment-dots"></i></div>
                    <strong style="color: #475569; font-size: 16px; display: block; margin-bottom: 6px;">No testimonials yet</strong>
                    <p style="color: #94a3b8; font-size: 13.5px; margin-bottom: 18px;">Click "Add Testimonial" above to post a customer review!</p>
                    <button type="button" class="admin-btn admin-btn-primary" onclick="openAddTestimonialModal()">
                        <i class="fa-solid fa-plus"></i> Add First Testimonial
                    </button>
                </td>
            </tr>
        `;
        return;
    }

    let html = "";
    testimonials.forEach((t) => {
        const isPub = t.isPublished;
        const statusLabel = isPub ? "Live on Homepage" : "Unpublished / Hidden";
        const statusClass = isPub ? "published" : "draft";
        const statusIcon = isPub ? "fa-circle-check" : "fa-eye-slash";

        const initial = (t.name || "A").charAt(0).toUpperCase();

        html += `
            <tr data-test-id="${t.id}">
                <td>
                    <div style="display: flex; align-items: center; gap: 10px;">
                        <div class="testimonial-avatar" style="width: 36px; height: 36px; font-size: 14px;">${initial}</div>
                        <div>
                            <strong style="color: #0f172a;">${t.name}</strong>
                        </div>
                    </div>
                </td>
                <td>
                    <span style="color: #f59e0b; font-weight: 600;">
                        <i class="fa-solid fa-star"></i> ${t.rating || 5.0}
                    </span>
                </td>
                <td style="max-width: 320px;">
                    <span style="font-style: italic; color: #475569; font-size: 13.5px;">"${t.comment}"</span>
                </td>
                <td>
                    <span style="color: #64748b; font-size: 13px;">${t.location || "India"}</span>
                </td>
                <td>
                    <button type="button" class="status-badge ${statusClass}" onclick="toggleTestimonialStatus('${t.id}', ${isPub})" title="Click to toggle publish status">
                        <i class="fa-solid ${statusIcon}"></i>
                        <span>${statusLabel}</span>
                    </button>
                </td>
                <td style="text-align: right;">
                    <div class="action-btn-group" style="justify-content: flex-end;">
                        <button type="button" class="action-icon-btn" onclick="openEditTestimonialModal('${t.id}')" title="Edit Testimonial">
                            <i class="fa-solid fa-pen"></i>
                        </button>
                        <button type="button" class="action-icon-btn delete" onclick="confirmDeleteTestimonial('${t.id}', '${t.name.replace(/'/g, "\\'")}')" title="Delete Testimonial">
                            <i class="fa-solid fa-trash-can"></i>
                        </button>
                    </div>
                </td>
            </tr>
        `;
    });

    tableBody.innerHTML = html;
}

// Toggle Testimonial Status
window.toggleTestimonialStatus = function (id, currentStatus) {
    const newStatus = !currentStatus;
    fetch(`${API_BASE_URL}/api/testimonials/${id}`, {
        method: "PUT",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ isPublished: newStatus })
    })
        .then((res) => res.json())
        .then((data) => {
            if (data.success) {
                showToast(
                    newStatus ? "Testimonial published to homepage!" : "Testimonial hidden from homepage.",
                    newStatus ? "success" : "info"
                );
                loadAdminTestimonials();
            } else {
                showToast(data.message || "Failed to update testimonial status", "error");
            }
        })
        .catch((err) => {
            showToast("Network error updating status", "error");
        });
};

// Delete Testimonial Confirmation
window.confirmDeleteTestimonial = function (id, name) {
    showConfirmDialog({
        title: "Delete Testimonial?",
        message: `Are you sure you want to delete feedback from "${name}"?`,
        confirmText: "Delete",
        cancelText: "Keep",
        type: "danger",
        onConfirm: function () {
            fetch(`${API_BASE_URL}/api/testimonials/${id}`, {
                method: "DELETE"
            })
                .then((res) => res.json())
                .then((data) => {
                    if (data.success) {
                        showToast("Testimonial deleted successfully.", "success");
                        loadAdminTestimonials();
                    } else {
                        showToast(data.message || "Could not delete testimonial", "error");
                    }
                })
                .catch((err) => {
                    showToast("Network error during delete", "error");
                });
        }
    });
};

function setupTestimonialModalEvents() {
    const openAddBtn = document.getElementById("openAddTestimonialModalBtn");
    const closeBtn = document.getElementById("closeTestimonialModalBtn");
    const cancelBtn = document.getElementById("cancelTestimonialModalBtn");
    const modalOverlay = document.getElementById("testimonialModalOverlay");
    const form = document.getElementById("testimonialForm");

    if (openAddBtn) openAddBtn.addEventListener("click", openAddTestimonialModal);
    if (closeBtn) closeBtn.addEventListener("click", closeTestimonialModal);
    if (cancelBtn) cancelBtn.addEventListener("click", closeTestimonialModal);

    if (modalOverlay) {
        modalOverlay.addEventListener("click", function (e) {
            if (e.target === modalOverlay) closeTestimonialModal();
        });
    }

    if (form) {
        form.addEventListener("submit", function (e) {
            e.preventDefault();

            const formId = document.getElementById("testimonialFormId").value;
            const name = document.getElementById("testimonialFormName").value.trim();
            const rating = parseFloat(document.getElementById("testimonialFormRating").value) || 5.0;
            const location = document.getElementById("testimonialFormLocation").value.trim();
            const comment = document.getElementById("testimonialFormComment").value.trim();
            const isPublished = document.getElementById("testimonialFormPublished").checked;

            const payload = {
                name,
                rating,
                location,
                comment,
                isPublished
            };

            const isEdit = Boolean(formId);
            const url = isEdit ? `${API_BASE_URL}/api/testimonials/${formId}` : `${API_BASE_URL}/api/testimonials`;
            const method = isEdit ? "PUT" : "POST";

            fetch(url, {
                method: method,
                headers: { "Content-Type": "application/json" },
                body: JSON.stringify(payload)
            })
                .then((res) => res.json())
                .then((data) => {
                    if (data.success) {
                        showToast(
                            isEdit ? "Testimonial updated!" : "Testimonial posted successfully!",
                            "success"
                        );
                        closeTestimonialModal();
                        loadAdminTestimonials();
                    } else {
                        showToast(data.message || "Failed to save testimonial", "error");
                    }
                })
                .catch((err) => {
                    showToast("Network error while saving testimonial", "error");
                });
        });
    }
}

window.openAddTestimonialModal = function () {
    const titleEl = document.getElementById("testimonialModalTitle");
    const formIdEl = document.getElementById("testimonialFormId");
    const form = document.getElementById("testimonialForm");

    if (titleEl) titleEl.textContent = "Add Customer Testimonial";
    if (formIdEl) formIdEl.value = "";
    if (form) form.reset();

    const isPubEl = document.getElementById("testimonialFormPublished");
    if (isPubEl) isPubEl.checked = true;

    const overlay = document.getElementById("testimonialModalOverlay");
    if (overlay) overlay.classList.add("active");
};

window.openEditTestimonialModal = function (id) {
    const t = allAdminTestimonials.find((item) => item.id === id);
    if (!t) return;

    const titleEl = document.getElementById("testimonialModalTitle");
    const formIdEl = document.getElementById("testimonialFormId");

    if (titleEl) titleEl.textContent = `Edit Testimonial (${t.name})`;
    if (formIdEl) formIdEl.value = t.id;

    document.getElementById("testimonialFormName").value = t.name || "";
    document.getElementById("testimonialFormRating").value = t.rating || 5.0;
    document.getElementById("testimonialFormLocation").value = t.location || "";
    document.getElementById("testimonialFormComment").value = t.comment || "";
    document.getElementById("testimonialFormPublished").checked = Boolean(t.isPublished);

    const overlay = document.getElementById("testimonialModalOverlay");
    if (overlay) overlay.classList.add("active");
};

function closeTestimonialModal() {
    const overlay = document.getElementById("testimonialModalOverlay");
    if (overlay) overlay.classList.remove("active");
}

/* =====================================================
   CUSTOMER DIRECTORY
   ===================================================== */
let allAdminCustomers = [];

function loadAdminCustomers() {
    const tableBody = document.getElementById("adminCustomersTableBody");
    if (!tableBody) return;

    fetch(`${API_BASE_URL}/api/admin/users`, { headers: getAdminAuthHeaders() })
        .then((res) => res.json())
        .then((data) => {
            if (data.success) {
                allAdminCustomers = data.users || [];
                renderAdminCustomersTable(allAdminCustomers);
            }
        })
        .catch((err) => {
            console.error("Error loading users:", err);
            tableBody.innerHTML = `
                <tr>
                    <td colspan="6" style="text-align: center; padding: 30px; color: #dc2626;">
                        Failed to load user directory.
                    </td>
                </tr>
            `;
        });
}

function renderAdminCustomersTable(users) {
    const tableBody = document.getElementById("adminCustomersTableBody");
    if (!tableBody) return;

    if (!users || users.length === 0) {
        tableBody.innerHTML = `
            <tr>
                <td colspan="6" style="text-align: center; padding: 40px; color: #64748b;">
                    No registered customers found.
                </td>
            </tr>
        `;
        return;
    }

    const currentUser = typeof getCurrentUser === "function" ? getCurrentUser() : null;

    let html = "";
    users.forEach((u) => {
        const isAdmin = u.role === "admin";
        const isSelf = currentUser && currentUser.email && currentUser.email.toLowerCase() === (u.email || "").toLowerCase();
        const joinDate = u.createdAt ? new Date(u.createdAt).toLocaleDateString("en-IN") : "N/A";

        html += `
            <tr>
                <td>
                    <strong style="color: #0f172a;">${u.name}</strong>
                    ${isSelf ? '<span style="font-size: 11px; background: #e9f5e8; color: #2f7d32; padding: 2px 7px; border-radius: 10px; margin-left: 6px; font-weight: 600;">You</span>' : ''}
                </td>
                <td>
                    <span style="color: #475569;">${u.email}</span>
                </td>
                <td>
                    <span style="color: #64748b;">${u.phone || "—"}</span>
                </td>
                <td>
                    <select 
                        class="admin-role-select ${isAdmin ? 'role-admin' : 'role-customer'}" 
                        onchange="changeUserRole('${u.email}', this.value, '${(u.name || '').replace(/'/g, "\\'")}', this)"
                        title="Click to edit user role"
                    >
                        <option value="customer" ${!isAdmin ? 'selected' : ''}>Customer</option>
                        <option value="admin" ${isAdmin ? 'selected' : ''}>Admin</option>
                    </select>
                </td>
                <td style="max-width: 240px; color: #64748b; font-size: 13px;">
                    ${u.address || "—"}
                </td>
                <td>
                    <span style="color: #64748b; font-size: 13px;">${joinDate}</span>
                </td>
            </tr>
        `;
    });

    tableBody.innerHTML = html;
}

// Change User Role Handler
window.changeUserRole = function (email, newRole, userName, selectEl) {
    const currentUser = typeof getCurrentUser === "function" ? getCurrentUser() : null;
    const isSelf = currentUser && currentUser.email && currentUser.email.toLowerCase() === (email || "").toLowerCase();

    // Warning if current logged-in admin is demoting themselves
    if (isSelf && newRole !== "admin") {
        const confirmed = confirm(
            `Warning: You are changing your own account role from Admin to Customer.\n\nYou will lose access to the Admin Dashboard immediately. Are you sure you want to proceed?`
        );
        if (!confirmed) {
            if (selectEl) selectEl.value = "admin";
            return;
        }
    }

    // Call Backend API
    fetch(`${API_BASE_URL}/api/admin/users/${encodeURIComponent(email)}/role`, {
        method: "PUT",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ role: newRole })
    })
        .then((res) => res.json())
        .then((data) => {
            if (data.success) {
                showToast(`Role for ${userName || email} updated to ${newRole.toUpperCase()}!`, "success");

                // If user demoted their own account, logout and redirect
                if (isSelf && newRole !== "admin") {
                    setTimeout(() => {
                        logoutUser();
                    }, 1200);
                    return;
                }

                // Refresh user list and admin stats
                loadAdminCustomers();
                loadAdminStats();
            } else {
                showToast(data.message || "Failed to update user role.", "error");
                loadAdminCustomers(); // Revert select UI
            }
        })
        .catch((err) => {
            console.error("Error updating user role:", err);
            showToast("Network error while updating user role.", "error");
            loadAdminCustomers();
        });
};


/* =====================================================
   SEARCH & FILTERS
   ===================================================== */
function setupSearchFilters() {
    // Plant search
    const plantSearch = document.getElementById("plantSearchInput");
    if (plantSearch) {
        plantSearch.addEventListener("input", function (e) {
            const query = e.target.value.toLowerCase().trim();
            const filtered = allAdminPlants.filter((p) =>
                (p.name && p.name.toLowerCase().includes(query)) ||
                (p.category && p.category.toLowerCase().includes(query))
            );
            renderAdminPlantsTable(filtered);
        });
    }

    // Plant Category Filter dropdown
    const catFilterWrap = document.getElementById("plantCategoryFilterWrap");
    if (catFilterWrap) {
        catFilterWrap.addEventListener("customDropdownChange", function (e) {
            const val = (e.detail && e.detail.value) ? e.detail.value.toLowerCase() : "all";
            if (val === "all") {
                renderAdminPlantsTable(allAdminPlants);
            } else {
                const filtered = allAdminPlants.filter((p) =>
                    p.category && p.category.toLowerCase().includes(val)
                );
                renderAdminPlantsTable(filtered);
            }
        });
    }

    // Testimonial search
    const testSearch = document.getElementById("testimonialSearchInput");
    if (testSearch) {
        testSearch.addEventListener("input", function (e) {
            const query = e.target.value.toLowerCase().trim();
            const filtered = allAdminTestimonials.filter((t) =>
                (t.name && t.name.toLowerCase().includes(query)) ||
                (t.comment && t.comment.toLowerCase().includes(query)) ||
                (t.location && t.location.toLowerCase().includes(query))
            );
            renderAdminTestimonialsTable(filtered);
        });
    }

    // Customer search
    const custSearch = document.getElementById("customerSearchInput");
    if (custSearch) {
        custSearch.addEventListener("input", function (e) {
            const query = e.target.value.toLowerCase().trim();
            const filtered = allAdminCustomers.filter((u) =>
                (u.name && u.name.toLowerCase().includes(query)) ||
                (u.email && u.email.toLowerCase().includes(query))
            );
            renderAdminCustomersTable(filtered);
        });
    }
}

/* =====================================================
   ADMIN UI HELPERS (Dropdowns, Toasts, Confirm Dialogs)
   ===================================================== */

function initCustomDropdowns() {
    document.querySelectorAll(".custom-dropdown-wrap").forEach(function (wrap) {
        const btn = wrap.querySelector(".custom-dropdown-btn");
        const menu = wrap.querySelector(".custom-dropdown-menu");
        const selectedText = wrap.querySelector(".selected-text");
        if (!btn || !menu) return;

        btn.onclick = function (e) {
            e.stopPropagation();
            const isOpen = wrap.classList.contains("active");
            document.querySelectorAll(".custom-dropdown-wrap.active").forEach((w) => {
                if (w !== wrap) w.classList.remove("active");
            });
            wrap.classList.toggle("active", !isOpen);
        };

        wrap.querySelectorAll(".custom-dropdown-opt").forEach(function (opt) {
            opt.onclick = function (e) {
                e.stopPropagation();
                wrap.querySelectorAll(".custom-dropdown-opt").forEach((o) => o.classList.remove("active"));
                opt.classList.add("active");
                const val = opt.getAttribute("data-value") || opt.textContent.trim();
                const text = opt.textContent.trim();
                if (selectedText) selectedText.textContent = text;
                wrap.classList.remove("active");
                wrap.dispatchEvent(new CustomEvent("customDropdownChange", { detail: { value: val, text: text } }));
            };
        });
    });
}

document.addEventListener("click", function () {
    document.querySelectorAll(".custom-dropdown-wrap.active").forEach((w) => w.classList.remove("active"));
});

function showToast(message, type = "info") {
    let container = document.getElementById("adminToastContainer");
    if (!container) {
        container = document.createElement("div");
        container.id = "adminToastContainer";
        container.className = "admin-toast-container";
        document.body.appendChild(container);
    }

    const toast = document.createElement("div");
    toast.className = `admin-toast ${type || "info"}`;

    const iconMap = {
        success: "fa-circle-check",
        error: "fa-circle-exclamation",
        warning: "fa-triangle-exclamation",
        info: "fa-circle-info"
    };
    const icon = iconMap[type] || "fa-circle-info";

    toast.innerHTML = `
        <i class="fa-solid ${icon}"></i>
        <div class="admin-toast-text">${message}</div>
    `;

    container.appendChild(toast);

    requestAnimationFrame(() => {
        toast.classList.add("show");
    });

    setTimeout(() => {
        toast.classList.remove("show");
        setTimeout(() => toast.remove(), 300);
    }, 3500);
}

function showConfirmDialog(options) {
    const {
        title = "Confirm Action",
        message = "Are you sure you want to proceed?",
        confirmText = "Confirm",
        cancelText = "Cancel",
        type = "danger",
        onConfirm,
        onCancel
    } = options || {};

    const existing = document.getElementById("adminConfirmOverlay");
    if (existing) existing.remove();

    const overlay = document.createElement("div");
    overlay.id = "adminConfirmOverlay";
    overlay.className = "admin-modal-overlay active";

    overlay.innerHTML = `
        <div class="admin-modal-box" style="max-width: 440px;">
            <div class="admin-modal-header">
                <h3 style="color: ${type === 'danger' ? '#dc2626' : '#234d20'}; font-size: 18px;">${title}</h3>
                <button type="button" class="admin-modal-close" id="adminConfirmCloseBtn">
                    <i class="fa-solid fa-xmark"></i>
                </button>
            </div>
            <div class="admin-modal-body">
                <p style="color: #475569; font-size: 14px; line-height: 1.6; margin: 0;">${message}</p>
            </div>
            <div class="admin-modal-footer">
                <button type="button" class="admin-btn" id="adminConfirmCancelBtn" style="background: #e2e8f0; color: #475569;">
                    ${cancelText}
                </button>
                <button type="button" class="admin-btn" id="adminConfirmOkBtn" style="background: ${type === 'danger' ? '#dc2626' : '#2f7d32'}; color: #ffffff;">
                    ${confirmText}
                </button>
            </div>
        </div>
    `;

    document.body.appendChild(overlay);

    const closeDialog = () => {
        overlay.classList.remove("active");
        setTimeout(() => overlay.remove(), 200);
    };

    document.getElementById("adminConfirmCloseBtn").onclick = () => {
        closeDialog();
        if (typeof onCancel === "function") onCancel();
    };

    document.getElementById("adminConfirmCancelBtn").onclick = () => {
        closeDialog();
        if (typeof onCancel === "function") onCancel();
    };

    document.getElementById("adminConfirmOkBtn").onclick = () => {
        closeDialog();
        if (typeof onConfirm === "function") onConfirm();
    };

    overlay.onclick = (e) => {
        if (e.target === overlay) {
            closeDialog();
            if (typeof onCancel === "function") onCancel();
        }
    };
}

/* =====================================================
   HOMEPAGE ANNOUNCEMENT / NEWS TICKER CONTROLLER
   ===================================================== */
let cachedAnnouncement = { text: "", isEnabled: false };

function loadAdminAnnouncement() {
    const enabledInput = document.getElementById("adminAnnEnabled");
    const textInput = document.getElementById("adminAnnText");
    if (!enabledInput || !textInput) return;

    fetch(`${API_BASE_URL}/api/announcement`, { headers: getAdminAuthHeaders() })
        .then(function (res) {
            return res.json();
        })
        .then(function (data) {
            if (data.success && data.announcement) {
                cachedAnnouncement = data.announcement;
                enabledInput.checked = Boolean(data.announcement.isEnabled);
                textInput.value = data.announcement.text || "";
                updateAdminAnnPreview();
            }
        })
        .catch(function (err) {
            console.error("Error loading announcement settings:", err);
        });
}

function updateAdminAnnPreview() {
    const enabledInput = document.getElementById("adminAnnEnabled");
    const textInput = document.getElementById("adminAnnText");
    const toggleLabel = document.getElementById("adminAnnToggleLabel");
    const charCount = document.getElementById("adminAnnCharCount");
    const statusBadge = document.getElementById("adminAnnStatusBadge");
    const tickerPreview = document.getElementById("adminAnnPreviewTicker");
    const hiddenNotice = document.getElementById("adminAnnPreviewHiddenNotice");
    const trackEl = document.getElementById("adminAnnPreviewTrack");

    if (!enabledInput || !textInput) return;

    const isEnabled = enabledInput.checked;
    const text = textInput.value.trim();

    // Update toggle text and char count
    if (toggleLabel) {
        toggleLabel.textContent = isEnabled ? "Enabled" : "Disabled";
    }
    if (charCount) {
        charCount.textContent = `${textInput.value.length} characters`;
    }

    // Determine live status
    if (isEnabled && text.length > 0) {
        if (statusBadge) {
            statusBadge.className = "status-badge published";
            statusBadge.textContent = "Active (Visible)";
        }
        if (tickerPreview) tickerPreview.style.display = "flex";
        if (hiddenNotice) hiddenNotice.style.display = "none";

        if (trackEl) {
            trackEl.innerHTML = "";
            const repetitions = 6;
            for (let i = 0; i < repetitions; i++) {
                const item = document.createElement("div");
                item.className = "announcement-item";

                const dot = document.createElement("span");
                dot.className = "announcement-dot";
                dot.setAttribute("aria-hidden", "true");

                const span = document.createElement("span");
                span.className = "announcement-text";
                span.textContent = text;

                item.appendChild(dot);
                item.appendChild(span);
                trackEl.appendChild(item);
            }
        }
    } else {
        if (statusBadge) {
            statusBadge.className = "status-badge draft";
            statusBadge.textContent = isEnabled ? "Empty (Hidden)" : "Disabled (Hidden)";
        }
        if (tickerPreview) tickerPreview.style.display = "none";
        if (hiddenNotice) {
            hiddenNotice.style.display = "block";
            hiddenNotice.innerHTML = `<i class="fa-solid fa-eye-slash" style="margin-right: 6px;"></i> Announcement bar is ${
                !isEnabled ? "disabled" : "empty"
            } (Hidden from live website)`;
        }
    }
}

function setupAnnouncementEvents() {
    const form = document.getElementById("adminAnnouncementForm");
    const enabledInput = document.getElementById("adminAnnEnabled");
    const textInput = document.getElementById("adminAnnText");
    const resetBtn = document.getElementById("adminAnnResetBtn");
    const saveBtn = document.getElementById("adminAnnSaveBtn");

    if (!form || !enabledInput || !textInput) return;

    // Real-time typing and toggling synchronization with live preview
    textInput.addEventListener("input", updateAdminAnnPreview);
    enabledInput.addEventListener("change", updateAdminAnnPreview);

    // Reset button
    if (resetBtn) {
        resetBtn.addEventListener("click", function () {
            enabledInput.checked = Boolean(cachedAnnouncement.isEnabled);
            textInput.value = cachedAnnouncement.text || "";
            updateAdminAnnPreview();
            showToast("Announcement form reset to saved state", "info");
        });
    }

    // Form submission
    form.addEventListener("submit", function (e) {
        e.preventDefault();

        const newIsEnabled = enabledInput.checked;
        const newText = textInput.value.trim();

        if (newIsEnabled && newText.length === 0) {
            showToast("Warning: Announcement is enabled but content is empty. It will remain hidden on the website.", "warning");
        }

        if (saveBtn) {
            saveBtn.disabled = true;
            saveBtn.innerHTML = '<i class="fa-solid fa-spinner fa-spin"></i> <span>Saving...</span>';
        }

        fetch(`${API_BASE_URL}/api/announcement`, {
            method: "PUT",
            headers: {
                "Content-Type": "application/json"
            },
            body: JSON.stringify({
                text: newText,
                isEnabled: newIsEnabled
            })
        })
            .then(function (res) {
                return res.json();
            })
            .then(function (data) {
                if (data.success && data.announcement) {
                    cachedAnnouncement = data.announcement;
                    enabledInput.checked = Boolean(data.announcement.isEnabled);
                    textInput.value = data.announcement.text || "";
                    updateAdminAnnPreview();
                    showToast("Announcement updated successfully!", "success");
                } else {
                    showToast(data.message || "Failed to update announcement", "error");
                }
            })
            .catch(function (err) {
                console.error("Error saving announcement:", err);
                showToast("Network error saving announcement", "error");
            })
            .finally(function () {
                if (saveBtn) {
                    saveBtn.disabled = false;
                    saveBtn.innerHTML = '<i class="fa-solid fa-floppy-disk"></i> <span>Save Announcement</span>';
                }
            });
    });
}

/* =====================================================
   NOTIFICATIONS & OFFERS MANAGEMENT (CRUD)
   ===================================================== */
let allAdminNotifications = [];
let selectedNotifPlantId = "";
let selectedNotifPage = "plants";

function populateAdminPlantDropdown(selectedId = "") {
    const listEl = document.getElementById("notifPlantDropdownList");
    const btn = document.getElementById("notifTargetPlantBtn");
    if (!listEl) return;

    if (!allAdminPlants || allAdminPlants.length === 0) {
        listEl.innerHTML = '<div style="padding: 12px; color: #94a3b8; font-size: 13px;">No plants found in catalog</div>';
        if (btn) {
            const textSpan = btn.querySelector(".selected-text");
            if (textSpan) textSpan.textContent = "No plants available";
        }
        return;
    }

    listEl.innerHTML = "";

    const activeId = selectedId || (allAdminPlants[0] ? allAdminPlants[0].id : "");
    selectedNotifPlantId = activeId;

    allAdminPlants.forEach((plant) => {
        const isMatch = String(plant.id) === String(activeId);
        const opt = document.createElement("div");
        opt.className = `custom-dropdown-opt ${isMatch ? "active" : ""}`;
        opt.setAttribute("data-value", plant.id);
        opt.style.display = "flex";
        opt.style.alignItems = "center";
        opt.style.gap = "10px";
        opt.style.padding = "8px 12px";

        const imgSrc = resolveAdminImgSrc(plant.image);
        opt.innerHTML = `
            <img src="${imgSrc}" alt="${plant.name}" style="width: 32px; height: 32px; border-radius: 6px; object-fit: cover; border: 1px solid #e2e8f0; flex-shrink: 0;" onerror="this.src='../images/logo/logo-greenleaf.png'">
            <div style="flex: 1; min-width: 0;">
                <strong style="display: block; font-size: 13.5px; color: #0f172a; white-space: nowrap; overflow: hidden; text-overflow: ellipsis;">${plant.name}</strong>
                <span style="font-size: 11.5px; color: #64748b;">${plant.category || 'Indoor'} • ₹${plant.price}</span>
            </div>
        `;

        opt.addEventListener("click", function (e) {
            e.stopPropagation();
            selectedNotifPlantId = plant.id;
            const allOpts = listEl.querySelectorAll(".custom-dropdown-opt");
            allOpts.forEach((o) => o.classList.remove("active"));
            opt.classList.add("active");

            if (btn) {
                const textSpan = btn.querySelector(".selected-text");
                if (textSpan) {
                    textSpan.innerHTML = `
                        <div style="display: flex; align-items: center; gap: 8px;">
                            <img src="${imgSrc}" style="width: 24px; height: 24px; border-radius: 4px; object-fit: cover;">
                            <span>${plant.name} (₹${plant.price})</span>
                        </div>
                    `;
                }
            }

            const menu = btn ? btn.nextElementSibling : null;
            if (menu) menu.classList.remove("open");

            // Auto-fill title if empty or default
            const titleInput = document.getElementById("notifFormTitle");
            const discountInput = document.getElementById("notifOfferDiscount");
            if (titleInput && (!titleInput.value || titleInput.value.includes("Offer"))) {
                const discount = discountInput ? discountInput.value : "50% OFF";
                titleInput.value = `${plant.name} Special – ${discount}`;
            }
        });

        if (isMatch && btn) {
            const textSpan = btn.querySelector(".selected-text");
            if (textSpan) {
                textSpan.innerHTML = `
                    <div style="display: flex; align-items: center; gap: 8px;">
                        <img src="${imgSrc}" style="width: 24px; height: 24px; border-radius: 4px; object-fit: cover;">
                        <span>${plant.name} (₹${plant.price})</span>
                    </div>
                `;
            }
        }

        listEl.appendChild(opt);
    });
}

function setNotificationDestinationType(type) {
    const isPlant = type === "plant";
    const pageRadio = document.querySelector('input[name="destinationType"][value="page"]');
    const plantRadio = document.querySelector('input[name="destinationType"][value="plant"]');
    const pageOptWrap = document.getElementById("destTypePageOption");
    const plantOptWrap = document.getElementById("destTypePlantOption");
    const targetPageGroup = document.getElementById("targetPageGroup");
    const targetPlantGroup = document.getElementById("targetPlantGroup");
    const badgeInput = document.getElementById("notifOfferBadge");
    const discountInput = document.getElementById("notifOfferDiscount");

    if (pageRadio) pageRadio.checked = !isPlant;
    if (plantRadio) plantRadio.checked = isPlant;

    if (pageOptWrap) {
        pageOptWrap.style.borderColor = !isPlant ? "#2f7d32" : "#cbd5e1";
        pageOptWrap.style.background = !isPlant ? "#e9f5e8" : "#ffffff";
    }
    if (plantOptWrap) {
        plantOptWrap.style.borderColor = isPlant ? "#2f7d32" : "#cbd5e1";
        plantOptWrap.style.background = isPlant ? "#e9f5e8" : "#ffffff";
    }

    if (targetPageGroup) targetPageGroup.style.display = !isPlant ? "block" : "none";
    if (targetPlantGroup) targetPlantGroup.style.display = isPlant ? "block" : "none";

    if (badgeInput && (!badgeInput.value || badgeInput.value === "NEW OFFER" || badgeInput.value === "WEEKEND SALE")) {
        badgeInput.value = isPlant ? "NEW OFFER" : "WEEKEND SALE";
    }
    if (discountInput && (!discountInput.value || discountInput.value === "50% OFF" || discountInput.value === "20% OFF")) {
        discountInput.value = isPlant ? "50% OFF" : "20% OFF";
    }
}

function loadAdminNotifications() {
    const tableBody = document.getElementById("adminNotificationsTableBody");
    if (!tableBody) return;

    fetch(`${API_BASE_URL}/api/notifications?all=true`, { headers: getAdminAuthHeaders() })
        .then((res) => res.json())
        .then((data) => {
            if (data.success) {
                allAdminNotifications = data.notifications || [];
                renderAdminNotificationsTable(allAdminNotifications);
                loadAdminStats();
            }
        })
        .catch((err) => {
            console.error("Error loading notifications:", err);
            tableBody.innerHTML = `
                <tr>
                    <td colspan="6" style="text-align: center; padding: 30px; color: #dc2626;">
                        Failed to load store notifications. Make sure backend is running.
                    </td>
                </tr>
            `;
        });
}

function formatNotificationDate(dateStr) {
    if (!dateStr) return "Just now";
    try {
        const d = new Date(dateStr);
        return d.toLocaleDateString("en-US", {
            day: "numeric",
            month: "short",
            year: "numeric"
        }) + " at " + d.toLocaleTimeString("en-US", {
            hour: "2-digit",
            minute: "2-digit"
        });
    } catch (e) {
        return dateStr;
    }
}

function renderAdminNotificationsTable(notifications) {
    const tableBody = document.getElementById("adminNotificationsTableBody");
    if (!tableBody) return;

    if (!notifications || notifications.length === 0) {
        tableBody.innerHTML = `
            <tr>
                <td colspan="6" style="text-align: center; padding: 50px 20px;">
                    <div style="font-size: 36px; color: #cbd5e1; margin-bottom: 12px;"><i class="fa-solid fa-bell"></i></div>
                    <strong style="color: #475569; font-size: 16px; display: block; margin-bottom: 6px;">No notifications found</strong>
                    <p style="color: #94a3b8; font-size: 13.5px; margin-bottom: 18px;">Click "Create Notification" above to broadcast a store update or plant offer to customers.</p>
                    <button type="button" class="admin-btn admin-btn-primary" onclick="openAddNotificationModal()">
                        <i class="fa-solid fa-plus"></i> Create First Notification
                    </button>
                </td>
            </tr>
        `;
        return;
    }

    tableBody.innerHTML = notifications
        .map((notif) => {
            const isPub = Boolean(notif.isPublished);
            const statusClass = isPub ? "published" : "draft";
            const statusText = isPub ? "Active (Live)" : "Draft (Hidden)";

            // Destination badge
            let destHtml = "";
            if (notif.destinationType === "plant") {
                const matchedPlant = allAdminPlants.find((p) => String(p.id) === String(notif.targetPlantId));
                const pName = matchedPlant ? matchedPlant.name : (notif.targetPlantId || "Plant Product");
                const pImg = matchedPlant ? resolveAdminImgSrc(matchedPlant.image) : "../images/logo/logo-greenleaf.png";
                destHtml = `
                    <div style="display: inline-flex; align-items: center; gap: 8px; background: #e9f5e8; border: 1px solid #cce7c9; padding: 4px 10px; border-radius: 8px;">
                        <img src="${pImg}" style="width: 22px; height: 22px; border-radius: 4px; object-fit: cover;">
                        <span style="font-weight: 700; color: #2f7d32; font-size: 12.5px;">${pName}</span>
                    </div>
                `;
            } else {
                const pageName = (notif.targetPage || "plants").toUpperCase();
                destHtml = `
                    <span style="background: #eff6ff; color: #1e40af; border: 1px solid #bfdbfe; padding: 4px 10px; border-radius: 8px; font-size: 12px; font-weight: 700; display: inline-flex; align-items: center; gap: 5px;">
                        <i class="fa-solid fa-globe"></i> ${pageName} PAGE
                    </span>
                `;
            }

            // Offer pill
            const offerTag = notif.offerBadge || "NEW OFFER";
            const offerDisc = notif.offerDiscount || "";
            const offerPill = `
                <span style="background: #fef3c7; color: #b45309; border: 1px solid #fde68a; padding: 3px 8px; border-radius: 6px; font-size: 11.5px; font-weight: 700; display: inline-flex; align-items: center; gap: 4px; margin-bottom: 4px;">
                    <i class="fa-solid fa-bolt" style="font-size: 10px;"></i> ${offerTag}${offerDisc ? ` • ${offerDisc}` : ''}
                </span>
            `;

            const linkDisplay = notif.link
                ? `<a href="../${notif.link.replace(/^\//, '')}" target="_blank" style="color: #2f7d32; font-weight: 600; font-size: 12.5px; text-decoration: underline; display: inline-flex; align-items: center; gap: 4px;"><span>${notif.link}</span> <i class="fa-solid fa-arrow-up-right-from-square" style="font-size: 10px;"></i></a>`
                : '<span style="color: #94a3b8; font-size: 12.5px;">None</span>';

            return `
            <tr>
                <td>
                    <div style="margin-bottom: 3px;">${offerPill}</div>
                    <div style="font-weight: 700; color: #0f172a; font-size: 14.5px; margin-bottom: 2px;">
                        ${notif.title}
                    </div>
                    <div style="color: #64748b; font-size: 12.5px; line-height: 1.4; max-width: 320px;">
                        ${notif.message || '<span style="font-style: italic; color: #94a3b8;">No message description</span>'}
                    </div>
                </td>
                <td>${destHtml}</td>
                <td>${linkDisplay}</td>
                <td>
                    <span style="font-size: 12.5px; color: #475569; font-weight: 500;">
                        ${formatNotificationDate(notif.createdAt)}
                    </span>
                </td>
                <td>
                    <button type="button" class="status-badge ${statusClass}" onclick="toggleNotificationStatus('${notif.id}')" title="Click to toggle Active / Draft">
                        <i class="fa-solid ${isPub ? 'fa-check' : 'fa-eye-slash'}"></i>
                        <span>${statusText}</span>
                    </button>
                </td>
                <td>
                    <div class="action-btn-group">
                        <button type="button" class="action-icon-btn" onclick="openEditNotificationModal('${notif.id}')" title="Edit Offer & Notification">
                            <i class="fa-solid fa-pen-to-square"></i>
                        </button>
                        <button type="button" class="action-icon-btn delete" onclick="confirmDeleteNotification('${notif.id}')" title="Delete Offer & Notification">
                            <i class="fa-solid fa-trash"></i>
                        </button>
                    </div>
                </td>
            </tr>
        `;
        })
        .join("");
}

window.openAddNotificationModal = function () {
    const titleEl = document.getElementById("notificationModalTitle");
    const formIdEl = document.getElementById("notificationFormId");

    if (titleEl) titleEl.textContent = "Create Store Offer & Notification";
    if (formIdEl) formIdEl.value = "";

    document.getElementById("notifFormTitle").value = "";
    document.getElementById("notifFormMessage").value = "";
    document.getElementById("notifOfferBadge").value = "NEW OFFER";
    document.getElementById("notifOfferDiscount").value = "50% OFF";
    document.getElementById("notifFormPublished").checked = true;

    // Reset Destination Type to Page
    setNotificationDestinationType("page");

    // Reset Page selection
    selectedNotifPage = "plants";
    const pageBtn = document.getElementById("notifTargetPageBtn");
    if (pageBtn) {
        const textSpan = pageBtn.querySelector(".selected-text");
        if (textSpan) textSpan.textContent = "Plants Catalog (plants.html)";
    }
    const pageOpts = document.querySelectorAll("#notifTargetPageWrap .custom-dropdown-opt");
    pageOpts.forEach((opt) => {
        opt.classList.toggle("active", opt.getAttribute("data-value") === "plants");
    });

    // Populate Plant selection
    populateAdminPlantDropdown();

    const overlay = document.getElementById("notificationModalOverlay");
    if (overlay) overlay.classList.add("active");
};

window.openEditNotificationModal = function (id) {
    const notif = allAdminNotifications.find((n) => n.id === id);
    if (!notif) {
        showToast("Notification not found", "error");
        return;
    }

    const titleEl = document.getElementById("notificationModalTitle");
    const formIdEl = document.getElementById("notificationFormId");

    if (titleEl) titleEl.textContent = `Edit Offer & Notification: ${notif.title}`;
    if (formIdEl) formIdEl.value = notif.id;

    document.getElementById("notifFormTitle").value = notif.title || "";
    document.getElementById("notifFormMessage").value = notif.message || "";
    document.getElementById("notifOfferBadge").value = notif.offerBadge || (notif.destinationType === "plant" ? "NEW OFFER" : "WEEKEND SALE");
    document.getElementById("notifOfferDiscount").value = notif.offerDiscount || "";
    document.getElementById("notifFormPublished").checked = Boolean(notif.isPublished);

    // Set destination type
    const destType = notif.destinationType || (notif.targetPlantId ? "plant" : "page");
    setNotificationDestinationType(destType);

    if (destType === "plant") {
        populateAdminPlantDropdown(notif.targetPlantId);
    } else {
        const pageKey = notif.targetPage || "plants";
        selectedNotifPage = pageKey;
        const pageBtn = document.getElementById("notifTargetPageBtn");
        const pageOpts = document.querySelectorAll("#notifTargetPageWrap .custom-dropdown-opt");
        pageOpts.forEach((opt) => {
            const isMatch = opt.getAttribute("data-value") === pageKey;
            opt.classList.toggle("active", isMatch);
            if (isMatch && pageBtn) {
                const textSpan = pageBtn.querySelector(".selected-text");
                if (textSpan) textSpan.textContent = opt.textContent;
            }
        });
        populateAdminPlantDropdown();
    }

    const overlay = document.getElementById("notificationModalOverlay");
    if (overlay) overlay.classList.add("active");
};

function closeNotificationModal() {
    const overlay = document.getElementById("notificationModalOverlay");
    if (overlay) overlay.classList.remove("active");
}

window.toggleNotificationStatus = function (id) {
    const notif = allAdminNotifications.find((n) => n.id === id);
    if (!notif) return;

    const newStatus = !notif.isPublished;

    fetch(`${API_BASE_URL}/api/notifications/${id}`, {
        method: "PUT",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ isPublished: newStatus })
    })
        .then((res) => res.json())
        .then((data) => {
            if (data.success) {
                showToast(`Offer ${newStatus ? "activated & live" : "hidden (draft)"} successfully!`, "success");
                loadAdminNotifications();
            } else {
                showToast(data.message || "Failed to update status", "error");
            }
        })
        .catch((err) => {
            console.error("Error toggling notification status:", err);
            showToast("Network error updating status", "error");
        });
};

window.confirmDeleteNotification = function (id) {
    const notif = allAdminNotifications.find((n) => n.id === id);
    const title = notif ? notif.title : "this notification";

    showAdminConfirmDialog({
        title: "Delete Offer & Notification?",
        message: `Are you sure you want to permanently delete "${title}"? Any linked offer badges on the product detail page or store pages will also be removed immediately.`,
        confirmText: "Delete Offer",
        cancelText: "Keep Offer",
        type: "danger",
        onConfirm: () => {
            fetch(`${API_BASE_URL}/api/notifications/${id}`, {
                method: "DELETE"
            })
                .then((res) => res.json())
                .then((data) => {
                    if (data.success) {
                        showToast("Offer & notification deleted successfully", "success");
                        loadAdminNotifications();
                    } else {
                        showToast(data.message || "Failed to delete notification", "error");
                    }
                })
                .catch((err) => {
                    console.error("Error deleting notification:", err);
                    showToast("Network error deleting notification", "error");
                });
        }
    });
};

function setupNotificationModalEvents() {
    const openBtn = document.getElementById("openAddNotificationBtn");
    const closeBtn = document.getElementById("closeNotificationModalBtn");
    const cancelBtn = document.getElementById("cancelNotificationModalBtn");
    const overlay = document.getElementById("notificationModalOverlay");
    const form = document.getElementById("notificationForm");
    const searchInput = document.getElementById("notifSearchInput");

    if (openBtn) openBtn.addEventListener("click", openAddNotificationModal);
    if (closeBtn) closeBtn.addEventListener("click", closeNotificationModal);
    if (cancelBtn) cancelBtn.addEventListener("click", closeNotificationModal);

    if (overlay) {
        overlay.addEventListener("click", (e) => {
            if (e.target === overlay) closeNotificationModal();
        });
    }

    // Destination Type Radio toggles
    const destPageOpt = document.getElementById("destTypePageOption");
    const destPlantOpt = document.getElementById("destTypePlantOption");

    if (destPageOpt) {
        destPageOpt.addEventListener("click", () => setNotificationDestinationType("page"));
    }
    if (destPlantOpt) {
        destPlantOpt.addEventListener("click", () => setNotificationDestinationType("plant"));
    }

    // Page selection dropdown
    const pageOpts = document.querySelectorAll("#notifTargetPageWrap .custom-dropdown-opt");
    pageOpts.forEach((opt) => {
        opt.addEventListener("click", function (e) {
            e.stopPropagation();
            selectedNotifPage = opt.getAttribute("data-value") || "plants";
            pageOpts.forEach((o) => o.classList.remove("active"));
            opt.classList.add("active");
            const btn = document.getElementById("notifTargetPageBtn");
            if (btn) {
                const textSpan = btn.querySelector(".selected-text");
                if (textSpan) textSpan.textContent = opt.textContent;
                const menu = btn.nextElementSibling;
                if (menu) menu.classList.remove("open");
            }
        });
    });

    // Search and filter handling
    if (searchInput) {
        searchInput.addEventListener("input", filterNotificationsTable);
    }

    const typeFilterOpts = document.querySelectorAll("#notifTypeFilterWrap .custom-dropdown-opt");
    typeFilterOpts.forEach((opt) => {
        opt.addEventListener("click", function () {
            filterNotificationsTable();
        });
    });

    // Form submit (Add or Update)
    if (form) {
        form.addEventListener("submit", function (e) {
            e.preventDefault();

            const formId = document.getElementById("notificationFormId").value;
            const title = document.getElementById("notifFormTitle").value.trim();
            const message = document.getElementById("notifFormMessage").value.trim();
            const offerBadge = document.getElementById("notifOfferBadge").value.trim();
            const offerDiscount = document.getElementById("notifOfferDiscount").value.trim();
            const isPublished = document.getElementById("notifFormPublished").checked;

            const destRadio = document.querySelector('input[name="destinationType"]:checked');
            const destinationType = destRadio ? destRadio.value : "page";

            if (!title) {
                showToast("Please provide a notification title", "error");
                return;
            }

            let targetPlantId = "";
            let targetPage = "";
            let link = "";

            if (destinationType === "plant") {
                targetPlantId = selectedNotifPlantId || (allAdminPlants[0] ? allAdminPlants[0].id : "");
                if (!targetPlantId) {
                    showToast("Please select a target plant product", "error");
                    return;
                }
                link = `pages/plant-detail.html?id=${encodeURIComponent(targetPlantId)}`;
            } else {
                targetPage = selectedNotifPage || "plants";
                link = `pages/${targetPage}.html`;
            }

            const payload = {
                title,
                message,
                destinationType,
                targetPlantId,
                targetPage,
                offerBadge,
                offerDiscount,
                link,
                isPublished
            };

            const url = formId ? `${API_BASE_URL}/api/notifications/${formId}` : `${API_BASE_URL}/api/notifications`;
            const method = formId ? "PUT" : "POST";

            const saveBtn = document.getElementById("saveNotificationBtn");
            if (saveBtn) {
                saveBtn.disabled = true;
                saveBtn.innerHTML = '<i class="fa-solid fa-spinner fa-spin"></i> Saving Offer...';
            }

            fetch(url, {
                method: method,
                headers: { "Content-Type": "application/json" },
                body: JSON.stringify(payload)
            })
                .then((res) => res.json())
                .then((data) => {
                    if (data.success) {
                        showToast(formId ? "Offer & notification updated successfully!" : "Offer created & published live!", "success");
                        closeNotificationModal();
                        loadAdminNotifications();
                    } else {
                        showToast(data.message || "Failed to save notification", "error");
                    }
                })
                .catch((err) => {
                    console.error("Error saving notification:", err);
                    showToast("Network error saving notification", "error");
                })
                .finally(() => {
                    if (saveBtn) {
                        saveBtn.disabled = false;
                        saveBtn.innerHTML = "Save Notification";
                    }
                });
        });
    }
}

function filterNotificationsTable() {
    const searchInput = document.getElementById("notifSearchInput");
    const query = searchInput ? searchInput.value.toLowerCase().trim() : "";

    let selectedType = "all";
    const activeTypeOpt = document.querySelector("#notifTypeFilterWrap .custom-dropdown-opt.active");
    if (activeTypeOpt) {
        selectedType = activeTypeOpt.getAttribute("data-value") || "all";
    }

    const filtered = allAdminNotifications.filter((n) => {
        const matchesQuery = !query ||
            (n.title && n.title.toLowerCase().includes(query)) ||
            (n.message && n.message.toLowerCase().includes(query)) ||
            (n.offerBadge && n.offerBadge.toLowerCase().includes(query)) ||
            (n.offerDiscount && n.offerDiscount.toLowerCase().includes(query));

        const matchesType = selectedType === "all" ||
            (n.type && n.type.toLowerCase() === selectedType.toLowerCase()) ||
            (n.destinationType && n.destinationType.toLowerCase() === selectedType.toLowerCase());

        return matchesQuery && matchesType;
    });

    renderAdminNotificationsTable(filtered);
}

/* =====================================================
   CUSTOMER ORDERS MANAGEMENT
   ===================================================== */
let allAdminOrders = [];

function loadAdminOrders() {
    const tableBody = document.getElementById("adminOrdersTableBody");
    if (!tableBody) return;

    fetch(`${API_BASE_URL}/api/admin/orders`, { headers: getAdminAuthHeaders() })
        .then((res) => res.json())
        .then((data) => {
            if (data.success && Array.isArray(data.orders)) {
                allAdminOrders = data.orders;
                const countBadge = document.getElementById("ordersCountBadge");
                if (countBadge) countBadge.textContent = allAdminOrders.length;
                filterAdminOrdersTable();
            } else {
                tableBody.innerHTML = `
                    <tr>
                        <td colspan="9" style="text-align: center; padding: 40px; color: #64748b;">
                            No customer orders found.
                        </td>
                    </tr>
                `;
            }
        })
        .catch((err) => {
            console.error("Error loading admin orders:", err);
            tableBody.innerHTML = `
                <tr>
                    <td colspan="9" style="text-align: center; padding: 40px; color: #dc2626;">
                        Failed to load customer orders from server.
                    </td>
                </tr>
            `;
        });
}

function renderAdminOrdersTable(orders) {
    const tableBody = document.getElementById("adminOrdersTableBody");
    if (!tableBody) return;

    if (!orders || orders.length === 0) {
        tableBody.innerHTML = `
            <tr>
                <td colspan="9" style="text-align: center; padding: 40px; color: #64748b;">
                    No orders match your filter criteria.
                </td>
            </tr>
        `;
        return;
    }

    tableBody.innerHTML = "";

    orders.forEach((order) => {
        const tr = document.createElement("tr");

        const orderId = order.order_id || order.id || "GL-Order";
        const dateStr = new Date(order.created_at || Date.now()).toLocaleDateString("en-IN", {
            day: "numeric", month: "short", year: "numeric", hour: "2-digit", minute: "2-digit"
        });

        // Items list
        let itemsHtml = "";
        if (order.items && Array.isArray(order.items)) {
            itemsHtml = order.items.map((it) => `<div><strong>${it.plant_name || it.name}</strong> <span style="color: #64748b;">(Qty: ${it.quantity})</span></div>`).join("");
        }

        // Address formatting
        let addrStr = "";
        if (typeof order.shipping_address === "object" && order.shipping_address !== null) {
            const a = order.shipping_address;
            addrStr = `${a.address || ""}, ${a.city || ""}, ${a.state || ""} - ${a.pincode || ""}`;
        } else {
            addrStr = String(order.shipping_address || "N/A");
        }

        const isCancelled = order.order_status === "Cancelled";

        tr.innerHTML = `
            <td>
                <div style="font-weight: 800; color: #0f172a; font-size: 14px;">${orderId}</div>
                <small style="color: #0284c7; font-weight: 700;">${order.tracking_number || "TRK-GL-N/A"}</small>
            </td>
            <td>
                <div style="font-weight: 700; color: #0f172a;">${order.customer_name || "Customer"}</div>
                <div style="font-size: 12px; color: #64748b;">${order.customer_email || ""}</div>
                <div style="font-size: 12px; color: #64748b;">${order.customer_phone || ""}</div>
            </td>
            <td style="font-size: 13px;">
                ${itemsHtml || '<span style="color: #94a3b8;">No items</span>'}
            </td>
            <td style="font-size: 12.5px; max-width: 200px; color: #475569; line-height: 1.4;">
                ${addrStr}
            </td>
            <td>
                <div style="font-size: 13px; font-weight: 700; color: #0f172a;">${order.payment_method || "UPI"}</div>
                <span class="status-badge ${order.payment_status === 'Completed' ? 'published' : 'hidden'}" style="font-size: 11px; padding: 2px 8px;">
                    ${order.payment_status || "Completed"}
                </span>
            </td>
            <td>
                <strong style="font-size: 15px; color: #2f7d32;">₹${Number(order.total || 0).toFixed(0)}</strong>
                ${order.gift_option ? '<div style="font-size: 11px; color: #ea580c; font-weight: 700;"><i class="fa-solid fa-gift"></i> Gift</div>' : ''}
            </td>
            <td style="font-size: 12px; color: #64748b; white-space: nowrap;">
                ${dateStr}
            </td>
            <td>
                <select class="admin-status-select" data-order-id="${orderId}" style="padding: 6px 10px; border-radius: 8px; font-weight: 700; font-size: 12.5px; border: 1.5px solid ${isCancelled ? '#fca5a5' : '#cbd5e1'}; background: ${isCancelled ? '#fef2f2' : '#ffffff'}; color: ${isCancelled ? '#dc2626' : '#1e293b'}; outline: none; cursor: pointer;">
                    <option value="Pending" ${order.order_status === "Pending" ? "selected" : ""}>Pending</option>
                    <option value="Confirmed" ${order.order_status === "Confirmed" ? "selected" : ""}>Confirmed</option>
                    <option value="Packed with Care" ${order.order_status === "Packed with Care" ? "selected" : ""}>Packed with Care</option>
                    <option value="Out for Delivery" ${order.order_status === "Out for Delivery" ? "selected" : ""}>Out for Delivery</option>
                    <option value="Delivered" ${order.order_status === "Delivered" ? "selected" : ""}>Delivered</option>
                    <option value="Cancelled" ${order.order_status === "Cancelled" ? "selected" : ""}>Cancelled</option>
                </select>
            </td>
            <td>
                <a href="track-order.html?orderId=${encodeURIComponent(orderId)}" target="_blank" class="admin-action-btn" title="View Tracking Timeline" style="color: #2f7d32;">
                    <i class="fa-solid fa-truck-fast"></i>
                </a>
            </td>
        `;

        // Event listener for live status change
        const selectEl = tr.querySelector(".admin-status-select");
        if (selectEl) {
            selectEl.addEventListener("change", function () {
                const newStatus = this.value;
                updateAdminOrderStatus(orderId, newStatus);
            });
        }

        tableBody.appendChild(tr);
    });
}

function updateAdminOrderStatus(orderId, newStatus) {
    fetch(`${API_BASE_URL}/api/admin/orders/${encodeURIComponent(orderId)}/status`, {
        method: "PUT",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ status: newStatus })
    })
        .then((res) => res.json())
        .then((data) => {
            if (data.success) {
                showToast(`Order #${orderId} status updated to "${newStatus}"`, "success");
                loadAdminOrders();
                loadAdminStats();
            } else {
                showToast(data.message || "Failed to update order status", "error");
                loadAdminOrders();
            }
        })
        .catch((err) => {
            console.error("Error updating order status:", err);
            showToast("Network error updating status", "error");
            loadAdminOrders();
        });
}

function setupOrderSearchFilters() {
    const searchInput = document.getElementById("orderSearchInput");
    if (searchInput) {
        searchInput.addEventListener("input", filterAdminOrdersTable);
    }

    const filterMenu = document.getElementById("orderStatusFilterMenu");
    if (filterMenu) {
        const opts = filterMenu.querySelectorAll(".custom-dropdown-opt");
        opts.forEach((opt) => {
            opt.addEventListener("click", function () {
                opts.forEach((o) => o.classList.remove("active"));
                this.classList.add("active");
                const btn = document.querySelector("#orderStatusFilterWrap .selected-text");
                if (btn) btn.textContent = this.textContent;
                filterAdminOrdersTable();
            });
        });
    }
}

function filterAdminOrdersTable() {
    const searchInput = document.getElementById("orderSearchInput");
    const query = searchInput ? searchInput.value.toLowerCase().trim() : "";

    let selectedStatus = "all";
    const activeOpt = document.querySelector("#orderStatusFilterWrap .custom-dropdown-opt.active");
    if (activeOpt) {
        selectedStatus = activeOpt.getAttribute("data-value") || "all";
    }

    const filtered = allAdminOrders.filter((order) => {
        const orderId = String(order.order_id || order.id || "").toLowerCase();
        const tracking = String(order.tracking_number || "").toLowerCase();
        const name = String(order.customer_name || "").toLowerCase();
        const email = String(order.customer_email || "").toLowerCase();

        const matchesQuery = !query ||
            orderId.includes(query) ||
            tracking.includes(query) ||
            name.includes(query) ||
            email.includes(query);

        const matchesStatus = selectedStatus === "all" ||
            String(order.order_status || "").toLowerCase() === selectedStatus.toLowerCase();

        return matchesQuery && matchesStatus;
    });

    renderAdminOrdersTable(filtered);
}

/* =====================================================
   COUPONS MANAGEMENT CONTROLLER
   ===================================================== */
let allAdminCoupons = [];

function loadAdminCoupons() {
    const tableBody = document.getElementById("adminCouponsTableBody");
    if (!tableBody) return;

    fetch(`${API_BASE_URL}/api/admin/coupons`, { headers: getAdminAuthHeaders() })
        .then((res) => res.json())
        .then((data) => {
            if (data.success && Array.isArray(data.coupons)) {
                allAdminCoupons = data.coupons;
                const countBadge = document.getElementById("couponsCountBadge");
                if (countBadge) countBadge.textContent = allAdminCoupons.length;
                filterAdminCouponsTable();
            } else {
                tableBody.innerHTML = `
                    <tr>
                        <td colspan="8" style="text-align: center; padding: 40px; color: #64748b;">
                            No coupons found. Click "Create New Coupon" to add one.
                        </td>
                    </tr>
                `;
            }
        })
        .catch((err) => {
            console.error("Error loading admin coupons:", err);
            tableBody.innerHTML = `
                <tr>
                    <td colspan="8" style="text-align: center; padding: 40px; color: #dc2626;">
                        Failed to load coupons from server.
                    </td>
                </tr>
            `;
        });
}

function renderAdminCouponsTable(coupons) {
    const tableBody = document.getElementById("adminCouponsTableBody");
    if (!tableBody) return;

    if (!coupons || coupons.length === 0) {
        tableBody.innerHTML = `
            <tr>
                <td colspan="8" style="text-align: center; padding: 40px; color: #64748b;">
                    No coupons match your search criteria.
                </td>
            </tr>
        `;
        return;
    }

    tableBody.innerHTML = "";

    coupons.forEach((coupon) => {
        const tr = document.createElement("tr");
        const isActive = Boolean(coupon.is_active);
        const statusLabel = isActive ? "Active" : "Inactive";
        const statusClass = isActive ? "published" : "draft";

        let discountDisplay = "";
        if (coupon.discount_type === "percentage") {
            discountDisplay = `<span class="admin-discount-badge percentage">${coupon.discount_value}% OFF</span>`;
        } else if (coupon.discount_type === "fixed") {
            discountDisplay = `<span class="admin-discount-badge fixed">₹${coupon.discount_value} OFF</span>`;
        } else if (coupon.discount_type === "freeship" || coupon.code === "FREESHIP") {
            discountDisplay = `<span class="admin-discount-badge freeship"><i class="fa-solid fa-truck-fast"></i> Free Delivery</span>`;
        }

        const minOrder = Number(coupon.min_order_amount) > 0 ? `₹${coupon.min_order_amount}` : "None (₹0)";
        const maxDiscount = Number(coupon.max_discount) > 0 ? `₹${coupon.max_discount}` : "—";
        const expiry = coupon.expiry_date ? new Date(coupon.expiry_date).toLocaleDateString("en-IN") : "Never Expires";
        const usageLimit = Number(coupon.usage_limit) > 0 ? coupon.usage_limit : "∞";
        const usageDisplay = `${coupon.usage_count || 0} / ${usageLimit}`;

        tr.innerHTML = `
            <td class="col-code">
                <span class="admin-coupon-code-badge">
                    ${coupon.code}
                </span>
            </td>
            <td class="col-discount">
                ${discountDisplay}
            </td>
            <td class="col-min-order" style="color: #334155; font-weight: 600;">
                ${minOrder}
            </td>
            <td class="col-max-disc" style="color: #475569; font-weight: 500;">
                ${maxDiscount}
            </td>
            <td class="col-expiry" style="color: #64748b; font-size: 13.5px;">
                ${expiry}
            </td>
            <td class="col-usage" style="text-align: center;">
                <span class="admin-usage-pill">${usageDisplay}</span>
            </td>
            <td class="col-status" style="text-align: center;">
                <button type="button" class="status-badge ${statusClass}" onclick="toggleCouponStatus('${coupon.id}', ${isActive})" title="Click to toggle active status">
                    <span>${statusLabel}</span>
                </button>
            </td>
            <td class="col-actions" style="text-align: center;">
                <div class="action-btn-group" style="justify-content: center;">
                    <button type="button" class="action-icon-btn" onclick="openEditCouponModal('${coupon.id}')" title="Edit Coupon">
                        <i class="fa-solid fa-pen"></i>
                    </button>
                    <button type="button" class="action-icon-btn delete" onclick="deleteAdminCoupon('${coupon.id}', '${coupon.code}')" title="Delete Coupon">
                        <i class="fa-solid fa-trash-can"></i>
                    </button>
                </div>
            </td>
        `;

        tableBody.appendChild(tr);
    });
}

function openAddCouponModal() {
    const title = document.getElementById("couponModalTitle");
    if (title) title.textContent = "Create New Coupon";

    document.getElementById("couponEditId").value = "";
    document.getElementById("formCouponCode").value = "";
    document.getElementById("formCouponType").value = "percentage";
    document.getElementById("formCouponValue").value = "";
    document.getElementById("formCouponMinOrder").value = "0";
    document.getElementById("formCouponMaxDiscount").value = "0";
    document.getElementById("formCouponExpiry").value = "";
    document.getElementById("formCouponUsageLimit").value = "0";
    document.getElementById("formCouponActive").checked = true;

    updateCouponModalFieldVisibility();

    const overlay = document.getElementById("couponModalOverlay");
    if (overlay) overlay.classList.add("active");
}

function openEditCouponModal(couponId) {
    const coupon = allAdminCoupons.find((c) => c.id === couponId);
    if (!coupon) return;

    const title = document.getElementById("couponModalTitle");
    if (title) title.textContent = `Edit Coupon: ${coupon.code}`;

    document.getElementById("couponEditId").value = coupon.id;
    document.getElementById("formCouponCode").value = coupon.code;
    document.getElementById("formCouponType").value = coupon.discount_type || "percentage";
    document.getElementById("formCouponValue").value = coupon.discount_value || "";
    document.getElementById("formCouponMinOrder").value = coupon.min_order_amount || 0;
    document.getElementById("formCouponMaxDiscount").value = coupon.max_discount || 0;
    document.getElementById("formCouponExpiry").value = coupon.expiry_date ? coupon.expiry_date.split("T")[0] : "";
    document.getElementById("formCouponUsageLimit").value = coupon.usage_limit || 0;
    document.getElementById("formCouponActive").checked = Boolean(coupon.is_active);

    updateCouponModalFieldVisibility();

    const overlay = document.getElementById("couponModalOverlay");
    if (overlay) overlay.classList.add("active");
}

function closeCouponModal() {
    const overlay = document.getElementById("couponModalOverlay");
    if (overlay) overlay.classList.remove("active");
}

function updateCouponModalFieldVisibility() {
    const typeSelect = document.getElementById("formCouponType");
    const valGroup = document.getElementById("formCouponValueGroup");
    const maxDiscGroup = document.getElementById("formCouponMaxDiscGroup");

    if (!typeSelect) return;
    const isFreeship = typeSelect.value === "freeship";
    const isPercentage = typeSelect.value === "percentage";

    if (valGroup) {
        valGroup.style.display = isFreeship ? "none" : "block";
    }
    if (maxDiscGroup) {
        maxDiscGroup.style.display = isPercentage ? "block" : "none";
    }
}

function handleSaveCoupon(e) {
    e.preventDefault();

    const editId = document.getElementById("couponEditId").value;
    const code = document.getElementById("formCouponCode").value.trim().toUpperCase();
    const discountType = document.getElementById("formCouponType").value;
    const discountValue = discountType === "freeship" ? 50 : Number(document.getElementById("formCouponValue").value) || 0;
    const minOrderAmount = Number(document.getElementById("formCouponMinOrder").value) || 0;
    const maxDiscount = Number(document.getElementById("formCouponMaxDiscount").value) || 0;
    const expiryDate = document.getElementById("formCouponExpiry").value || null;
    const usageLimit = Number(document.getElementById("formCouponUsageLimit").value) || 0;
    const isActive = document.getElementById("formCouponActive").checked ? 1 : 0;

    const payload = {
        code,
        discount_type: discountType,
        discount_value: discountValue,
        min_order_amount: minOrderAmount,
        max_discount: maxDiscount,
        expiry_date: expiryDate,
        usage_limit: usageLimit,
        is_active: isActive
    };

    const isEdit = Boolean(editId);
    const url = isEdit ? `${API_BASE_URL}/api/admin/coupons/${encodeURIComponent(editId)}` : `${API_BASE_URL}/api/admin/coupons`;
    const method = isEdit ? "PUT" : "POST";

    const saveBtn = document.getElementById("saveCouponBtn");
    if (saveBtn) {
        saveBtn.disabled = true;
        saveBtn.textContent = "Saving...";
    }

    fetch(url, {
        method: method,
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(payload)
    })
        .then((res) => res.json())
        .then((data) => {
            if (saveBtn) {
                saveBtn.disabled = false;
                saveBtn.textContent = "Save Coupon";
            }

            if (data.success) {
                showToast(data.message || "Coupon saved successfully!", "success");
                closeCouponModal();
                loadAdminCoupons();
            } else {
                showToast(data.message || "Failed to save coupon.", "error");
            }
        })
        .catch((err) => {
            if (saveBtn) {
                saveBtn.disabled = false;
                saveBtn.textContent = "Save Coupon";
            }
            console.error("Save Coupon Error:", err);
            showToast("Network error saving coupon.", "error");
        });
}

function toggleCouponStatus(couponId, currentStatus) {
    const newStatus = currentStatus ? 0 : 1;

    fetch(`${API_BASE_URL}/api/admin/coupons/${encodeURIComponent(couponId)}`, {
        method: "PUT",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ is_active: newStatus })
    })
        .then((res) => res.json())
        .then((data) => {
            if (data.success) {
                showToast(`Coupon status changed to ${newStatus === 1 ? "Active" : "Inactive"}.`, "success");
                loadAdminCoupons();
            } else {
                showToast(data.message || "Failed to update coupon status.", "error");
            }
        })
        .catch((err) => {
            console.error("Toggle Coupon Error:", err);
            showToast("Network error updating status.", "error");
        });
}

function deleteAdminCoupon(couponId, code) {
    if (!confirm(`Are you sure you want to permanently delete coupon "${code}"?`)) {
        return;
    }

    fetch(`${API_BASE_URL}/api/admin/coupons/${encodeURIComponent(couponId)}`, {
        method: "DELETE"
    })
        .then((res) => res.json())
        .then((data) => {
            if (data.success) {
                showToast(`Coupon "${code}" deleted successfully.`, "success");
                loadAdminCoupons();
            } else {
                showToast(data.message || "Failed to delete coupon.", "error");
            }
        })
        .catch((err) => {
            console.error("Delete Coupon Error:", err);
            showToast("Network error deleting coupon.", "error");
        });
}

function setupCouponModalEvents() {
    const addBtn = document.getElementById("addNewCouponBtn");
    if (addBtn) addBtn.addEventListener("click", openAddCouponModal);

    const closeBtn = document.getElementById("closeCouponModalBtn");
    if (closeBtn) closeBtn.addEventListener("click", closeCouponModal);

    const cancelBtn = document.getElementById("cancelCouponModalBtn");
    if (cancelBtn) cancelBtn.addEventListener("click", closeCouponModal);

    const overlay = document.getElementById("couponModalOverlay");
    if (overlay) {
        overlay.addEventListener("click", function (e) {
            if (e.target === overlay) closeCouponModal();
        });
    }

    const typeSelect = document.getElementById("formCouponType");
    if (typeSelect) {
        typeSelect.addEventListener("change", updateCouponModalFieldVisibility);
    }

    const form = document.getElementById("couponForm");
    if (form) {
        form.addEventListener("submit", handleSaveCoupon);
    }
}

function setupCouponSearchFilters() {
    const searchInput = document.getElementById("couponSearchInput");
    if (searchInput) {
        searchInput.addEventListener("input", filterAdminCouponsTable);
    }
}

function filterAdminCouponsTable() {
    const searchInput = document.getElementById("couponSearchInput");
    const query = searchInput ? searchInput.value.toLowerCase().trim() : "";

    const filtered = allAdminCoupons.filter((coupon) => {
        const code = String(coupon.code || "").toLowerCase();
        const type = String(coupon.discount_type || "").toLowerCase();
        return !query || code.includes(query) || type.includes(query);
    });

    renderAdminCouponsTable(filtered);
}




