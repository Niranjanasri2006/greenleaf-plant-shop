/* =====================================================
   GREENLEAF - COMMON SCRIPT
   CART + WISHLIST
   ===================================================== */


/* =====================================================
   API BASE URL CONFIG
   Auto-detects localhost dev (port 3000) vs Express / Production
   ===================================================== */
function getApiBaseUrl() {
    if (typeof window === "undefined" || !window.location) {
        return "https://greenleaf-plant-shop.onrender.com";
    }
    const { protocol, hostname, port } = window.location;
    if (protocol === "file:") {
        return "https://greenleaf-plant-shop.onrender.com";
    }
    if ((hostname === "localhost" && port === "3000") || (hostname === "127.0.0.1" && port === "3000")) {
        return "http://localhost:5000";
    }
    if (hostname === "localhost" || hostname === "127.0.0.1") {
        return window.location.origin;
    }
    return window.location.origin;
}

const API_BASE_URL = getApiBaseUrl();
window.API_BASE_URL = API_BASE_URL;
window.getApiBaseUrl = getApiBaseUrl;


/* =====================================================
   AUTH CONFIG
   ===================================================== */

const AUTH_API_BASE = `${API_BASE_URL}/api/auth`;


/* =====================================================
   AUTH SESSION HELPERS (token + current user)
   ===================================================== */

function getToken() {

    return localStorage.getItem("greenleafToken") || null;

}


function setToken(token) {

    localStorage.setItem("greenleafToken", token);

}


function clearToken() {

    localStorage.removeItem("greenleafToken");

}


function getCurrentUser() {

    return JSON.parse(
        localStorage.getItem("greenleafUser")
    ) || null;

}


function setCurrentUser(user) {

    localStorage.setItem(
        "greenleafUser",
        JSON.stringify(user)
    );

    if (typeof initAdminNavbarAccess === "function") {
        initAdminNavbarAccess();
    }

}


function clearCurrentUser() {

    localStorage.removeItem("greenleafUser");

    if (typeof initAdminNavbarAccess === "function") {
        initAdminNavbarAccess();
    }

}


/* Builds a storage key scoped to the currently logged-in user,
   so every user gets their own cart / wishlist / profile / orders /
   address in localStorage instead of one shared global state. */

function getUserStorageKey(baseKey) {

    const user =
        getCurrentUser();

    const userId =
        user ? user.id : "guest";

    return baseKey + "_" + userId;

}


/* =====================================================
   GET CART
   ===================================================== */

function getCart() {

    return JSON.parse(
        localStorage.getItem(getUserStorageKey("greenleafCart"))
    ) || [];

}


/* =====================================================
   SAVE CART
   ===================================================== */

function saveCart(cart) {

    localStorage.setItem(
        getUserStorageKey("greenleafCart"),
        JSON.stringify(cart)
    );

}


/* =====================================================
   GET WISHLIST
   ===================================================== */

function getWishlist() {

    return JSON.parse(
        localStorage.getItem(getUserStorageKey("greenleafWishlist"))
    ) || [];

}


/* =====================================================
   SAVE WISHLIST
   ===================================================== */

function saveWishlist(wishlist) {

    localStorage.setItem(
        getUserStorageKey("greenleafWishlist"),
        JSON.stringify(wishlist)
    );

}


/* =====================================================
   GET PRODUCT FROM CARD
   ===================================================== */

function getProductFromCard(card) {

    const nameElement =
        card.querySelector("h3");

    const priceElement =
        card.querySelector(".plant-bottom strong");

    const imageElement =
        card.querySelector(".plant-image img");

    const categoryElement =
        card.querySelector(".plant-info small");


    if (!nameElement || !priceElement) {

        return null;

    }


    const name =
        nameElement.textContent.trim();


    const priceText =
        priceElement.textContent
            .replace("₹", "")
            .replace(/,/g, "")
            .trim();


    const price =
        Number(priceText);


    const image =
        imageElement
            ? imageElement.src
            : "";


    const category =
        categoryElement
            ? categoryElement.textContent.trim()
            : "";


    /* Retrieve plant ID from data-plant-id attribute first, then fallback to image / name */
    let id = card.getAttribute("data-plant-id");

    if (!id && imageElement) {

        const rawSrc =
            imageElement.getAttribute("data-original-src") ||
            imageElement.getAttribute("src");

        if (rawSrc) {

            const fileName =
                rawSrc.split("/").pop();

            id =
                fileName.replace(/\.[a-zA-Z0-9]+$/, "");

        }

    }

    if (!id) {

        id =
            name
                .toLowerCase()
                .replace(/[^a-z0-9]+/g, "-")
                .replace(/^-+|-+$/g, "");

    }


    return {

        id: id,

        name: name,

        price: price,

        image: image,

        category: category

    };

}


/* =====================================================
   UPDATE NAVBAR COUNTS
   ===================================================== */

function updateCounts() {

    const cart =
        getCart();

    const wishlist =
        getWishlist();


    /* Cart total quantity */

    let cartTotal = 0;


    cart.forEach(function (item) {

        cartTotal += item.quantity;

    });


    document
        .querySelectorAll(".cart-count")
        .forEach(function (element) {

            element.textContent =
                cartTotal > 0
                    ? cartTotal
                    : "";

        });


    /* Wishlist count */

    document
        .querySelectorAll(".wishlist-count")
        .forEach(function (element) {

            element.textContent =
                wishlist.length > 0
                    ? wishlist.length
                    : "";

        });

}


/* =====================================================
   ADD TO CART
   ===================================================== */

function addProductToCart(product) {

    if (!product) {

        return;

    }


    let cart =
        getCart();


    const existing =
        cart.find(function (item) {

            return item.id === product.id;

        });


    if (existing) {

        existing.quantity += 1;

    } else {

        cart.push({

            id: product.id,

            name: product.name,

            price: product.price,

            image: product.image,

            category: product.category,

            quantity: 1

        });

    }


    saveCart(cart);

    updateCounts();


    alert(
        product.name +
        " added to cart 🛒"
    );

}


/* =====================================================
   ADD TO WISHLIST
   ===================================================== */

function toggleProductWishlist(
    product,
    button
) {

    if (!product) {

        return;

    }


    let wishlist =
        getWishlist();


    const existingIndex =
        wishlist.findIndex(function (item) {

            return item.id === product.id;

        });


    if (existingIndex === -1) {

        wishlist.push(product);

        button.classList.add("active");

        button.innerHTML =
            '<i class="fa-solid fa-heart"></i>';

    } else {

        wishlist.splice(
            existingIndex,
            1
        );

        button.classList.remove("active");

        button.innerHTML =
            '<i class="fa-regular fa-heart"></i>';

    }


    saveWishlist(wishlist);

    updateCounts();

}


/* =====================================================
   CHECK WISHLIST HEARTS
   ===================================================== */

function updateWishlistButtons() {

    const wishlist =
        getWishlist();


    document
        .querySelectorAll(".plant-card")
        .forEach(function (card) {

            const product =
                getProductFromCard(card);


            const button =
                card.querySelector(
                    ".wishlist-btn"
                );


            if (!product || !button) {

                return;

            }


            const exists =
                wishlist.some(function (item) {

                    return item.id === product.id;

                });


            if (exists) {

                button.classList.add("active");

                button.innerHTML =
                    '<i class="fa-solid fa-heart"></i>';

            } else {

                button.classList.remove("active");

                button.innerHTML =
                    '<i class="fa-regular fa-heart"></i>';

            }

        });

}


/* =====================================================
   REMOVE FROM CART
   ===================================================== */

function removeFromCart(productId) {

    let cart =
        getCart();


    cart =
        cart.filter(function (item) {

            return item.id !== productId;

        });


    saveCart(cart);

    updateCounts();

}


/* =====================================================
   REMOVE FROM WISHLIST
   ===================================================== */

function removeFromWishlist(productId) {

    let wishlist =
        getWishlist();


    wishlist =
        wishlist.filter(function (item) {

            return item.id !== productId;

        });


    saveWishlist(wishlist);

    updateCounts();

}


/* =====================================================
   CHANGE CART QUANTITY
   ===================================================== */

function changeQuantity(
    productId,
    change
) {

    let cart =
        getCart();


    const product =
        cart.find(function (item) {

            return item.id === productId;

        });


    if (!product) {

        return;

    }


    product.quantity += change;


    if (product.quantity <= 0) {

        cart =
            cart.filter(function (item) {

                return item.id !== productId;

            });

    }


    saveCart(cart);

    updateCounts();

}


/* =====================================================
   CALCULATE CART TOTAL
   ===================================================== */

function calculateCartTotal() {

    const cart =
        getCart();


    let total = 0;


    cart.forEach(function (item) {

        total +=
            item.price *
            item.quantity;

    });


    return total;

}


/* =====================================================
   PROFILE DETAILS
   ===================================================== */

function getProfile() {

    return JSON.parse(
        localStorage.getItem(getUserStorageKey("greenleafProfile"))
    ) || null;

}


function saveProfile(profile) {

    localStorage.setItem(
        getUserStorageKey("greenleafProfile"),
        JSON.stringify(profile)
    );

}


/* =====================================================
   ORDERS
   ===================================================== */

function getOrders() {

    return JSON.parse(
        localStorage.getItem(getUserStorageKey("greenleafOrders"))
    ) || [];

}


function saveOrders(orders) {

    localStorage.setItem(
        getUserStorageKey("greenleafOrders"),
        JSON.stringify(orders)
    );

}


/* Turns the current cart into a placed order, clears the cart,
   and returns the order that was created (or null if cart empty) */

function placeOrder() {

    const cart =
        getCart();


    if (cart.length === 0) {

        return null;

    }


    let subtotal = 0;

    cart.forEach(function (item) {

        subtotal +=
            item.price *
            item.quantity;

    });


    let discount = 0;

    if (subtotal >= 1000) {

        discount = subtotal * 0.10;

    }


    let delivery = 0;

    if (subtotal > 0) {

        delivery = 50;

    }

    if (subtotal >= 1500) {

        delivery = 0;

    }


    const order = {

        id: "GL" + Date.now(),

        date: new Date().toISOString(),

        items: cart,

        subtotal: subtotal,

        discount: discount,

        delivery: delivery,

        total: subtotal - discount + delivery,

        status: "Processing"

    };


    const orders =
        getOrders();

    orders.unshift(order);

    saveOrders(orders);


    saveCart([]);

    updateCounts();


    return order;

}


/* Places an order for a single product straight from the Buy Now
   button, without touching whatever is currently in the cart.
   Uses the exact same order shape as placeOrder() so the existing
   Order page (orders.html) renders it with no changes needed. */

function placeDirectOrder(product, qty) {

    const item = {

        id: product.id,
        name: product.name,
        price: product.price,
        image: product.image,
        category: product.category,
        quantity: qty

    };


    const subtotal =
        item.price * item.quantity;


    let discount = 0;

    if (subtotal >= 1000) {

        discount = subtotal * 0.10;

    }


    let delivery = 0;

    if (subtotal > 0) {

        delivery = 50;

    }

    if (subtotal >= 1500) {

        delivery = 0;

    }


    const order = {

        id: "GL" + Date.now(),

        date: new Date().toISOString(),

        items: [item],

        subtotal: subtotal,

        discount: discount,

        delivery: delivery,

        total: subtotal - discount + delivery,

        status: "Processing"

    };


    const orders =
        getOrders();

    orders.unshift(order);

    saveOrders(orders);


    return order;

}


/* Shows the "Order Confirmed" popup (markup lives in plant-detail.html).
   Falls back to a direct redirect if the popup isn't on the page. */

function showOrderConfirmedPopup() {

    const overlay =
        document.getElementById("orderConfirmOverlay");

    if (!overlay) {

        window.location.href = "orders.html";

        return;

    }

    overlay.classList.add("show");

    const viewBtn =
        document.getElementById("orderConfirmViewBtn");

    if (viewBtn) {

        viewBtn.onclick = function () {

            window.location.href = "orders.html";

        };

    }

}


/* =====================================================
   SAVED ADDRESS
   ===================================================== */

function getAddress() {

    return JSON.parse(
        localStorage.getItem(getUserStorageKey("greenleafAddress"))
    ) || null;

}


function saveAddress(address) {

    localStorage.setItem(
        getUserStorageKey("greenleafAddress"),
        JSON.stringify(address)
    );

}


/* =====================================================
   LOGIN STATE
   ===================================================== */

/* Logged in means we hold both a JWT token and the user object
   returned by the backend after register/login */

function isLoggedIn() {

    return !!getToken() && !!getCurrentUser();

}


function logoutUser() {

    clearToken();

    clearCurrentUser();

    const base =
        isInPagesFolder() ? "../" : "";

    window.location.href =
        base + "index.html";

}


/* =====================================================
   AUTH MODAL (Sign Up / Login gate shown on first visit
   and on every page until the user is authenticated)
   ===================================================== */

function buildAuthModal() {

    if (document.getElementById("authModalOverlay")) {

        return;

    }

    const styleTag =
        document.createElement("style");

    styleTag.id = "authModalStyles";

    styleTag.textContent = `
        body.auth-modal-open > *:not(#authModalOverlay) {
            filter: blur(6px);
            pointer-events: none;
            user-select: none;
        }
        #authModalOverlay {
            position: fixed;
            inset: 0;
            background: rgba(15, 30, 20, 0.55);
            display: flex;
            align-items: center;
            justify-content: center;
            z-index: 9999;
            padding: 20px;
        }
        #authModalOverlay .auth-modal-box {
            background: #ffffff;
            width: 100%;
            max-width: 460px;
            border-radius: 18px;
            padding: 34px 30px;
            box-shadow: 0 20px 60px rgba(0,0,0,0.3);
            max-height: 90vh;
            overflow-y: auto;
            font-family: inherit;
        }
        #authModalOverlay .auth-modal-logo {
            text-align: center;
            margin-bottom: 6px;
        }
        #authModalOverlay .auth-modal-logo i {
            font-size: 38px;
            color: #2f8f4e;
        }
        #authModalOverlay .auth-modal-logo span {
            display: block;
            font-size: 22px;
            font-weight: 700;
            color: #1c3d24;
            margin-top: 6px;
        }
        #authModalOverlay .auth-modal-tagline {
            text-align: center;
            font-size: 13px;
            color: #6b7d70;
            margin-bottom: 22px;
        }
        #authModalOverlay .auth-tabs {
            display: flex;
            border-radius: 10px;
            background: #f1f5f2;
            padding: 4px;
            margin-bottom: 20px;
        }
        #authModalOverlay .auth-tab-btn {
            flex: 1;
            border: none;
            background: transparent;
            padding: 10px;
            font-size: 14px;
            font-weight: 600;
            border-radius: 8px;
            cursor: pointer;
            color: #4c5c50;
            transition: 0.2s;
        }
        #authModalOverlay .auth-tab-btn.active {
            background: #2f8f4e;
            color: #ffffff;
        }
        #authModalOverlay .auth-form {
            display: none;
            flex-direction: column;
            gap: 12px;
        }
        #authModalOverlay .auth-form.active {
            display: flex;
        }
        #authModalOverlay .auth-form input {
            width: 100%;
            padding: 11px 12px;
            border: 1px solid #dbe4dd;
            border-radius: 8px;
            font-size: 14px;
            outline: none;
            box-sizing: border-box;
            font-family: inherit;
        }
        #authModalOverlay .auth-form input:focus {
            border-color: #2f8f4e;
        }
        #authModalOverlay .auth-row {
            display: flex;
            gap: 10px;
        }
        #authModalOverlay .auth-row input {
            flex: 1;
            min-width: 0;
        }
        #authModalOverlay .auth-submit-btn {
            margin-top: 4px;
            background: #2f8f4e;
            color: #ffffff;
            border: none;
            padding: 12px;
            border-radius: 8px;
            font-size: 15px;
            font-weight: 600;
            cursor: pointer;
        }
        #authModalOverlay .auth-submit-btn:hover {
            background: #257a41;
        }
        #authModalOverlay .auth-error {
            color: #d5423f;
            font-size: 13px;
            min-height: 16px;
            text-align: center;
            margin: 0;
        }
        #authModalOverlay .auth-success {
            color: #2f8f4e;
            font-size: 13px;
            min-height: 16px;
            text-align: center;
            margin: 0;
        }
        #authModalOverlay .auth-link-row {
            text-align: center;
            margin: 4px 0 0;
        }
        #authModalOverlay .auth-link-row a {
            color: #2f8f4e;
            font-size: 13px;
            text-decoration: none;
            font-weight: 600;
        }
        #authModalOverlay .auth-link-row a:hover {
            text-decoration: underline;
        }
        #authModalOverlay .auth-password-wrapper {
            position: relative;
        }
        #authModalOverlay .auth-password-wrapper input {
            padding-right: 40px;
        }
        #authModalOverlay .auth-password-toggle {
            position: absolute;
            top: 50%;
            right: 10px;
            transform: translateY(-50%);
            background: none;
            border: none;
            cursor: pointer;
            color: #7c8c80;
            font-size: 16px;
            padding: 4px;
            line-height: 1;
        }
        #authModalOverlay .auth-password-toggle:hover {
            color: #2f8f4e;
        }
        #welcomeToast {
            position: fixed;
            top: 90px;
            left: 50%;
            transform: translateX(-50%) translateY(-16px) scale(0.92);
            background: linear-gradient(135deg, #2f8f4e, #226b3a);
            border-radius: 16px;
            box-shadow: 0 18px 40px rgba(20, 60, 35, 0.35);
            padding: 20px 30px;
            z-index: 10000;
            display: flex;
            align-items: center;
            gap: 14px;
            opacity: 0;
            transition: opacity 0.4s ease, transform 0.4s ease;
            max-width: 90%;
        }
        #welcomeToast.show {
            opacity: 1;
            transform: translateX(-50%) translateY(0) scale(1);
        }
        #welcomeToast .welcome-icon {
            width: 44px;
            height: 44px;
            min-width: 44px;
            border-radius: 50%;
            background: rgba(255,255,255,0.18);
            display: flex;
            align-items: center;
            justify-content: center;
        }
        #welcomeToast .welcome-icon i {
            font-size: 20px;
            color: #ffffff;
        }
        #welcomeToast p {
            margin: 0;
            font-family: inherit;
            text-align: left;
        }
        #welcomeToast .welcome-line1 {
            font-size: 16px;
            font-weight: 700;
            color: #ffffff;
        }
        #welcomeToast .welcome-line2 {
            font-size: 13px;
            color: rgba(255,255,255,0.85);
            margin-top: 3px;
        }
    `;

    document.head.appendChild(styleTag);

    const overlay =
        document.createElement("div");

    overlay.id = "authModalOverlay";

    overlay.innerHTML = `
        <div class="auth-modal-box">

            <div class="auth-modal-logo">
                <i class="fa-solid fa-leaf"></i>
                <span>GreenLeaf</span>
            </div>

            <p class="auth-modal-tagline">
                Login or create an account to continue shopping
            </p>

            <div class="auth-tabs">
                <button type="button" class="auth-tab-btn active" id="authTabLogin">Login</button>
                <button type="button" class="auth-tab-btn" id="authTabSignup">Sign Up</button>
            </div>

            <form id="authLoginForm" class="auth-form active">
                <input type="email" id="authLoginEmail" placeholder="Email Address" required>
                <div class="auth-password-wrapper">
                    <input type="password" id="authLoginPassword" placeholder="Password" required>
                    <button type="button" class="auth-password-toggle" id="authLoginPasswordToggle" aria-label="Show password">
                        <i class="fa-regular fa-eye"></i>
                    </button>
                </div>
                <p class="auth-error" id="authLoginError"></p>
                <button type="submit" class="auth-submit-btn">Login</button>
                <p class="auth-link-row">
                    <a href="#" id="authForgotLink">Forgot password?</a>
                </p>
            </form>

            <form id="authSignupForm" class="auth-form">
                <input type="text" id="authSignupName" placeholder="Full Name" required>
                <div class="auth-row">
                    <input type="tel" id="authSignupPhone" placeholder="Phone Number" required>
                    <input type="date" id="authSignupDob" required>
                </div>
                <input type="text" id="authSignupAddress" placeholder="Address" required>
                <input type="email" id="authSignupEmail" placeholder="Email Address" required>
                <div class="auth-password-wrapper">
                    <input type="password" id="authSignupPassword" placeholder="Password (min 6 characters)" required>
                    <button type="button" class="auth-password-toggle" id="authSignupPasswordToggle" aria-label="Show password">
                        <i class="fa-regular fa-eye"></i>
                    </button>
                </div>
                <p class="auth-error" id="authSignupError"></p>
                <button type="submit" class="auth-submit-btn">Sign Up</button>
            </form>

            <form id="authForgotForm" class="auth-form">
                <p class="auth-modal-tagline" style="margin-bottom: 4px;">
                    Enter your email and phone number to verify it's you, then set a new password.
                </p>
                <input type="email" id="authForgotEmail" placeholder="Email Address" required>
                <input type="tel" id="authForgotPhone" placeholder="Phone Number" required>
                <div class="auth-password-wrapper">
                    <input type="password" id="authForgotNewPassword" placeholder="New Password (min 6 characters)" required>
                    <button type="button" class="auth-password-toggle" id="authForgotPasswordToggle" aria-label="Show password">
                        <i class="fa-regular fa-eye"></i>
                    </button>
                </div>
                <p class="auth-error" id="authForgotError"></p>
                <p class="auth-success" id="authForgotSuccess"></p>
                <button type="submit" class="auth-submit-btn">Reset Password</button>
                <p class="auth-link-row">
                    <a href="#" id="authBackToLoginLink">Back to Login</a>
                </p>
            </form>

        </div>
    `;

    document.body.appendChild(overlay);

    document.body.classList.add("auth-modal-open");


    /* ---------- Tab switching ---------- */

    document.getElementById("authTabLogin").addEventListener("click", function () {

        document.getElementById("authTabLogin").classList.add("active");
        document.getElementById("authTabSignup").classList.remove("active");
        document.getElementById("authLoginForm").classList.add("active");
        document.getElementById("authSignupForm").classList.remove("active");

    });

    document.getElementById("authTabSignup").addEventListener("click", function () {

        document.getElementById("authTabSignup").classList.add("active");
        document.getElementById("authTabLogin").classList.remove("active");
        document.getElementById("authSignupForm").classList.add("active");
        document.getElementById("authLoginForm").classList.remove("active");

    });


    /* ---------- Forgot password navigation ---------- */

    document.getElementById("authForgotLink").addEventListener("click", function (event) {

        event.preventDefault();

        document.querySelector(".auth-tabs").style.display = "none";
        document.getElementById("authLoginForm").classList.remove("active");
        document.getElementById("authSignupForm").classList.remove("active");
        document.getElementById("authForgotForm").classList.add("active");

    });

    document.getElementById("authBackToLoginLink").addEventListener("click", function (event) {

        event.preventDefault();

        document.getElementById("authForgotError").textContent = "";
        document.getElementById("authForgotSuccess").textContent = "";

        document.querySelector(".auth-tabs").style.display = "flex";
        document.getElementById("authForgotForm").classList.remove("active");
        document.getElementById("authTabLogin").classList.add("active");
        document.getElementById("authTabSignup").classList.remove("active");
        document.getElementById("authLoginForm").classList.add("active");

    });


    /* ---------- Password show/hide toggles ---------- */

    function wireUpPasswordToggle(toggleId, inputId) {

        const toggleBtn =
            document.getElementById(toggleId);

        const input =
            document.getElementById(inputId);

        toggleBtn.addEventListener("click", function () {

            const isHidden =
                input.type === "password";

            input.type =
                isHidden ? "text" : "password";

            toggleBtn.innerHTML =
                isHidden
                    ? '<i class="fa-regular fa-eye-slash"></i>'
                    : '<i class="fa-regular fa-eye"></i>';

            toggleBtn.setAttribute(
                "aria-label",
                isHidden ? "Hide password" : "Show password"
            );

        });

    }

    wireUpPasswordToggle("authLoginPasswordToggle", "authLoginPassword");

    wireUpPasswordToggle("authSignupPasswordToggle", "authSignupPassword");

    wireUpPasswordToggle("authForgotPasswordToggle", "authForgotNewPassword");


    /* ---------- Login submit ---------- */

    document.getElementById("authLoginForm").addEventListener("submit", async function (event) {

        event.preventDefault();

        const errorBox =
            document.getElementById("authLoginError");

        errorBox.textContent = "";

        const email =
            document.getElementById("authLoginEmail").value.trim();

        const password =
            document.getElementById("authLoginPassword").value;

        try {

            const response =
                await fetch(AUTH_API_BASE + "/login", {
                    method: "POST",
                    headers: { "Content-Type": "application/json" },
                    body: JSON.stringify({ email, password })
                });

            const data =
                await response.json();

            if (!response.ok) {

                errorBox.textContent =
                    data.message || "Login failed";

                return;

            }

            completeAuthSuccess(data, "login");

        } catch (error) {

            errorBox.textContent =
                "Server not reachable. Please check your backend is running.";

        }

    });


    /* ---------- Signup submit ---------- */

    document.getElementById("authSignupForm").addEventListener("submit", async function (event) {

        event.preventDefault();

        const errorBox =
            document.getElementById("authSignupError");

        errorBox.textContent = "";

        const name =
            document.getElementById("authSignupName").value.trim();

        const phone =
            document.getElementById("authSignupPhone").value.trim();

        const dob =
            document.getElementById("authSignupDob").value;

        const address =
            document.getElementById("authSignupAddress").value.trim();

        const email =
            document.getElementById("authSignupEmail").value.trim();

        const password =
            document.getElementById("authSignupPassword").value;

        if (password.length < 6) {

            errorBox.textContent =
                "Password must be at least 6 characters";

            return;

        }

        try {

            const response =
                await fetch(AUTH_API_BASE + "/register", {
                    method: "POST",
                    headers: { "Content-Type": "application/json" },
                    body: JSON.stringify({ name, email, password, dob, address, phone })
                });

            const data =
                await response.json();

            if (!response.ok) {

                errorBox.textContent =
                    data.message || "Signup failed";

                return;

            }

            completeAuthSuccess(data, "signup");

        } catch (error) {

            errorBox.textContent =
                "Server not reachable. Please check your backend is running.";

        }

    });


    /* ---------- Forgot password submit ---------- */

    document.getElementById("authForgotForm").addEventListener("submit", async function (event) {

        event.preventDefault();

        const errorBox =
            document.getElementById("authForgotError");

        const successBox =
            document.getElementById("authForgotSuccess");

        errorBox.textContent = "";
        successBox.textContent = "";

        const email =
            document.getElementById("authForgotEmail").value.trim();

        const phone =
            document.getElementById("authForgotPhone").value.trim();

        const newPassword =
            document.getElementById("authForgotNewPassword").value;

        if (newPassword.length < 6) {

            errorBox.textContent =
                "New password must be at least 6 characters";

            return;

        }

        try {

            const response =
                await fetch(AUTH_API_BASE + "/forgot-password", {
                    method: "POST",
                    headers: { "Content-Type": "application/json" },
                    body: JSON.stringify({ email, phone, newPassword })
                });

            const data =
                await response.json();

            if (!response.ok) {

                errorBox.textContent =
                    data.message || "Password reset failed";

                return;

            }

            successBox.textContent =
                data.message || "Password reset successful. Please login.";

            document.getElementById("authForgotForm").reset();

        } catch (error) {

            errorBox.textContent =
                "Server not reachable. Please check your backend is running.";

        }

    });

}


/* Runs after a successful login OR signup response from the backend */

function completeAuthSuccess(data, mode) {

    setToken(data.token);

    setCurrentUser(data.user);

    /* Seed this user's profile page with the details they registered
       with, but only if they don't already have saved profile edits
       from a previous session on this browser */

    if (!getProfile()) {

        saveProfile({
            fullname: data.user.name || "",
            email: data.user.email || "",
            phone: data.user.phone || "",
            dob: data.user.dob ? data.user.dob.substring(0, 10) : "",
            address: data.user.address || ""
        });

    }

    closeAuthModal();

    updateCounts();

    updateWishlistButtons();

    applySidebarProfile();

    showWelcomeToast(data.user.name, mode);

    /* Direct navigation to Admin Dashboard if logged in as Admin */
    if (data.user && data.user.role === "admin") {
        setTimeout(function () {
            const adminUrl = isInPagesFolder() ? "admin.html" : "pages/admin.html";
            window.location.href = adminUrl;
        }, 900);
    }

}


/* Shows a small greeting toast for a couple of seconds after a
   successful login or signup, then fades out and removes itself */

function showWelcomeToast(name, mode) {

    const existing =
        document.getElementById("welcomeToast");

    if (existing) {

        existing.remove();

    }

    const firstName =
        name ? name.split(" ")[0] : "";

    const isSignup =
        mode === "signup";

    const line1 =
        isSignup
            ? "Welcome to the GreenLeaf family" + (firstName ? ", " + firstName : "") + "!"
            : "Welcome back" + (firstName ? ", " + firstName : "") + "!";

    const line2 =
        isSignup
            ? "Your account is ready -- let's find your first plant"
            : "Great to see you again -- happy shopping";

    const toast =
        document.createElement("div");

    toast.id = "welcomeToast";

    toast.innerHTML = `
        <div class="welcome-icon">
            <i class="fa-solid fa-seedling"></i>
        </div>
        <div>
            <p class="welcome-line1">${line1}</p>
            <p class="welcome-line2">${line2}</p>
        </div>
    `;

    document.body.appendChild(toast);

    requestAnimationFrame(function () {

        toast.classList.add("show");

    });

    setTimeout(function () {

        toast.classList.remove("show");

        setTimeout(function () {

            toast.remove();

        }, 400);

    }, 2500);

}


function closeAuthModal() {

    const overlay =
        document.getElementById("authModalOverlay");

    if (overlay) {

        overlay.remove();

    }

    document.body.classList.remove("auth-modal-open");

}


/* Called on every page load -- shows the auth modal only when
   nobody is logged in yet on this browser */

function initAuthGate() {

    if (!isLoggedIn()) {

        buildAuthModal();

    }

}


/* =====================================================
   PLANT DETAIL DATA
   (single source of truth for the 8 GreenLeaf plants)
   ===================================================== */

const PLANT_DETAILS = {

    "money-plant": {
        name: "Money Plant",
        category: "Indoor Plant",
        price: 299,
        rating: 4.5,
        image: "images/plants/money-plant.jpeg",
        description: "A trailing beauty with glossy, heart-shaped leaves, the Money Plant (Pothos) is one of the most popular indoor plants for good reason. It's practically unkillable, grows happily in water or soil, and is believed to bring good luck and prosperity into the home.",
        watering: "Water once every 7–10 days. Let the top inch of soil dry out between waterings to avoid root rot.",
        sunlight: "Thrives in bright, indirect light but tolerates low-light corners very well.",
        careInstructions: "Wipe the leaves occasionally to keep them dusk-free, trim leggy vines to encourage bushier growth, and feed with a diluted liquid fertilizer once a month during summer.",
        plantType: "Climbing / Trailing Vine (Foliage Plant)",
        suitablePlace: "Living rooms, office desks, hanging baskets and balconies",
        height: "30 cm – 2 m (climbs or trails with support)",
        potSize: "4–6 inch pot, repot as roots fill the container",
        careLevel: "Easy – Beginner Friendly",
        benefits: [
            "Natural Air Purifier: Absorbs volatile pollutants like formaldehyde, benzene, and xylene from indoor spaces.",
            "Vastu & Feng Shui Good Luck: Cherished as an auspicious plant believed to attract prosperity and positive energy.",
            "Soil or Hydroponic Growth: Flourishes effortlessly in either nutrient potting soil or a simple water glass vase.",
            "Adaptable to Low Light: Thrives in bright indirect light while gracefully tolerating shaded indoor corners.",
            "Resilient & Low Maintenance: Forgiving of irregular watering and adapts easily to standard room conditions.",
            "Effortless Propagation: Easy stem cuttings root rapidly in fresh water within two to three weeks.",
            "Versatile Décor Appeal: Elegant cascading vines look stunning on shelves, plant stands, and hanging baskets."
        ]
    },

    "snake-plant": {
        name: "Snake Plant",
        category: "Indoor Plant",
        price: 449,
        rating: 5.0,
        image: "images/plants/snake-plant.jpeg",
        description: "With tall, upright, sword-like leaves, the Snake Plant brings a striking architectural look to any room. It is one of the toughest houseplants around, tolerating dim light and irregular watering with ease.",
        watering: "Water every 2–3 weeks. Allow the soil to dry out completely between waterings — this plant hates soggy roots.",
        sunlight: "Adapts well from low light to bright indirect light.",
        careInstructions: "Avoid overwatering, dust the leaves occasionally so they can breathe, and repot only every 2–3 years since it prefers being slightly root-bound.",
        plantType: "Succulent (Foliage Plant)",
        suitablePlace: "Bedrooms, office desks and bathroom corners",
        height: "45 cm – 1.2 m",
        potSize: "6–8 inch pot with good drainage",
        careLevel: "Very Easy – Ideal for Beginners",
        benefits: [
            "Nighttime Oxygen Release: Utilizes CAM photosynthesis to release oxygen at night, making it ideal for bedrooms.",
            "Deep Toxin Filtration: Highly effective at removing harmful toxins like formaldehyde, toluene, and nitrogen oxides.",
            "Extreme Drought Tolerance: Stores abundant moisture within thick succulent leaves, requiring minimal watering.",
            "Tolerates Low Light & Neglect: Thrives in dim rooms, windowless offices, or bright indirect sunlit corners.",
            "Architectural Modern Look: Upright sword-like leaves provide sleek, sculptural elegance to contemporary interiors.",
            "Naturally Pest-Resistant: Hardy fibrous leaf surface naturally deters most common houseplant bugs.",
            "Long-Lived Companion: Known to survive and look majestic for decades with very little repotting required."
        ]
    },

    "jade-plant": {
        name: "Jade Plant",
        category: "Outdoor Plant",
        price: 399,
        rating: 4.0,
        image: "images/plants/jade-plant.jpeg",
        description: "The Jade Plant is a charming succulent shrub with thick, woody stems and glossy oval leaves. Often gifted as a symbol of friendship and good fortune, it slowly matures into a miniature tree-like form.",
        watering: "Water every 2 weeks. Let the soil dry out fully between waterings — it stores water in its leaves.",
        sunlight: "Full sun to bright light; 4–6 hours of direct sun outdoors keeps it compact and healthy.",
        careInstructions: "Use a well-draining succulent mix, prune to shape as it grows, and bring indoors or shelter it during frost or heavy rain.",
        plantType: "Succulent Shrub",
        suitablePlace: "Balconies, gardens, patios and sunny windowsills",
        height: "30 cm – 1.5 m (slow growing)",
        potSize: "6–10 inch pot with drainage holes",
        careLevel: "Easy",
        benefits: [
            "Symbol of Good Fortune: Revered as a friendship and money tree, symbolizing success and prosperity.",
            "Exceptional Drought Hardiness: Thick fleshy leaves store reservoir moisture, easily withstanding dry periods.",
            "Bonsai-Style Aesthetics: Naturally develops sturdy, wood-like miniature tree trunks over time.",
            "Remarkably Long Lifespan: A beloved heirloom succulent that can thrive and grow for decades.",
            "Loves Sunlit Spots: Shines on sunny balconies and terraces, developing charming reddish leaf edges in the sun.",
            "Simple Propagation: A single fallen leaf or stem clipping roots readily in sandy, well-draining soil.",
            "Compact Footprint: Fits neatly on compact tabletops, study desks, and sunny balcony ledges."
        ]
    },

    "outdoor-palm": {
        name: "Outdoor Palm",
        category: "Outdoor Plant",
        price: 599,
        rating: 4.0,
        image: "images/plants/outdoor-palm.jpeg",
        description: "This ornamental Outdoor Palm brings an instant tropical, resort-style feel to any garden or entrance with its tall stem and gracefully arching, feathery fronds.",
        watering: "Water 2–3 times a week in summer; reduce to once a week in cooler months. Keep the soil moist but never waterlogged.",
        sunlight: "Full sun to partial shade.",
        careInstructions: "Trim yellowing fronds regularly, feed with a palm-specific fertilizer during the growing season, and mulch around the base to retain moisture.",
        plantType: "Ornamental Palm Tree",
        suitablePlace: "Gardens, entrances, poolside areas and terraces",
        height: "1.5 m – 4 m+ (grows taller with age)",
        potSize: "12–16 inch pot, or plant directly in the ground",
        careLevel: "Moderate",
        benefits: [
            "Tropical Resort Ambiance: Lush arching fronds instantly add a breezy, holiday-resort look to outdoor areas.",
            "Grand Statement Centerpiece: Ideal for welcoming guests at main entrances, patio boundaries, and lawn borders.",
            "High Sun & Heat Resistance: Sturdy outdoor constitution handles intense tropical sunlight and heat effortlessly.",
            "Natural Privacy Screen: Dense clustering foliage offers soft outdoor shade and gentle privacy shielding.",
            "Low Pest Susceptibility: Resilient palm fronds rarely suffer from serious disease or garden insect issues.",
            "Adds Long-Term Landscape Value: Enhances home curb appeal with permanent, low-fuss lush greenery.",
            "Simple Maintenance: Occasional clipping of dry lower fronds keeps the green canopy fresh and tidy."
        ]
    },

    "rose": {
        name: "Rose Plant",
        category: "Flowering Plant",
        price: 349,
        rating: 4.0,
        image: "images/plants/rose.jpeg",
        description: "A timeless garden classic, the Rose Plant produces fragrant, colourful blooms that make any garden or balcony feel special. With the right care it flowers again and again through the season.",
        watering: "Water every 2–3 days, keeping the soil consistently moist. Water at the base to keep foliage dry and prevent fungal issues.",
        sunlight: "Full sun — at least 6 hours of direct sunlight daily for the best blooms.",
        careInstructions: "Deadhead spent flowers to encourage new blooms, prune during the dormant season, and feed monthly with a rose-specific fertilizer.",
        plantType: "Flowering Shrub",
        suitablePlace: "Garden beds, terrace pots and sunny balconies",
        height: "60 cm – 1.5 m",
        potSize: "10–12 inch pot",
        careLevel: "Moderate",
        benefits: [
            "Intensely Fragrant Blossoms: Fills balconies and patio gardens with sweet, timeless floral perfume.",
            "Repeat Seasonal Blooms: Regular deadheading encourages continuous waves of radiant fresh flowers.",
            "Attracts Garden Pollinators: Vibrant petals and nectar draw helpful bees and fluttering butterflies.",
            "Homegrown Fresh Cut Flowers: Snip your own fresh roses for tabletop vases and celebration bouquets.",
            "Perfect for Balcony Pots: Grows happily in medium 10–12 inch containers with proper sunlight and drainage.",
            "Timeless Emotional Symbol: Globally celebrated as an emblem of love, joy, and gracious hospitality.",
            "Rewarding Gardening Joy: Watching fresh buds open into layered petals brings daily satisfaction."
        ]
    },

    "hibiscus": {
        name: "Hibiscus",
        category: "Flowering Plant",
        price: 299,
        rating: 4.5,
        image: "images/plants/hibiscus.jpeg",
        description: "The Hibiscus is a vibrant tropical shrub known for its large, trumpet-shaped flowers. In warm climates it can bloom almost year-round, adding a bold splash of colour to gardens and balconies.",
        watering: "Water every 2 days in summer to keep the soil moist; reduce frequency in winter.",
        sunlight: "Full sun — 5–6 hours of direct light daily for the most abundant flowering.",
        careInstructions: "Prune after each flowering flush, feed with a potassium-rich fertilizer for stronger blooms, and check regularly for pests like aphids.",
        plantType: "Flowering Shrub",
        suitablePlace: "Gardens, balconies and sunny terraces",
        height: "1 m – 2.5 m",
        potSize: "10–14 inch pot",
        careLevel: "Moderate",
        benefits: [
            "Large Dramatic Blooms: Eye-catching tropical trumpet flowers create a stunning burst of vibrant color.",
            "Year-Round Blooming: Continues to produce vibrant blossoms across almost all seasons in sunny weather.",
            "Butterfly & Bird Attraction: Nectar-packed blooms invite hummingbirds and colorful butterflies into your garden.",
            "Herbal & Haircare Tradition: Fresh petals and leaves are prized in holistic hair oils and comforting herbal teas.",
            "Vigorous Flowering Hedge: Dense branched growth forms a lush, blooming border for terraces and pathways.",
            "Responds Eagerly to Pruning: Regular shaping promotes thicker branches and generates abundant new flower buds.",
            "Thrives in Direct Sun: Loves warmth and direct solar exposure, making it ideal for open sunny balconies."
        ]
    },

    "aloe-vera": {
        name: "Aloe Vera",
        category: "Medicinal Plant",
        price: 249,
        rating: 4.0,
        image: "images/plants/aloe-vera.jpeg",
        description: "Aloe Vera is a hardy succulent prized for the soothing gel inside its thick, fleshy leaves. A staple of home remedies and skincare, it's as practical as it is easy to grow.",
        watering: "Water every 2–3 weeks. Let the soil dry out completely between waterings — this plant stores its own water.",
        sunlight: "Bright indirect to direct light; a few hours of gentle morning sun works best.",
        careInstructions: "Plant in a well-draining, sandy potting mix, avoid overwatering, and separate offset 'pups' from the base to propagate new plants.",
        plantType: "Succulent (Medicinal)",
        suitablePlace: "Kitchen gardens, sunny windowsills and balconies",
        height: "30 cm – 60 cm",
        potSize: "6–8 inch pot with drainage",
        careLevel: "Very Easy",
        benefits: [
            "Pure Soothing Plant Gel: Fresh leaf gel provides instant cooling relief for sunburns, minor cuts, and dry skin.",
            "DIY Beauty & Haircare Hero: Excellent all-natural base for hydrating face masks, skin moisturizers, and hair conditioners.",
            "Indoor Air Quality Booster: Absorbs airborne pollutants and continuously releases clean oxygen into the room.",
            "Unmatched Drought Survival: Water-storing gel leaves allow the plant to thrive even if forgotten for weeks.",
            "Multiplies Naturally: Regularly sprouts baby 'pup' offsets around its base for easy replanting or gifting.",
            "Compact Kitchen Garden Choice: Sits conveniently on windowsills, balcony tables, or bright patio shelves.",
            "Immune to Common Pests: Bitter natural latex and tough skin make it naturally resistant to typical garden bugs."
        ]
    },

    "tulsi": {
        name: "Tulsi",
        category: "Medicinal Plant",
        price: 149,
        rating: 5.0,
        image: "images/plants/tulsi.jpeg",
        description: "Tulsi, or Holy Basil, is a fragrant, sacred herb found in most Indian households. Its aromatic leaves are used in teas and home remedies, and the plant is easy to grow in a small courtyard pot.",
        watering: "Water daily or every alternate day, keeping the soil consistently moist but never waterlogged.",
        sunlight: "Full sun to partial sun — 4–6 hours of direct light daily.",
        careInstructions: "Pinch off flowering buds to keep the leaves tender and flavourful, harvest leaves regularly to encourage bushier growth, and use a well-draining pot.",
        plantType: "Aromatic Herb (Medicinal)",
        suitablePlace: "Courtyards, balconies, kitchen gardens and near entrances",
        height: "30 cm – 60 cm",
        potSize: "8–10 inch pot",
        careLevel: "Easy",
        benefits: [
            "Sacred & Auspicious Tradition: Revered as Holy Basil, bringing peace, positive spiritual energy, and cultural grace.",
            "Immunity-Boosting Herbal Brew: Fresh leaves brew delicious restorative teas to soothe throats and relieve seasonal fatigue.",
            "Natural Mosquito Deterrent: Distinct aromatic essential oils in the foliage naturally help repel mosquitoes and insects.",
            "Refreshing Herbal Fragrance: Releases a crisp, purifying aroma that cleanses the surrounding atmosphere.",
            "Encourages Bushy Leaf Growth: Regular leaf harvesting and bud pinching promote a thick, verdant green canopy.",
            "Thrives in Courtyard Pots: Perfect for decorative terracotta planters in sunny courtyards, balconies, and entryways.",
            "Centuries of Ayurvedic Esteem: Celebrated as the 'Queen of Herbs' in traditional wellness for vitality and balance."
        ]
    }

};


/* =====================================================
   PLANT DETAIL PAGE HELPERS
   ===================================================== */

/* True when the current page lives inside the /pages/ folder */

function isInPagesFolder() {

    return (
        window.location.pathname.indexOf("/pages/") !== -1
    );

}


/* Builds a correct relative link to the detail page
   regardless of whether we're at the site root or inside /pages/ */

function getDetailUrl(id) {

    const base =
        isInPagesFolder()
            ? ""
            : "pages/";

    return (
        base +
        "plant-detail.html?id=" +
        encodeURIComponent(id)
    );

}


/* Builds the star-rating icon markup used across the site */

function renderStars(rating) {

    let html = "";

    const fullStars =
        Math.floor(rating);

    const hasHalf =
        rating - fullStars >= 0.5;

    for (let i = 0; i < fullStars; i++) {

        html +=
            '<i class="fa-solid fa-star"></i>';

    }

    if (hasHalf) {

        html +=
            '<i class="fa-solid fa-star-half-stroke"></i>';

    }

    const filled =
        fullStars + (hasHalf ? 1 : 0);

    for (let i = filled; i < 5; i++) {

        html +=
            '<i class="fa-regular fa-star"></i>';

    }

    return html;

}


/* Builds one plant-card block (used for "You Might Also Like") --
   identical markup to the cards elsewhere on the site so all the
   existing add-to-cart / wishlist / navigate handlers just work */

function createPlantCardHTML(id, plant) {

    const imgSrc = resolvePlantImageSrc(plant.image);
    const topImgSrc = plant.topViewImage ? resolvePlantImageSrc(plant.topViewImage) : "";
    const ratingVal = Number(plant.rating) || 4.5;
    const stock = plant.stock_quantity !== undefined && plant.stock_quantity !== null ? Number(plant.stock_quantity) : 25;
    const isSoldOut = stock <= 0;
    const isLowStock = stock > 0 && stock <= 5;

    let stockBadgeHTML = "";
    if (isSoldOut) {
        stockBadgeHTML = '<span class="card-stock-badge out" style="position: absolute; top: 12px; left: 12px; background: #dc2626; color: white; padding: 3px 8px; border-radius: 6px; font-size: 11px; font-weight: 800; z-index: 3; box-shadow: 0 2px 6px rgba(220,38,38,0.3);">Sold Out</span>';
    } else if (isLowStock) {
        stockBadgeHTML = `<span class="card-stock-badge low" style="position: absolute; top: 12px; left: 12px; background: #ea580c; color: white; padding: 3px 8px; border-radius: 6px; font-size: 11px; font-weight: 800; z-index: 3; box-shadow: 0 2px 6px rgba(234,88,12,0.3);">Only ${stock} left!</span>`;
    }

    return `
        <div class="plant-card ${isSoldOut ? 'sold-out' : ''}" data-plant-id="${id}" data-top-image="${topImgSrc}" data-stock="${stock}" style="position: relative;">
            ${stockBadgeHTML}
            <button class="wishlist-btn">
                <i class="fa-regular fa-heart"></i>
            </button>

            <div class="plant-image">
                <img src="${imgSrc}" alt="${plant.name}" ${topImgSrc ? `data-top-src="${topImgSrc}"` : ""} loading="lazy">
            </div>

            <div class="plant-info">

                <small>${plant.category}</small>

                <h3>${plant.name}</h3>

                <div class="rating">
                    ${renderStars(ratingVal)}
                    <span>(${ratingVal.toFixed(1)})</span>
                </div>

                <div class="plant-bottom">

                    <strong>₹${plant.price}</strong>

                    <button class="add-cart-btn" ${isSoldOut ? 'disabled style="opacity: 0.5; cursor: not-allowed;"' : ''}>
                        <i class="fa-solid fa-cart-plus"></i>
                        ${isSoldOut ? 'Sold Out' : 'Add'}
                    </button>

                </div>

            </div>

        </div>
    `;

}


/* =====================================================
   RELATED PLANT SUGGESTIONS -- CATEGORY BASED
   Logic:
   1. The currently opened plant NEVER appears in suggestions.
   2. Show remaining plants from the SAME category as current plant.
   3. After those, show ONLY 1 plant from the NEXT category in cycle:
      Indoor -> Outdoor -> Flowering -> Medicinal -> back to Indoor.
   ===================================================== */

function getCategoryGroupKey(catStr) {
    const s = String(catStr || "").toLowerCase();
    if (s.includes("indoor")) return "indoor";
    if (s.includes("outdoor")) return "outdoor";
    if (s.includes("flowering")) return "flowering";
    if (s.includes("medicinal")) return "medicinal";
    return "indoor";
}

function getNextCategoryGroup(catKey) {
    const order = ["indoor", "outdoor", "flowering", "medicinal"];
    const idx = order.indexOf(catKey);
    if (idx === -1) return "indoor";
    return order[(idx + 1) % order.length];
}

function getAllStorePlantsList() {
    const seen = new Set();
    const list = [];

    // 1. Try localStorage cache
    try {
        const cached = JSON.parse(localStorage.getItem("greenleaf_plants_cache") || "[]");
        if (Array.isArray(cached) && cached.length > 0) {
            cached.forEach(function (p) {
                if (p && p.id && !seen.has(p.id)) {
                    seen.add(p.id);
                    list.push(normalizePlantApiData(p));
                }
            });
        }
    } catch (e) {}

    // 2. Also incorporate PLANT_DETAILS entries
    Object.keys(PLANT_DETAILS).forEach(function (k) {
        const p = PLANT_DETAILS[k];
        if (p && p.id && !seen.has(p.id)) {
            seen.add(p.id);
            list.push(p);
        }
    });

    return list;
}

function renderRelatedPlants(currentId) {
    const container = document.getElementById("relatedPlants");
    if (!container) {
        return;
    }

    const allPlants = getAllStorePlantsList();
    if (allPlants.length === 0) {
        return;
    }

    // Identify the currently opened plant
    const normCurrentId = String(currentId || "").toLowerCase().trim();
    let currentPlant = PLANT_DETAILS[currentId];
    if (!currentPlant) {
        currentPlant = allPlants.find(function (p) {
            const pid = String(p.id || "").toLowerCase().trim();
            const pname = String(p.name || "").toLowerCase().trim();
            return pid === normCurrentId || pname === normCurrentId;
        });
    }

    const currentPlantName = currentPlant ? String(currentPlant.name || "").toLowerCase().trim() : "";
    const currentCatKey = currentPlant ? getCategoryGroupKey(currentPlant.category) : "indoor";
    const nextCatKey = getNextCategoryGroup(currentCatKey);

    // 1. Filter out currently opened plant completely
    const otherPlants = allPlants.filter(function (p) {
        const pid = String(p.id || "").toLowerCase().trim();
        const pname = String(p.name || "").toLowerCase().trim();
        if (normCurrentId && (pid === normCurrentId || pname === normCurrentId)) {
            return false;
        }
        if (currentPlantName && pname === currentPlantName) {
            return false;
        }
        return true;
    });

    // 2. Remaining plants from SAME category
    const sameCategoryPlants = otherPlants.filter(function (p) {
        return getCategoryGroupKey(p.category) === currentCatKey;
    });

    // 3. Exactly 1 plant from NEXT category
    const nextCategoryPlants = otherPlants.filter(function (p) {
        return getCategoryGroupKey(p.category) === nextCatKey;
    });

    // 4. Combine in exact order: Same category first, then 1 from next category
    const suggestions = sameCategoryPlants.concat(nextCategoryPlants.slice(0, 1));

    // 5. Render cards using existing card markup
    let html = "";
    suggestions.forEach(function (plant) {
        html += createPlantCardHTML(plant.id, plant);
    });

    container.innerHTML = html;

    if (typeof updateWishlistButtons === "function") {
        updateWishlistButtons();
    }
}


/* Adds `qty` units of a product to the cart in a single update
   (avoids firing the "added to cart" alert multiple times) */

function addProductToCartWithQty(product, qty) {

    if (!product || qty < 1) {

        return;

    }

    let cart =
        getCart();

    const existing =
        cart.find(function (item) {

            return item.id === product.id;

        });

    if (existing) {

        existing.quantity += qty;

    } else {

        cart.push({

            id: product.id,
            name: product.name,
            price: product.price,
            image: product.image,
            category: product.category,
            quantity: qty

        });

    }

    saveCart(cart);
    updateCounts();

    alert(
        product.name +
        " added to cart 🛒"
    );

}


/* Main render for the dynamic plant detail page */

/* Builds a "different angle" image path for a plant.
   angleNumber 1 -> images/plants/money-plant.jpeg -> images/diff_angle/money-plant-diffangle.jpeg
   angleNumber 2 -> images/plants/money-plant.jpeg -> images/diff_angle/money-plant-diffangle2.jpeg */
function getDiffAngleImagePath(imagePath, angleNumber) {

    const parts = imagePath.split("/");
    const filename = parts[parts.length - 1];
    const dotIndex = filename.lastIndexOf(".");
    const base = filename.substring(0, dotIndex);
    const ext = filename.substring(dotIndex);

    const suffix =
        angleNumber && angleNumber > 1 ? "-diffangle" + angleNumber : "-diffangle";

    return "images/diff_angle/" + base + suffix + ext;

}

function renderPlantDetail() {

    const container =
        document.getElementById("plantDetailContainer");

    if (!container) {

        return;

    }

    const params =
        new URLSearchParams(window.location.search);

    const rawId =
        params.get("id");

    if (!rawId) {
        return;
    }

    const id = rawId.trim();

    // 1. Direct memory lookup
    let plant = PLANT_DETAILS[id];

    // 2. Memory lookup by slug or cleaned key
    if (!plant) {
        const lowerSearch = id.toLowerCase().replace(/[^a-z0-9]/g, "");
        for (const k of Object.keys(PLANT_DETAILS)) {
            const lowerK = k.toLowerCase().replace(/[^a-z0-9]/g, "");
            const lowerName = (PLANT_DETAILS[k].name || "").toLowerCase().replace(/[^a-z0-9]/g, "");
            if (lowerK === lowerSearch || lowerName === lowerSearch || (lowerSearch.length > 3 && (lowerK.includes(lowerSearch) || lowerSearch.includes(lowerK)))) {
                plant = PLANT_DETAILS[k];
                break;
            }
        }
    }

    // 3. LocalStorage cached plants lookup (works even offline or file://)
    if (!plant) {
        try {
            const cachedList = JSON.parse(localStorage.getItem("greenleaf_plants_cache") || "[]");
            if (Array.isArray(cachedList) && cachedList.length > 0) {
                const lowerSearch = id.toLowerCase().replace(/[^a-z0-9]/g, "");
                const matched = cachedList.find(function (p) {
                    const pid = String(p.id || "").toLowerCase().replace(/[^a-z0-9]/g, "");
                    const pname = String(p.name || "").toLowerCase().replace(/[^a-z0-9]/g, "");
                    return pid === lowerSearch || pname === lowerSearch || (lowerSearch.length > 3 && (pid.includes(lowerSearch) || lowerSearch.includes(pid)));
                });
                if (matched) {
                    plant = normalizePlantApiData(matched);
                    PLANT_DETAILS[id] = plant;
                    PLANT_DETAILS[matched.id] = plant;
                }
            }
        } catch (e) {}
    }

    // 4. Fetch from Backend API
    if (!plant) {

        fetch(`${API_BASE_URL}/api/plants/` + encodeURIComponent(id))
            .then(function (res) { return res.json(); })
            .then(function (data) {
                if (data.success && data.plant) {
                    const normalized = normalizePlantApiData(data.plant);
                    PLANT_DETAILS[id] = normalized;
                    PLANT_DETAILS[data.plant.id] = normalized;
                    renderPlantDetail();
                } else {
                    // Fallback to fetch full catalog to find matching plant
                    fetch(`${API_BASE_URL}/api/plants?all=true`)
                        .then(function (r) { return r.json(); })
                        .then(function (allData) {
                            if (allData.success && Array.isArray(allData.plants)) {
                                const lowerSearch = id.toLowerCase().replace(/[^a-z0-9]/g, "");
                                const matched = allData.plants.find(function (p) {
                                    const pid = String(p.id || "").toLowerCase().replace(/[^a-z0-9]/g, "");
                                    const pname = String(p.name || "").toLowerCase().replace(/[^a-z0-9]/g, "");
                                    return pid === lowerSearch || pname === lowerSearch || (lowerSearch.length > 3 && (pid.includes(lowerSearch) || lowerSearch.includes(pid)));
                                });
                                if (matched) {
                                    const norm = normalizePlantApiData(matched);
                                    PLANT_DETAILS[id] = norm;
                                    PLANT_DETAILS[matched.id] = norm;
                                    renderPlantDetail();
                                } else {
                                    renderPlantNotFound(container);
                                }
                            } else {
                                renderPlantNotFound(container);
                            }
                        })
                        .catch(function () {
                            renderPlantNotFound(container);
                        });
                }
            })
            .catch(function () {
                // If single plant endpoint failed, try catalog search
                fetch(`${API_BASE_URL}/api/plants?all=true`)
                    .then(function (r) { return r.json(); })
                    .then(function (allData) {
                        if (allData.success && Array.isArray(allData.plants)) {
                            const lowerSearch = id.toLowerCase().replace(/[^a-z0-9]/g, "");
                            const matched = allData.plants.find(function (p) {
                                const pid = String(p.id || "").toLowerCase().replace(/[^a-z0-9]/g, "");
                                const pname = String(p.name || "").toLowerCase().replace(/[^a-z0-9]/g, "");
                                return pid === lowerSearch || pname === lowerSearch || (lowerSearch.length > 3 && (pid.includes(lowerSearch) || lowerSearch.includes(pid)));
                            });
                            if (matched) {
                                const norm = normalizePlantApiData(matched);
                                PLANT_DETAILS[id] = norm;
                                PLANT_DETAILS[matched.id] = norm;
                                renderPlantDetail();
                            } else {
                                renderPlantNotFound(container);
                            }
                        } else {
                            renderPlantNotFound(container);
                        }
                    })
                    .catch(function () {
                        renderPlantNotFound(container);
                    });
            });

        return;

    }

    document.title =
        plant.name + " | GreenLeaf";

    const mainImgResolved = resolvePlantImageSrc(plant.image);
    const topImgToResolve = plant.topViewImage || getDiffAngleImagePath(plant.image, 1);
    const diffImgResolved = resolvePlantImageSrc(topImgToResolve);

    const product = {

        id: id,
        name: plant.name,
        price: plant.price,
        image: new URL(mainImgResolved, window.location.href).href,
        diffImage: new URL(diffImgResolved, window.location.href).href,
        category: plant.category

    };

    const benefitsHTML =
        plant.benefits
            .map(function (b) {
                const colonIdx = b.indexOf(":");
                if (colonIdx !== -1) {
                    const title = b.substring(0, colonIdx).trim();
                    const desc = b.substring(colonIdx + 1).trim();
                    return `
                        <li class="benefit-item">
                            <div class="benefit-icon"><i class="fa-solid fa-circle-check"></i></div>
                            <div class="benefit-body">
                                <strong>${title}</strong>
                                <p>${desc}</p>
                            </div>
                        </li>
                    `;
                }
                return `
                    <li class="benefit-item">
                        <div class="benefit-icon"><i class="fa-solid fa-circle-check"></i></div>
                        <div class="benefit-body">
                            <p>${b}</p>
                        </div>
                    </li>
                `;
            })
            .join("");

    container.innerHTML = `

        <div class="detail-grid">

            <div class="detail-left">

                <div class="detail-image-box">

                    <div class="detail-thumb-list">

                        <button type="button" class="detail-thumb active" data-img="${product.image}" data-index="0" title="View fullscreen">
                            <img src="${product.image}" alt="${plant.name}">
                        </button>

                        <button type="button" class="detail-thumb" data-img="${product.diffImage}" data-index="1" title="View fullscreen">
                            <img src="${product.diffImage}" alt="${plant.name} different angle" onerror="this.closest('.detail-thumb').style.display='none'">
                        </button>

                    </div>

                    <div class="detail-main-img-wrap" id="detailMainImgWrap" title="Click to view fullscreen">
                        <img id="detailMainImage" src="${product.image}" alt="${plant.name}">
                        ${(function() {
                            const showPetBadge = plant.pet_safety_badge !== undefined && plant.pet_safety_badge !== null ? Number(plant.pet_safety_badge) !== 0 : true;
                            if (!showPetBadge) return "";
                            if (plant.is_pet_safe) {
                                return `
                                    <div class="pdp-image-pet-badge pet-safe" title="100% Non-Toxic and Safe for Dogs & Cats">
                                        <i class="fa-solid fa-shield-dog"></i>
                                        <span>Pet Safe</span>
                                    </div>
                                `;
                            } else {
                                return `
                                    <div class="pdp-image-pet-badge not-safe" title="Not Pet Safe: Keep out of reach of pets">
                                        <i class="fa-solid fa-triangle-exclamation"></i>
                                        <span>Not Safe</span>
                                    </div>
                                `;
                            }
                        })()}
                        <span class="img-zoom-hint"><i class="fa-solid fa-expand"></i> Click to expand</span>
                    </div>

                </div>

                <div class="detail-care-box">
                    <div class="card-header-bar">
                        <div class="card-title-wrap">
                            <span class="card-icon-badge"><i class="fa-solid fa-hand-holding-heart"></i></span>
                            <h3>Care Instructions</h3>
                        </div>
                        <span class="card-tag">Pro Tips</span>
                    </div>
                    <p class="care-text">${plant.careInstructions}</p>
                    <div class="care-quick-tags">
                        <span class="care-tag-item"><i class="fa-solid fa-droplet"></i> Regular check</span>
                        <span class="care-tag-item"><i class="fa-solid fa-sun"></i> Proper light</span>
                        <span class="care-tag-item"><i class="fa-solid fa-shield-heart"></i> Gentle care</span>
                    </div>
                </div>

                <div class="detail-specs-box">
                    <div class="card-header-bar">
                        <div class="card-title-wrap">
                            <span class="card-icon-badge specs-badge"><i class="fa-solid fa-list-check"></i></span>
                            <h3>Plant Specifications</h3>
                        </div>
                        <span class="card-tag">Full Details</span>
                    </div>

                    <div class="spec-grid">

                        <div class="spec-item">
                            <div class="spec-icon-wrap"><i class="fa-solid fa-droplet"></i></div>
                            <div class="spec-text-wrap">
                                <span class="spec-label">Watering</span>
                                <p class="spec-val">${plant.watering}</p>
                            </div>
                        </div>

                        <div class="spec-item">
                            <div class="spec-icon-wrap"><i class="fa-solid fa-sun"></i></div>
                            <div class="spec-text-wrap">
                                <span class="spec-label">Sunlight</span>
                                <p class="spec-val">${plant.sunlight}</p>
                            </div>
                        </div>

                        <div class="spec-item">
                            <div class="spec-icon-wrap"><i class="fa-solid fa-seedling"></i></div>
                            <div class="spec-text-wrap">
                                <span class="spec-label">Plant Type</span>
                                <p class="spec-val">${plant.plantType}</p>
                            </div>
                        </div>

                        <div class="spec-item">
                            <div class="spec-icon-wrap"><i class="fa-solid fa-house"></i></div>
                            <div class="spec-text-wrap">
                                <span class="spec-label">Suitable Place</span>
                                <p class="spec-val">${plant.suitablePlace}</p>
                            </div>
                        </div>

                        <div class="spec-item">
                            <div class="spec-icon-wrap"><i class="fa-solid fa-ruler-vertical"></i></div>
                            <div class="spec-text-wrap">
                                <span class="spec-label">Height / Size</span>
                                <p class="spec-val">${plant.height}</p>
                            </div>
                        </div>

                        <div class="spec-item">
                            <div class="spec-icon-wrap"><i class="fa-solid fa-circle-dot"></i></div>
                            <div class="spec-text-wrap">
                                <span class="spec-label">Pot Size</span>
                                <p class="spec-val">${plant.potSize}</p>
                            </div>
                        </div>

                        <div class="spec-item">
                            <div class="spec-icon-wrap"><i class="fa-solid fa-hand-sparkles"></i></div>
                            <div class="spec-text-wrap">
                                <span class="spec-label">Care Level</span>
                                <p class="spec-val">${plant.careLevel}</p>
                            </div>
                        </div>

                        <div class="spec-item">
                            <div class="spec-icon-wrap"><i class="fa-solid fa-shield-dog"></i></div>
                            <div class="spec-text-wrap">
                                <span class="spec-label">Pet Safety</span>
                                <p class="spec-val">${plant.is_pet_safe ? '<span style="color: #15803d; font-weight: 700;">🐾 100% Non-Toxic & Pet-Safe</span>' : '<span style="color: #c2410c; font-weight: 700;">⚠️ Keep Away from Curious Pets</span>'}</p>
                            </div>
                        </div>

                    </div>

                </div>

            </div>

            <div class="detail-info">

                <small class="detail-category"><i class="fa-solid fa-leaf"></i> ${plant.category}</small>

                <h1 class="detail-title">${plant.name}</h1>

                <div class="rating detail-rating">
                    ${renderStars(plant.rating)}
                    <span>(${plant.rating.toFixed(1)})</span>
                    <span class="verified-tag">• Verified Quality</span>
                </div>

                <div class="detail-price-row">
                    <strong class="detail-price">₹${plant.price}</strong>
                    <span class="detail-tax-note">Inclusive of all taxes</span>
                </div>

                ${(function() {
                    const stock = plant.stock_quantity !== undefined && plant.stock_quantity !== null ? Number(plant.stock_quantity) : 25;
                    if (stock <= 0) {
                        return `<div class="stock-status-pill out" style="display: inline-flex; align-items: center; gap: 6px; background: #fee2e2; color: #dc2626; padding: 6px 14px; border-radius: 8px; font-size: 13px; font-weight: 700; margin: 4px 0 14px;"><i class="fa-solid fa-circle-xmark"></i> Sold Out</div>`;
                    } else if (stock <= 5) {
                        return `<div class="stock-status-pill low" style="display: inline-flex; align-items: center; gap: 6px; background: #ffedd5; color: #c2410c; padding: 6px 14px; border-radius: 8px; font-size: 13px; font-weight: 700; margin: 4px 0 14px;"><i class="fa-solid fa-triangle-exclamation"></i> Only ${stock} left in stock – order soon</div>`;
                    } else {
                        return `<div class="stock-status-pill in" style="display: inline-flex; align-items: center; gap: 6px; background: #ecfdf5; color: #059669; padding: 6px 14px; border-radius: 8px; font-size: 13px; font-weight: 700; margin: 4px 0 14px;"><i class="fa-solid fa-circle-check"></i> In Stock (${stock} available)</div>`;
                    }
                })()}

                <p class="detail-description">${plant.description}</p>

                <div class="qty-row">

                    <span class="qty-label">Quantity</span>

                    <div class="qty-selector">
                        <button type="button" class="qty-btn" id="qtyMinus">−</button>
                        <input type="text" id="detailQty" value="1" readonly>
                        <button type="button" class="qty-btn" id="qtyPlus">+</button>
                    </div>

                </div>

                <div class="detail-actions">

                    <div class="detail-actions-row">
                        <button class="btn primary-btn" id="detailAddCartBtn" ${(plant.stock_quantity !== undefined && plant.stock_quantity <= 0) ? 'disabled style="opacity: 0.5; cursor: not-allowed;"' : ''}>
                            <i class="fa-solid fa-cart-plus"></i>
                            ${(plant.stock_quantity !== undefined && plant.stock_quantity <= 0) ? 'Sold Out' : 'Add to Cart'}
                        </button>

                        <button class="btn secondary-btn wishlist-detail-btn" id="detailWishlistBtn" title="Add to Wishlist">
                            <i class="fa-regular fa-heart"></i>
                        </button>
                    </div>

                    <button class="btn buy-now-btn" id="detailBuyNowBtn" ${(plant.stock_quantity !== undefined && plant.stock_quantity <= 0) ? 'disabled style="opacity: 0.5; cursor: not-allowed;"' : ''}>
                        <i class="fa-solid fa-bolt"></i>
                        ${(plant.stock_quantity !== undefined && plant.stock_quantity <= 0) ? 'Sold Out' : 'Buy Now'}
                    </button>

                </div>

                <div class="detail-benefits-box">
                    <div class="card-header-bar">
                        <div class="card-title-wrap">
                            <span class="card-icon-badge star-badge"><i class="fa-solid fa-star"></i></span>
                            <h3>Benefits &amp; Key Features</h3>
                        </div>
                        <span class="card-tag">${plant.benefits.length} Highlights</span>
                    </div>
                    <ul class="benefits-list">
                        ${benefitsHTML}
                    </ul>
                </div>

            </div>

        </div>

    `;


    /* ---------- Breadcrumb (Home / Category / Product) ---------- */

    renderDetailBreadcrumb(plant);


    /* ---------- Image thumbnails + fullscreen lightbox ---------- */

    const detailMainImage =
        document.getElementById("detailMainImage");

    const detailThumbs =
        document.querySelectorAll(".detail-thumb");

    /* Gallery only includes thumbs whose image actually loaded
       (the "different angle" image is hidden via onerror above) */

    const getGalleryImages = function () {

        return Array.from(detailThumbs).filter(function (t) {

            return t.style.display !== "none";

        });

    };

    /* Thumbnail clicks only swap the main image -- fullscreen only
       opens from clicking the main image itself (see detailMainImgWrap below) */

    detailThumbs.forEach(function (thumb) {

        thumb.addEventListener("click", function () {

            detailThumbs.forEach(function (t) {
                t.classList.remove("active");
            });

            thumb.classList.add("active");

            detailMainImage.src = thumb.dataset.img;

        });

    });

    const detailMainImgWrap =
        document.getElementById("detailMainImgWrap");

    if (detailMainImgWrap) {

        detailMainImgWrap.addEventListener("click", function () {

            const gallery =
                getGalleryImages();

            const activeThumb =
                document.querySelector(".detail-thumb.active");

            const galleryIndex =
                activeThumb ? gallery.indexOf(activeThumb) : 0;

            openImageLightbox(gallery, galleryIndex >= 0 ? galleryIndex : 0);

        });

    }

    /* ---------- Dynamic Specific Plant Offer Badge ---------- */
    checkAndRenderPlantOffer(product.id, plant);


    /* ---------- Prev / Next product within the same category ---------- */

    setupCategoryNavigation(id, plant);


    /* ---------- Quantity selector ---------- */

    const qtyInput =
        document.getElementById("detailQty");

    const qtyMinusBtn =
        document.getElementById("qtyMinus");

    /* At quantity 1 the "-" button is fully disabled (no hover/click) */

    const updateQtyMinusState = function () {

        const qty =
            parseInt(qtyInput.value, 10) || 1;

        qtyMinusBtn.disabled = qty <= 1;

    };

    updateQtyMinusState();

    qtyMinusBtn.addEventListener("click", function () {

        let qty =
            parseInt(qtyInput.value, 10) || 1;

        if (qty > 1) {

            qty -= 1;

        }

        qtyInput.value = qty;

        updateQtyMinusState();

    });

    document
        .getElementById("qtyPlus")
        .addEventListener("click", function () {

            let qty =
                parseInt(qtyInput.value, 10) || 1;

            qty += 1;

            qtyInput.value = qty;

            updateQtyMinusState();

        });


    /* ---------- Add to Cart ---------- */

    document
        .getElementById("detailAddCartBtn")
        .addEventListener("click", function () {

            const qty =
                parseInt(qtyInput.value, 10) || 1;

            addProductToCartWithQty(product, qty);

        });


    /* ---------- Wishlist ---------- */

    const wishlistBtn =
        document.getElementById("detailWishlistBtn");

    const wishlist =
        getWishlist();

    const alreadyWishlisted =
        wishlist.some(function (item) {

            return item.id === product.id;

        });

    if (alreadyWishlisted) {

        wishlistBtn.classList.add("active");

        wishlistBtn.innerHTML =
            '<i class="fa-solid fa-heart"></i>';

    }

    wishlistBtn.addEventListener("click", function () {

        toggleProductWishlist(
            product,
            wishlistBtn
        );

        /* toggleProductWishlist swaps the icon only -- keep icon-only, no label */

        const icon =
            wishlistBtn.classList.contains("active")
                ? '<i class="fa-solid fa-heart"></i>'
                : '<i class="fa-regular fa-heart"></i>';

        wishlistBtn.innerHTML =
            icon;

    });


    /* ---------- Buy Now (Direct Single Item Checkout) ---------- */

    document
        .getElementById("detailBuyNowBtn")
        .addEventListener("click", function () {

            const qty =
                parseInt(qtyInput.value, 10) || 1;

            if (plant.stock_quantity !== undefined && plant.stock_quantity <= 0) {
                alert(`Sorry, "${plant.name}" is currently Sold Out.`);
                return;
            }

            // Save ONLY this direct single product for instant checkout
            const directItem = [{
                id: product.id,
                name: product.name,
                price: product.price,
                image: product.image,
                category: product.category || "Plant",
                quantity: qty
            }];
            sessionStorage.setItem("greenleafBuyNowItem", JSON.stringify(directItem));

            if (!isLoggedIn()) {
                window.location.href = "login.html?redirect=checkout.html";
            } else {
                window.location.href = "checkout.html";
            }

        });


    /* ---------- You Might Also Like ---------- */

    renderRelatedPlants(id);


    /* ---------- Related plants carousel arrows ---------- */

    const relatedTrack =
        document.getElementById("relatedPlants");

    const relatedPrevBtn =
        document.getElementById("relatedPrevBtn");

    const relatedNextBtn =
        document.getElementById("relatedNextBtn");

    if (relatedTrack && relatedPrevBtn && relatedNextBtn) {

        const scrollRelated = function (direction) {

            const card =
                relatedTrack.querySelector(".plant-card");

            const cardWidth =
                card
                    ? card.getBoundingClientRect().width + 22
                    : 260;

            relatedTrack.scrollBy({
                left: direction * cardWidth * 2,
                behavior: "smooth"
            });

        };

        relatedPrevBtn.addEventListener("click", function () {

            scrollRelated(-1);

        });

        relatedNextBtn.addEventListener("click", function () {

            scrollRelated(1);

        });

    }

}


/* =====================================================
   BREADCRUMB (Home / Category / Product)
   ===================================================== */

function renderDetailBreadcrumb(plant) {

    const breadcrumbEl =
        document.getElementById("detailBreadcrumb");

    if (!breadcrumbEl) {

        return;

    }

    const homeHref =
        isInPagesFolder() ? "../index.html" : "index.html";

    const categoryHref =
        isInPagesFolder() ? "plants.html" : "pages/plants.html";

    breadcrumbEl.innerHTML = `
        <a href="${homeHref}">Home</a>
        <i class="fa-solid fa-chevron-right"></i>
        <a href="${categoryHref}">${plant.category}</a>
        <i class="fa-solid fa-chevron-right"></i>
        <span class="breadcrumb-current">${plant.name}</span>
    `;

}


/* =====================================================
   FULLSCREEN IMAGE LIGHTBOX
   ===================================================== */

let lightboxGallery = [];
let lightboxIndex = 0;

function showLightboxImage() {

    const lightboxImage =
        document.getElementById("lightboxImage");

    const thumb =
        lightboxGallery[lightboxIndex];

    if (!lightboxImage || !thumb) {

        return;

    }

    lightboxImage.src = thumb.dataset.img;
    lightboxImage.alt = thumb.querySelector("img") ? thumb.querySelector("img").alt : "";

    /* highlight the matching thumbnail behind the lightbox too */

    document.querySelectorAll(".detail-thumb").forEach(function (t) {

        t.classList.toggle("active", t === thumb);

    });

    const detailMainImage =
        document.getElementById("detailMainImage");

    if (detailMainImage) {

        detailMainImage.src = thumb.dataset.img;

    }

    /* hide nav arrows entirely when there's only one image */

    const singleImage =
        lightboxGallery.length <= 1;

    const prevBtn =
        document.getElementById("lightboxPrevBtn");

    const nextBtn =
        document.getElementById("lightboxNextBtn");

    if (prevBtn) prevBtn.style.display = singleImage ? "none" : "flex";
    if (nextBtn) nextBtn.style.display = singleImage ? "none" : "flex";

}

function openImageLightbox(gallery, startIndex) {

    const overlay =
        document.getElementById("imageLightboxOverlay");

    if (!overlay || !gallery || gallery.length === 0) {

        return;

    }

    lightboxGallery = gallery;
    lightboxIndex = startIndex || 0;

    showLightboxImage();

    overlay.classList.add("show");

}

function closeImageLightbox() {

    const overlay =
        document.getElementById("imageLightboxOverlay");

    if (overlay) {

        overlay.classList.remove("show");

    }

}

function lightboxStep(direction) {

    if (lightboxGallery.length === 0) {

        return;

    }

    lightboxIndex =
        (lightboxIndex + direction + lightboxGallery.length) % lightboxGallery.length;

    showLightboxImage();

}

/* Lightbox controls are wired once on page load since the overlay
   markup itself is static (it lives in plant-detail.html) */

function initImageLightboxControls() {

    const overlay =
        document.getElementById("imageLightboxOverlay");

    if (!overlay) {

        return;

    }

    document
        .getElementById("lightboxCloseBtn")
        .addEventListener("click", closeImageLightbox);

    document
        .getElementById("lightboxPrevBtn")
        .addEventListener("click", function () {

            lightboxStep(-1);

        });

    document
        .getElementById("lightboxNextBtn")
        .addEventListener("click", function () {

            lightboxStep(1);

        });

    /* clicking the dark backdrop (not the image itself) closes it */

    overlay.addEventListener("click", function (event) {

        if (event.target === overlay) {

            closeImageLightbox();

        }

    });

    document.addEventListener("keydown", function (event) {

        if (!overlay.classList.contains("show")) {

            return;

        }

        if (event.key === "Escape") closeImageLightbox();
        if (event.key === "ArrowLeft") lightboxStep(-1);
        if (event.key === "ArrowRight") lightboxStep(1);

    });

}


/* =====================================================
   PREV / NEXT PRODUCT WITHIN THE SAME CATEGORY
   ===================================================== */

function setupCategoryNavigation(currentId, plant) {

    const navFloat =
        document.getElementById("categoryNavFloat");

    const prevBtn =
        document.getElementById("categoryPrevBtn");

    const nextBtn =
        document.getElementById("categoryNextBtn");

    if (!navFloat || !prevBtn || !nextBtn) {

        return;

    }

    const sameCategoryIds =
        Object.keys(PLANT_DETAILS).filter(function (key) {

            return PLANT_DETAILS[key].category === plant.category;

        });

    /* nothing to browse between -- hide the floating control */

    if (sameCategoryIds.length <= 1) {

        navFloat.style.display = "none";

        return;

    }

    const currentIndex =
        sameCategoryIds.indexOf(currentId);

    const prevId =
        sameCategoryIds[(currentIndex - 1 + sameCategoryIds.length) % sameCategoryIds.length];

    const nextId =
        sameCategoryIds[(currentIndex + 1) % sameCategoryIds.length];

    const prevPlant = PLANT_DETAILS[prevId];
    const nextPlant = PLANT_DETAILS[nextId];

    prevBtn.title = "Previous: " + (prevPlant ? prevPlant.name : "Previous");
    nextBtn.title = "Next: " + (nextPlant ? nextPlant.name : "Next");

    prevBtn.onclick = function () {

        window.location.href = getDetailUrl(prevId);

    };

    nextBtn.onclick = function () {

        window.location.href = getDetailUrl(nextId);

    };

}


/* =====================================================
   BUTTON CLICK HANDLING
   ===================================================== */

document.addEventListener(
    "click",
    function (event) {


        /* ===============================
           ADD TO CART
           =============================== */

        const cartButton =
            event.target.closest(
                ".add-cart-btn"
            );


        if (cartButton) {

            const card =
                cartButton.closest(
                    ".plant-card"
                );


            if (card) {

                const product =
                    getProductFromCard(card);


                addProductToCart(product);

            }

        }


        /* ===============================
           WISHLIST
           =============================== */

        const wishlistButton =
            event.target.closest(
                ".wishlist-btn"
            );


        if (wishlistButton) {

            const card =
                wishlistButton.closest(
                    ".plant-card"
                );


            if (card) {

                const product =
                    getProductFromCard(card);


                toggleProductWishlist(
                    product,
                    wishlistButton
                );

            }

        }


        /* ===============================
           OPEN PLANT DETAIL PAGE
           (click anywhere on a plant card
           that isn't the cart/wishlist button)
           =============================== */

        const clickedCard =
            event.target.closest(
                ".plant-card"
            );


        if (
            clickedCard &&
            !cartButton &&
            !wishlistButton
        ) {

            const product =
                getProductFromCard(clickedCard);


            if (product) {

                window.location.href =
                    getDetailUrl(product.id);

            }

        }

    }
);


/* =====================================================
   APPLY SAVED PROFILE TO SIDEBAR
   ===================================================== */

function applySidebarProfile() {

    const nameElement =
        document.getElementById("sidebarName");

    const emailElement =
        document.getElementById("sidebarEmail");

    const currentUser =
        getCurrentUser();

    if (currentUser) {

        if (nameElement) {
            nameElement.textContent = currentUser.name || "User";
        }

        if (emailElement) {
            emailElement.textContent = currentUser.email || "";
        }

        /* Show Admin Dashboard link in profile nav if user role is admin */
        if (currentUser.role === "admin") {
            const profileNavs = document.querySelectorAll(".profile-nav");
            profileNavs.forEach(function (nav) {
                if (!nav.querySelector(".admin-nav-item")) {
                    const adminLink = document.createElement("a");
                    adminLink.className = "admin-nav-item";
                    adminLink.href = isInPagesFolder() ? "admin.html" : "pages/admin.html";
                    adminLink.style.color = "#2f7d32";
                    adminLink.style.fontWeight = "600";
                    adminLink.innerHTML = '<i class="fa-solid fa-gauge-high"></i> Admin Dashboard';
                    const logoutBtn = nav.querySelector(".logout-link");
                    if (logoutBtn) {
                        nav.insertBefore(adminLink, logoutBtn);
                    } else {
                        nav.appendChild(adminLink);
                    }
                }
            });
        }

    } else {

        const profile =
            getProfile();

        if (profile) {
            if (nameElement && profile.fullname) {
                nameElement.textContent = profile.fullname;
            }
            if (emailElement && profile.email) {
                emailElement.textContent = profile.email;
            }
        }

    }

}


/* =====================================================
   PRODUCT CARD HOVER -- SWAP TO TOP-ANGLE IMAGE

   Applies to every plant card that uses the standard
   ".plant-image > img" markup (the 8 cards on Home, Plants
   and Categories, plus "You Might Also Like"). On hover, the
   main image is swapped for the matching top-angle image in
   images/diff_angle/; on mouse-out it reverts to the original.

   Uses event delegation on document (mouseover/mouseout, which
   bubble) so it works for cards already in the page AND for
   cards rendered later (e.g. after filtering on Plants.html or
   after the related-products carousel re-renders) without
   needing to re-attach listeners.
   ===================================================== */

/* Turns "images/plants/money-plant.jpeg" (or "../images/plants/
   money-plant.jpeg", or an absolute URL ending the same way)
   into ".../images/diff_angle/money-plant-diffangle.jpeg".
   Returns null if the src doesn't match the expected pattern. */

function getDiffAngleSrcFromCardImage(originalSrc) {

    const match =
        originalSrc.match(/(.*)\/plants\/([^\/?#]+)\.([a-zA-Z0-9]+)(\?.*)?$/);

    if (!match) {

        return null;

    }

    const prefix = match[1];
    const base = match[2];
    const ext = match[3];

    return prefix + "/diff_angle/" + base + "-diffangle." + ext;

}

function initPlantCardHoverAngle() {

    document.addEventListener("mouseover", function (event) {

        const imageBox =
            event.target.closest(".plant-image");

        if (!imageBox) {

            return;

        }

        const img =
            imageBox.querySelector("img");

        if (!img) {

            return;

        }

        if (!img.dataset.originalSrc) {

            img.dataset.originalSrc = img.getAttribute("src");

        }

        if (img.dataset.angleLoaded === "false") {

            /* Already tried once and the file doesn't exist --
               don't keep re-requesting it on every hover. */

            return;

        }

        if (!img.dataset.angleSrc) {

            const card = img.closest(".plant-card");
            const customTopImg = img.getAttribute("data-top-src") || (card ? card.getAttribute("data-top-image") : null);

            let angleSrc = null;
            if (customTopImg) {
                angleSrc = resolvePlantImageSrc(customTopImg);
            } else {
                angleSrc = getDiffAngleSrcFromCardImage(img.dataset.originalSrc);
            }

            if (!angleSrc) {

                return;

            }

            img.dataset.angleSrc = angleSrc;

        }

        const preload = new Image();

        preload.onload = function () {

            img.dataset.angleLoaded = "true";
            img.src = img.dataset.angleSrc;

        };

        preload.onerror = function () {

            img.dataset.angleLoaded = "false";

        };

        preload.src = img.dataset.angleSrc;

    });

    document.addEventListener("mouseout", function (event) {

        const imageBox =
            event.target.closest(".plant-image");

        if (!imageBox) {

            return;

        }

        /* Ignore moves that stay inside the same image box
           (e.g. onto a child element) -- only revert once the
           cursor actually leaves the card image. */

        if (imageBox.contains(event.relatedTarget)) {

            return;

        }

        const img =
            imageBox.querySelector("img");

        if (!img || !img.dataset.originalSrc) {

            return;

        }

        img.src = img.dataset.originalSrc;

    });

}


/* =====================================================
   GLOBAL SEARCH
   (new addition -- reads plants straight from PLANT_DETAILS,
   the same single source of truth used everywhere else, so
   any plant added there in future shows up here automatically
   with zero changes to this logic)
   ===================================================== */

/* Resolves a plant's image path correctly whether the current
   page is at the site root (index.html) or inside /pages/ --
   same "../" prefix rule already used by getDetailUrl / logoutUser */

function getSearchImageSrc(imagePath) {

    const base =
        isInPagesFolder() ? "../" : "";

    return base + imagePath;

}


/* Builds the search modal markup once and appends it to the
   page -- keeps every existing page's HTML untouched */

function buildGlobalSearchModal() {

    if (document.getElementById("globalSearchOverlay")) {

        return;

    }

    const overlay =
        document.createElement("div");

    overlay.className = "global-search-overlay";
    overlay.id = "globalSearchOverlay";

    overlay.innerHTML = `
        <div class="global-search-box">

            <div class="global-search-topbar">

                <i class="fa-solid fa-magnifying-glass"></i>

                <input
                    type="text"
                    class="global-search-input"
                    id="globalSearchInput"
                    placeholder="Search plants by name..."
                    autocomplete="off"
                >

                <button type="button" class="global-search-close" id="globalSearchClose" aria-label="Close search">
                    <i class="fa-solid fa-xmark"></i>
                </button>

            </div>

            <div class="global-search-body">

                <div class="global-search-label" id="globalSearchLabel">
                    All Plants
                </div>

                <div class="global-search-grid" id="globalSearchGrid"></div>

            </div>

        </div>
    `;

    document.body.appendChild(overlay);

}


/* Renders the "while typing" view -- an image + name grid of
   the plants matching what's been typed so far */

function renderGlobalSearchGrid(entries) {

    const grid =
        document.getElementById("globalSearchGrid");

    if (!grid) {

        return;

    }

    grid.className = "global-search-grid";

    if (entries.length === 0) {

        grid.innerHTML = `
            <div class="global-search-no-results">
                <i class="fa-solid fa-seedling"></i>
                <p>No Results Found</p>
            </div>
        `;

        return;

    }

    grid.innerHTML = entries.map(function (entry) {

        const id = entry[0];
        const plant = entry[1];

        return `
            <div class="global-search-card" data-plant-id="${id}">
                <div class="global-search-card-img">
                    <img src="${getSearchImageSrc(plant.image)}" alt="${plant.name}" loading="lazy">
                </div>
                <span>${plant.name}</span>
            </div>
        `;

    }).join("");

}


/* Renders the default "browse all plants" view -- a plain text
   suggestion list (name only, no image) with a small arrow icon
   on the right of each row, the same layout Google's search box
   uses for its own autocomplete suggestions */

function renderGlobalSearchTextList(entries) {

    const grid =
        document.getElementById("globalSearchGrid");

    if (!grid) {

        return;

    }

    grid.className = "global-search-list";

    if (entries.length === 0) {

        grid.innerHTML = `
            <div class="global-search-no-results">
                <i class="fa-solid fa-seedling"></i>
                <p>No Results Found</p>
            </div>
        `;

        return;

    }

    grid.innerHTML = entries.map(function (entry) {

        const id = entry[0];
        const plant = entry[1];

        return `
            <div class="global-search-list-item" data-plant-id="${id}">
                <span>${plant.name}</span>
                <i class="fa-solid fa-arrow-up-right"></i>
            </div>
        `;

    }).join("");

}


/* Filters PLANT_DETAILS (the same data used across the whole
   site) by name, case-insensitively and allowing partial matches.
   Empty query -> image grid (default browse view).
   Non-empty query -> plain text suggestion list, Google-style. */

function filterGlobalSearch(query) {

    const trimmedQuery =
        query.trim().toLowerCase();

    const allEntries =
        Object.entries(PLANT_DETAILS);

    const label =
        document.getElementById("globalSearchLabel");

    if (!trimmedQuery) {

        renderGlobalSearchTextList(allEntries);

        if (label) {

            label.textContent = "All Plants";

        }

        return;

    }

    const matches =
        allEntries.filter(function (entry) {

            return entry[1].name
                .toLowerCase()
                .indexOf(trimmedQuery) !== -1;

        });

    renderGlobalSearchGrid(matches);

    if (label) {

        label.textContent =
            "Results for \"" + query.trim() + "\"";

    }

}


function openGlobalSearch() {

    buildGlobalSearchModal();

    const overlay =
        document.getElementById("globalSearchOverlay");

    const input =
        document.getElementById("globalSearchInput");

    if (!overlay || !input) {

        return;

    }

    filterGlobalSearch("");

    overlay.classList.add("show");

    document.body.style.overflow = "hidden";

    setTimeout(function () {

        input.focus();

    }, 50);

}


function closeGlobalSearch() {

    const overlay =
        document.getElementById("globalSearchOverlay");

    if (!overlay) {

        return;

    }

    overlay.classList.remove("show");

    document.body.style.overflow = "";

}


function initGlobalSearch() {

    /* Event delegation on document -- works for every page's
       header search icon (identified the same way it already is
       everywhere on the site: an <a title="Search">) without
       needing to touch a single existing HTML file */

    document.addEventListener("click", function (event) {

        const searchTrigger =
            event.target.closest('.header-icons a[title="Search"]');

        if (searchTrigger) {

            event.preventDefault();

            openGlobalSearch();

            return;

        }

        const closeBtn =
            event.target.closest("#globalSearchClose");

        if (closeBtn) {

            closeGlobalSearch();

            return;

        }

        const overlay =
            document.getElementById("globalSearchOverlay");

        if (overlay && event.target === overlay) {

            closeGlobalSearch();

            return;

        }

        const resultCard =
            event.target.closest(".global-search-body [data-plant-id]");

        if (resultCard) {

            const id =
                resultCard.getAttribute("data-plant-id");

            closeGlobalSearch();

            window.location.href =
                getDetailUrl(id);

        }

    });

    document.addEventListener("input", function (event) {

        if (event.target && event.target.id === "globalSearchInput") {

            filterGlobalSearch(event.target.value);

        }

    });

    document.addEventListener("keydown", function (event) {

        if (event.key === "Escape") {

            const overlay =
                document.getElementById("globalSearchOverlay");

            if (overlay && overlay.classList.contains("show")) {

                closeGlobalSearch();

            }

        }

    });

}


/* =====================================================
   BACKEND PLANT CATALOG INTEGRATION (/api/plants)
   ===================================================== */

function resolvePlantImageSrc(imgSrc) {
    if (!imgSrc) return isInPagesFolder() ? "../images/hero/hero-plant.png" : "images/hero/hero-plant.png";
    if (imgSrc.startsWith("data:") || imgSrc.startsWith("http://") || imgSrc.startsWith("https://")) {
        return imgSrc;
    }
    const cleanSrc = imgSrc.replace(/^\.\.\//, "").replace(/^\//, "");
    return (isInPagesFolder() ? "../" : "") + cleanSrc;
}

function normalizePlantApiData(plant) {
    let benefits = [];
    if (Array.isArray(plant.benefits)) {
        benefits = plant.benefits;
    } else if (typeof plant.benefits === "string") {
        try {
            benefits = JSON.parse(plant.benefits);
        } catch (e) {
            benefits = [plant.benefits];
        }
    }
    return {
        id: plant.id,
        name: plant.name,
        category: plant.category || "Indoor Plant",
        price: Number(plant.price) || 299,
        rating: Number(plant.rating) || 4.5,
        image: plant.image || "images/plants/money-plant.jpeg",
        topViewImage: plant.topViewImage || "",
        stock_quantity: plant.stock_quantity !== undefined && plant.stock_quantity !== null ? Number(plant.stock_quantity) : 25,
        is_pet_safe: Boolean(plant.is_pet_safe),
        pet_safety_badge: plant.pet_safety_badge !== undefined && plant.pet_safety_badge !== null ? Number(plant.pet_safety_badge) : 1,
        quiz_light: plant.quiz_light || "indirect",
        quiz_water: plant.quiz_water || "moderate",
        quiz_experience: plant.quiz_experience || "beginner",
        description: plant.description || "",
        watering: plant.watering || "Water moderately when topsoil is dry.",
        sunlight: plant.sunlight || "Bright indirect sunlight.",
        careInstructions: plant.careInstructions || "Keep in well-draining soil and mist occasionally.",
        plantType: plant.plantType || "Foliage Plant",
        suitablePlace: plant.suitablePlace || "Indoor / Balcony",
        height: plant.height || "30 cm – 60 cm",
        potSize: plant.potSize || "6–8 inch pot",
        careLevel: plant.careLevel || "Easy",
        benefits: benefits.length > 0 ? benefits : [
            "Natural Air Purifier: Cleanses and refreshes indoor air quality.",
            "Low Maintenance: Adaptable and forgiving care requirements.",
            "Decorative Greenery: Beautiful addition to any room or workspace."
        ]
    };
}

function renderPlantNotFound(container) {
    if (!container) return;
    container.innerHTML = `
        <div class="detail-not-found">
            <i class="fa-solid fa-seedling"></i>
            <h2>Plant Not Found</h2>
            <p>We couldn't find the plant you're looking for.</p>
            <a href="plants.html" class="btn primary-btn">Browse Plants</a>
        </div>
    `;
    renderRelatedPlants(null);
}

function renderPlantsPageCatalog(container, plants) {
    let html = "";
    plants.forEach(function (plant) {
        const catClass = (plant.category || "indoor").toLowerCase().replace(/[^a-z]/g, "");
        const imgSrc = resolvePlantImageSrc(plant.image);
        const topImgSrc = plant.topViewImage ? resolvePlantImageSrc(plant.topViewImage) : "";
        const ratingVal = Number(plant.rating) || 4.5;

        html += `
            <div class="plant-card" data-category="${catClass}" data-price="${plant.price}" data-rating="${ratingVal.toFixed(1)}" data-plant-id="${plant.id}" data-top-image="${topImgSrc}">
                <button class="wishlist-btn">
                    <i class="fa-regular fa-heart"></i>
                </button>
                <div class="plant-image">
                    <img src="${imgSrc}" alt="${plant.name}" ${topImgSrc ? `data-top-src="${topImgSrc}"` : ""} loading="lazy">
                </div>
                <div class="plant-info">
                    <small>${plant.category}</small>
                    <h3>${plant.name}</h3>
                    <div class="rating">
                        ${renderStars(ratingVal)}
                        <span>(${ratingVal.toFixed(1)})</span>
                    </div>
                    <div class="plant-bottom">
                        <strong>₹${plant.price}</strong>
                        <button class="add-cart-btn">
                            <i class="fa-solid fa-cart-plus"></i>
                            Add
                        </button>
                    </div>
                </div>
            </div>
        `;
    });

    container.innerHTML = html;

    const categoryInputs = document.querySelectorAll(".category-filter");
    if (categoryInputs.length > 0) {
        const event = new Event("change");
        categoryInputs[0].dispatchEvent(event);
    }
}

function renderPopularSectionPlants(container, plants) {
    let html = "";
    plants.forEach(function (plant) {
        const imgSrc = resolvePlantImageSrc(plant.image);
        const topImgSrc = plant.topViewImage ? resolvePlantImageSrc(plant.topViewImage) : "";
        const ratingVal = Number(plant.rating) || 4.5;

        html += `
            <div class="plant-card" data-plant-id="${plant.id}" data-top-image="${topImgSrc}">
                <button class="wishlist-btn">
                    <i class="fa-regular fa-heart"></i>
                </button>
                <div class="plant-image">
                    <img src="${imgSrc}" alt="${plant.name}" ${topImgSrc ? `data-top-src="${topImgSrc}"` : ""} loading="lazy">
                </div>
                <div class="plant-info">
                    <small>${plant.category}</small>
                    <h3>${plant.name}</h3>
                    <div class="rating">
                        ${renderStars(ratingVal)}
                        <span>(${ratingVal.toFixed(1)})</span>
                    </div>
                    <div class="plant-bottom">
                        <strong>₹${plant.price}</strong>
                        <button class="add-cart-btn">
                            <i class="fa-solid fa-cart-plus"></i>
                            Add
                        </button>
                    </div>
                </div>
            </div>
        `;
    });
    container.innerHTML = html;
}

function renderCategoriesPagePlants(gridContainer, plants) {
    const categories = ["indoor", "outdoor", "flowering", "medicinal"];
    const groups = gridContainer.querySelectorAll(".category-group");
    if (groups.length === 0) return;

    categories.forEach(function (cat) {
        const groupEl = gridContainer.querySelector(".category-group." + cat);
        if (!groupEl) return;

        const catPlants = plants.filter(function (p) {
            const c = (p.category || "").toLowerCase();
            return c.includes(cat);
        });

        if (catPlants.length === 0) return;

        let html = "";
        catPlants.forEach(function (plant) {
            const imgSrc = resolvePlantImageSrc(plant.image);
            const topImgSrc = plant.topViewImage ? resolvePlantImageSrc(plant.topViewImage) : "";
            const ratingVal = Number(plant.rating) || 4.5;
            html += `
                <div class="plant-card" data-plant-id="${plant.id}" data-top-image="${topImgSrc}">
                    <button class="wishlist-btn">
                        <i class="fa-regular fa-heart"></i>
                    </button>
                    <div class="plant-image">
                        <img src="${imgSrc}" alt="${plant.name}" ${topImgSrc ? `data-top-src="${topImgSrc}"` : ""} loading="lazy">
                    </div>
                    <div class="plant-info">
                        <small>${plant.category}</small>
                        <h3>${plant.name}</h3>
                        <div class="rating">
                            ${renderStars(ratingVal)}
                            <span>(${ratingVal.toFixed(1)})</span>
                        </div>
                        <div class="plant-bottom">
                            <strong>₹${plant.price}</strong>
                            <button class="add-cart-btn">
                                <i class="fa-solid fa-cart-plus"></i>
                                Add
                            </button>
                        </div>
                    </div>
                </div>
            `;
        });
        groupEl.innerHTML = html;
    });
}

function loadStorePlantsFromBackend() {
    fetch(`${API_BASE_URL}/api/plants`)
        .then(function (res) {
            if (!res.ok) throw new Error("API offline");
            return res.json();
        })
        .then(function (data) {
            if (!data || !data.success || !Array.isArray(data.plants) || data.plants.length === 0) {
                return;
            }

            try {
                localStorage.setItem("greenleaf_plants_cache", JSON.stringify(data.plants));
            } catch (e) {}

            data.plants.forEach(function (p) {
                const norm = normalizePlantApiData(p);
                PLANT_DETAILS[p.id] = norm;
                const slug = (p.name || "").toLowerCase().replace(/[^a-z0-9]+/g, "-").replace(/^-+|-+$/g, "");
                if (slug && !PLANT_DETAILS[slug]) {
                    PLANT_DETAILS[slug] = norm;
                }
            });

            const plantsContainer = document.querySelector(".plants-layout .plant-container");
            if (plantsContainer) {
                renderPlantsPageCatalog(plantsContainer, data.plants);
            }

            const popularContainer = document.querySelector(".popular-section .plant-container");
            if (popularContainer) {
                renderPopularSectionPlants(popularContainer, data.plants.slice(0, 8));
            }

            const categoryPlantsGrid = document.getElementById("categoryPlants");
            if (categoryPlantsGrid) {
                renderCategoriesPagePlants(categoryPlantsGrid, data.plants);
            }

            updateWishlistButtons();

            // If on plant detail page and was waiting on catalog, re-run renderPlantDetail
            const detailContainer = document.getElementById("plantDetailContainer");
            if (detailContainer && (!detailContainer.children.length || detailContainer.querySelector(".detail-not-found"))) {
                renderPlantDetail();
            } else {
                const urlParams = new URLSearchParams(window.location.search);
                const currentPlantId = urlParams.get("id");
                if (currentPlantId && document.getElementById("relatedPlants")) {
                    renderRelatedPlants(currentPlantId);
                }
            }
        })
        .catch(function () {
            // Silently fallback to cached or static cards
            try {
                const cached = JSON.parse(localStorage.getItem("greenleaf_plants_cache") || "[]");
                if (Array.isArray(cached) && cached.length > 0) {
                    cached.forEach(function (p) {
                        const norm = normalizePlantApiData(p);
                        PLANT_DETAILS[p.id] = norm;
                        const slug = (p.name || "").toLowerCase().replace(/[^a-z0-9]+/g, "-").replace(/^-+|-+$/g, "");
                        if (slug && !PLANT_DETAILS[slug]) {
                            PLANT_DETAILS[slug] = norm;
                        }
                    });
                }
                const urlParams = new URLSearchParams(window.location.search);
                const currentPlantId = urlParams.get("id");
                if (currentPlantId && document.getElementById("relatedPlants")) {
                    renderRelatedPlants(currentPlantId);
                }
            } catch (e) {}
        });
}

/* =====================================================
   ADMIN NAVBAR DIRECT ACCESS LINK
   Shows a professional "Admin Dashboard" button directly
   in the header navbar next to the Login area ONLY when
   an authenticated Admin is logged in.
   ===================================================== */

function initAdminNavbarAccess() {
    const user = typeof getCurrentUser === "function" ? getCurrentUser() : null;
    const isAdmin = Boolean(user && user.role === "admin");
    const existingBtn = document.getElementById("navAdminDashboardBtn");

    if (!isAdmin) {
        if (existingBtn) existingBtn.remove();
        return;
    }

    const headerIcons = document.querySelector(".header-icons");
    if (!headerIcons) return;

    const isInsidePages = window.location.pathname.includes("/pages/") || window.location.pathname.includes("\\pages\\");
    const adminUrl = isInsidePages ? "admin.html" : "pages/admin.html";

    if (existingBtn) {
        existingBtn.href = adminUrl;
        return;
    }

    const adminLink = document.createElement("a");
    adminLink.id = "navAdminDashboardBtn";
    adminLink.className = "nav-admin-dashboard-btn";
    adminLink.href = adminUrl;
    adminLink.title = "Admin Dashboard";
    adminLink.innerHTML = '<i class="fa-solid fa-gauge-high"></i> <span>Admin Dashboard</span>';

    // Insert directly next to the Login link
    const loginLink = headerIcons.querySelector('a[href*="login.html"]') || headerIcons.querySelector('a[title="Login"]') || headerIcons.lastElementChild;
    if (loginLink) {
        headerIcons.insertBefore(adminLink, loginLink);
    } else {
        headerIcons.appendChild(adminLink);
    }
}

/* =====================================================
   ANNOUNCEMENT TICKER (Homepage)
   ===================================================== */
function initAnnouncementTicker() {
    const tickerEl = document.getElementById("announcementTicker");
    const trackEl = document.getElementById("announcementTrack");
    if (!tickerEl || !trackEl) return;

    fetch(`${API_BASE_URL}/api/announcement`)
        .then(function (res) {
            return res.json();
        })
        .then(function (data) {
            if (
                data &&
                data.success &&
                data.announcement &&
                data.announcement.isEnabled &&
                data.announcement.text &&
                data.announcement.text.trim() !== ""
            ) {
                const text = data.announcement.text.trim();
                trackEl.innerHTML = "";

                // Generate duplicated items for continuous smooth loop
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

                tickerEl.style.display = "block";
            } else {
                tickerEl.style.display = "none";
                trackEl.innerHTML = "";
            }
        })
        .catch(function (err) {
            console.error("Error loading announcement ticker:", err);
            tickerEl.style.display = "none";
        });
}

/* =====================================================
   PAGE LOAD
   ===================================================== */

document.addEventListener(
    "DOMContentLoaded",
    function () {

        initAuthGate();

        initAdminNavbarAccess();

        initImageLightboxControls();

        initPlantCardHoverAngle();

        initGlobalSearch();

        renderPlantDetail();

        updateCounts();

        updateWishlistButtons();

        applySidebarProfile();

        loadStorePlantsFromBackend();

        initAnnouncementTicker();

        initNotifications();

        initPageOffers();

    }
);

/* =====================================================
   CUSTOMER NOTIFICATIONS SYSTEM (Bell & Dropdown)
   ===================================================== */

function initNotifications() {
    const wrap = document.getElementById("notificationWrap");
    const bellBtn = document.getElementById("notificationBellBtn");
    const countBadge = document.getElementById("notificationCountBadge");
    const listEl = document.getElementById("notificationList");
    const markAllBtn = document.getElementById("notifMarkAllReadBtn");

    if (!wrap || !bellBtn) return;

    // Helper: Determine user specific storage key
    function getNotifStorageKey() {
        try {
            const currentUser = typeof getCurrentUser === "function" ? getCurrentUser() : null;
            if (currentUser && currentUser.id) {
                return "greenleaf_read_notifs_" + currentUser.id;
            }
        } catch (e) { }
        return "greenleaf_read_notifs_guest";
    }

    function getReadIds() {
        try {
            return JSON.parse(localStorage.getItem(getNotifStorageKey()) || "[]");
        } catch (e) {
            return [];
        }
    }

    function saveReadIds(ids) {
        try {
            localStorage.setItem(getNotifStorageKey(), JSON.stringify(ids));
        } catch (e) { }
    }

    function formatNotifTime(dateStr) {
        if (!dateStr) return "Just now";
        try {
            const d = new Date(dateStr);
            const diffSecs = Math.floor((Date.now() - d.getTime()) / 1000);
            if (diffSecs < 60) return "Just now";
            if (diffSecs < 3600) {
                const mins = Math.floor(diffSecs / 60);
                return `${mins}m ago`;
            }
            if (diffSecs < 86400) {
                const hours = Math.floor(diffSecs / 3600);
                return `${hours}h ago`;
            }
            if (diffSecs < 172800) return "Yesterday";
            return d.toLocaleDateString("en-US", { month: "short", day: "numeric" });
        } catch (e) {
            return "Recently";
        }
    }

    function getNotifIconHtml(type) {
        const t = (type || "promo").toLowerCase();
        if (t === "product") {
            return '<div class="notif-icon-box product"><i class="fa-solid fa-seedling"></i></div>';
        } else if (t === "shipping") {
            return '<div class="notif-icon-box shipping"><i class="fa-solid fa-truck-fast"></i></div>';
        } else if (t === "info") {
            return '<div class="notif-icon-box info"><i class="fa-solid fa-bullhorn"></i></div>';
        } else {
            return '<div class="notif-icon-box promo"><i class="fa-solid fa-tag"></i></div>';
        }
    }

    // Toggle dropdown on bell click
    bellBtn.addEventListener("click", function (e) {
        e.preventDefault();
        e.stopPropagation();
        const isOpen = wrap.classList.toggle("active");
        bellBtn.setAttribute("aria-expanded", isOpen ? "true" : "false");
    });

    // Close on outside click
    document.addEventListener("click", function (e) {
        if (wrap && !wrap.contains(e.target)) {
            wrap.classList.remove("active");
            bellBtn.setAttribute("aria-expanded", "false");
        }
    });

    // Close on escape key
    document.addEventListener("keydown", function (e) {
        if (e.key === "Escape" && wrap.classList.contains("active")) {
            wrap.classList.remove("active");
            bellBtn.setAttribute("aria-expanded", "false");
        }
    });

    // Fetch and render notifications
    fetch(`${API_BASE_URL}/api/notifications`)
        .then((res) => res.json())
        .then((data) => {
            if (!data.success || !Array.isArray(data.notifications)) {
                return;
            }

            const notifications = data.notifications;
            let readIds = getReadIds();

            // Calculate unread
            const unreadList = notifications.filter((n) => !readIds.includes(n.id));
            const unreadCount = unreadList.length;

            if (countBadge) {
                if (unreadCount > 0) {
                    countBadge.textContent = unreadCount > 99 ? "99+" : unreadCount;
                    countBadge.classList.remove("hidden");
                } else {
                    countBadge.textContent = "";
                    countBadge.classList.add("hidden");
                }
            }

            if (!listEl) return;

            if (notifications.length === 0) {
                listEl.innerHTML = `
                    <div class="notification-empty">
                        <i class="fa-regular fa-bell-slash"></i>
                        <p style="font-weight: 700; color: #475569; margin: 4px 0 2px;">No new notifications</p>
                        <span style="font-size: 12px; color: #94a3b8;">You're all caught up with GreenLeaf updates! 🌱</span>
                    </div>
                `;
                return;
            }

            listEl.innerHTML = "";

            notifications.forEach(function (item) {
                const isUnread = !readIds.includes(item.id);
                const itemEl = document.createElement("div");
                itemEl.className = `notification-item ${isUnread ? "unread" : ""}`;
                itemEl.setAttribute("data-id", item.id);

                const iconHtml = getNotifIconHtml(item.type);
                const timeHtml = `<span class="notif-time"><i class="fa-regular fa-clock" style="font-size: 10px;"></i> ${formatNotifTime(item.createdAt)}</span>`;
                const messageHtml = item.message ? `<div class="notif-desc">${item.message}</div>` : "";
                
                const offerTag = item.offerBadge || (item.destinationType === "plant" ? "NEW OFFER" : "");
                const offerDisc = item.offerDiscount || "";
                const offerPill = offerTag ? `
                    <div style="margin-bottom: 3px;">
                        <span style="background: #fef3c7; color: #b45309; border: 1px solid #fde68a; padding: 2px 7px; border-radius: 4px; font-size: 11px; font-weight: 800; display: inline-flex; align-items: center; gap: 3px;">
                            <i class="fa-solid fa-bolt" style="font-size: 9px;"></i> ${offerTag}${offerDisc ? ` • ${offerDisc}` : ''}
                        </span>
                    </div>
                ` : '';

                itemEl.innerHTML = `
                    ${iconHtml}
                    <div class="notif-body">
                        ${offerPill}
                        <div class="notif-title">${item.title}</div>
                        ${messageHtml}
                        ${timeHtml}
                    </div>
                `;

                // Handle item click
                itemEl.addEventListener("click", function () {
                    if (!readIds.includes(item.id)) {
                        readIds.push(item.id);
                        saveReadIds(readIds);
                        itemEl.classList.remove("unread");

                        const newUnreadCount = notifications.filter((n) => !readIds.includes(n.id)).length;
                        if (countBadge) {
                            if (newUnreadCount > 0) {
                                countBadge.textContent = newUnreadCount > 99 ? "99+" : newUnreadCount;
                                countBadge.classList.remove("hidden");
                            } else {
                                countBadge.textContent = "";
                                countBadge.classList.add("hidden");
                            }
                        }
                    }

                    // Navigate if link provided
                    if (item.link && item.link.trim() !== "") {
                        const targetLink = item.link.trim();
                        wrap.classList.remove("active");

                        // Fix relative path if already inside /pages/
                        let finalUrl = targetLink;
                        const isInsidePages = window.location.pathname.includes("/pages/");
                        if (isInsidePages && targetLink.startsWith("pages/")) {
                            finalUrl = targetLink.replace(/^pages\//, "");
                        } else if (!isInsidePages && !targetLink.startsWith("pages/") && !targetLink.startsWith("http") && !targetLink.startsWith("/")) {
                            finalUrl = "pages/" + targetLink;
                        }

                        window.location.href = finalUrl;
                    }
                });

                listEl.appendChild(itemEl);
            });

            // Mark all read button handler
            if (markAllBtn) {
                markAllBtn.addEventListener("click", function (e) {
                    e.preventDefault();
                    e.stopPropagation();

                    const allIds = notifications.map((n) => n.id);
                    saveReadIds(allIds);
                    readIds = allIds;

                    const renderedItems = listEl.querySelectorAll(".notification-item");
                    renderedItems.forEach((el) => el.classList.remove("unread"));

                    if (countBadge) {
                        countBadge.textContent = "";
                        countBadge.classList.add("hidden");
                    }

                    if (typeof showToast === "function") {
                        showToast("All notifications marked as read", "success");
                    }
                });
            }
        })
        .catch(function (err) {
            console.error("Error loading customer notifications:", err);
            if (listEl) {
                listEl.innerHTML = `
                    <div class="notification-empty">
                        <i class="fa-solid fa-triangle-exclamation" style="color: #ef4444;"></i>
                        <p style="font-weight: 600; color: #64748b; margin: 4px 0 0;">Unable to load notifications</p>
                    </div>
                `;
            }
        });
}

/* =====================================================
   DYNAMIC PLANT & PAGE OFFER CONNECTORS
   ===================================================== */

function checkAndRenderPlantOffer(plantId, plant) {
    const detailContainer = document.getElementById("plantDetailContainer");
    if (!detailContainer) return;

    // Remove old offer elements if present
    const oldRibbon = document.querySelector(".plant-img-offer-ribbon");
    if (oldRibbon) oldRibbon.remove();
    const oldCard = document.getElementById("plantOfferCard");
    if (oldCard) oldCard.remove();

    fetch(`${API_BASE_URL}/api/notifications`)
        .then((res) => res.json())
        .then((data) => {
            if (!data.success || !Array.isArray(data.notifications)) return;

            const rawSearch = String(plantId || "").toLowerCase().replace(/[^a-z0-9]/g, "");
            const nameSearch = plant && plant.name ? String(plant.name).toLowerCase().replace(/[^a-z0-9]/g, "") : "";

            // Find active published notification targeting this plant
            const matchingNotif = data.notifications.find((n) => {
                if (!n.isPublished) return false;
                if (n.destinationType !== "plant") return false;
                const targetId = String(n.targetPlantId || "").toLowerCase().replace(/[^a-z0-9]/g, "");
                return (
                    targetId === rawSearch ||
                    targetId === nameSearch ||
                    (targetId.length > 3 && (rawSearch.includes(targetId) || targetId.includes(rawSearch)))
                );
            });

            if (!matchingNotif) return;

            const offerBadge = matchingNotif.offerBadge || "NEW OFFER";
            const offerDisc = matchingNotif.offerDiscount || "";

            // 1. Image Ribbon
            const imgWrap = document.getElementById("detailMainImgWrap");
            if (imgWrap) {
                const ribbon = document.createElement("div");
                ribbon.className = "plant-img-offer-ribbon";
                ribbon.innerHTML = `
                    <i class="fa-solid fa-bolt"></i>
                    <span>${offerBadge}</span>
                    ${offerDisc ? `<span class="ribbon-disc">${offerDisc}</span>` : ''}
                `;
                imgWrap.appendChild(ribbon);
            }

            // 2. Offer Detail Card in right info column
            const detailInfo = detailContainer.querySelector(".detail-info");
            const priceRow = detailInfo ? detailInfo.querySelector(".detail-price-row") : null;
            if (detailInfo && priceRow) {
                const offerCard = document.createElement("div");
                offerCard.className = "plant-offer-card";
                offerCard.id = "plantOfferCard";
                offerCard.innerHTML = `
                    <div class="plant-offer-header">
                        <span class="plant-offer-tag"><i class="fa-solid fa-bolt"></i> ${offerBadge}</span>
                        ${offerDisc ? `<span class="plant-offer-discount">${offerDisc}</span>` : ''}
                    </div>
                    <div class="plant-offer-body">
                        <strong>${matchingNotif.title}</strong>
                        ${matchingNotif.message ? `<p>${matchingNotif.message}</p>` : ''}
                    </div>
                `;
                detailInfo.insertBefore(offerCard, priceRow);
            }
        })
        .catch((err) => {
            console.error("Error loading plant offer badge:", err);
        });
}

function initPageOffers() {
    const path = window.location.pathname.toLowerCase();
    let pageKey = "";
    if (path.includes("plants.html")) pageKey = "plants";
    else if (path.includes("categories.html")) pageKey = "categories";
    else if (path.includes("about.html")) pageKey = "about";
    else if (path.includes("contact.html")) pageKey = "contact";

    if (!pageKey) return;

    // Remove existing banner if any
    const oldBanner = document.getElementById("pageDynamicOfferBanner");
    if (oldBanner) oldBanner.remove();

    fetch(`${API_BASE_URL}/api/notifications`)
        .then((res) => res.json())
        .then((data) => {
            if (!data.success || !Array.isArray(data.notifications)) return;

            const matchingNotif = data.notifications.find((n) => {
                return n.isPublished && n.destinationType === "page" && n.targetPage === pageKey;
            });

            if (!matchingNotif) return;

            const offerBadge = matchingNotif.offerBadge || "WEEKEND SALE";
            const offerDisc = matchingNotif.offerDiscount || "";

            const banner = document.createElement("div");
            banner.className = "page-dynamic-offer-banner";
            banner.id = "pageDynamicOfferBanner";
            banner.innerHTML = `
                <div class="page-offer-content-wrap">
                    <div class="page-offer-badge-box">
                        <i class="fa-solid fa-fire"></i>
                        <span>${offerBadge}</span>
                    </div>
                    <div class="page-offer-text-box">
                        <div class="page-offer-headline">
                            ${offerDisc ? `<span class="page-offer-disc-tag">${offerDisc}</span>` : ''}
                            <span>${matchingNotif.title}</span>
                        </div>
                        ${matchingNotif.message ? `<p class="page-offer-subtext">${matchingNotif.message}</p>` : ''}
                    </div>
                </div>
                <a href="${pageKey === 'plants' ? '#' : 'plants.html'}" class="btn primary-btn" style="padding: 8px 18px; font-size: 13px; border-radius: 8px; flex-shrink: 0; white-space: nowrap;">
                    Shop Offer <i class="fa-solid fa-arrow-right"></i>
                </a>
            `;

            const pageHeader = document.querySelector(".plants-page-header") || document.querySelector("main") || document.querySelector(".header");
            if (pageHeader && pageHeader.nextElementSibling) {
                pageHeader.parentNode.insertBefore(banner, pageHeader.nextElementSibling);
            } else if (pageHeader) {
                pageHeader.appendChild(banner);
            }
        })
        .catch((err) => {
            console.error("Error loading page offer banner:", err);
        });
}

/* =====================================================
   HOMEPAGE: "FIND YOUR PERFECT PLANT" 3-STEP QUIZ CONTROLLER
   ===================================================== */
let currentQuizStep = 1;
let quizUserChoices = {
    light: "indirect",
    water: "moderate",
    pets: "all"
};

function initPlantQuiz() {
    const quizSection = document.getElementById("plantQuizSection");
    if (!quizSection) return;

    // Attach click events to option cards
    const optionCards = quizSection.querySelectorAll(".quiz-option-card");
    optionCards.forEach((card) => {
        card.addEventListener("click", function () {
            const group = this.getAttribute("data-group");
            const val = this.getAttribute("data-val");
            if (!group || !val) return;

            // Remove selected from sibling cards in the same group
            const groupCards = quizSection.querySelectorAll(`.quiz-option-card[data-group="${group}"]`);
            groupCards.forEach((c) => c.classList.remove("selected"));

            // Mark this card selected
            this.classList.add("selected");
            quizUserChoices[group] = val;
        });
    });
}

window.goToQuizStep = function (stepNumber) {
    const quizSection = document.getElementById("plantQuizSection");
    if (!quizSection) return;

    currentQuizStep = stepNumber;

    // Update Stepper indicators
    const indicators = quizSection.querySelectorAll(".quiz-step-indicator");
    indicators.forEach((ind) => {
        const step = parseInt(ind.getAttribute("data-step"), 10);
        ind.classList.remove("active", "completed");
        if (step === stepNumber) {
            ind.classList.add("active");
        } else if (step < stepNumber) {
            ind.classList.add("completed");
        }
    });

    // Update Step Panels
    const panels = quizSection.querySelectorAll(".quiz-step-panel");
    panels.forEach((p) => p.classList.remove("active"));

    let targetPanelId = "quizStep1";
    if (stepNumber === 2) targetPanelId = "quizStep2";
    else if (stepNumber === 3) targetPanelId = "quizStep3";
    else if (stepNumber === 4) targetPanelId = "quizResultsStep";

    const targetPanel = document.getElementById(targetPanelId);
    if (targetPanel) {
        targetPanel.classList.add("active");
    }
};

window.calculateAndShowQuizMatches = function () {
    const grid = document.getElementById("quizMatchedGrid");
    const summaryText = document.getElementById("quizResultsSummaryText");
    if (!grid) return;

    // Switch to results step
    window.goToQuizStep(4);

    grid.innerHTML = `
        <div style="grid-column: 1 / -1; text-align: center; padding: 40px 20px; color: #2f7d32;">
            <i class="fa-solid fa-spinner fa-spin" style="font-size: 32px; margin-bottom: 12px; display: block;"></i>
            <strong>Finding your ideal botanical matches...</strong>
        </div>
    `;

    const { light, water, pets } = quizUserChoices;

    let lightLabel = "Filtered/Indirect Sunlight";
    if (light === "low") lightLabel = "Low Light / Shady Corner";
    else if (light === "bright") lightLabel = "Direct Bright Sunlight";

    let waterLabel = "Weekly Check";
    if (water === "low") waterLabel = "Low Maintenance (Every 2–3 weeks)";
    else if (water === "frequent") waterLabel = "Frequent Watering";

    const petText = pets === "1" ? "🐾 100% Pet-Safe Only" : "All Botanical Varieties";

    if (summaryText) {
        summaryText.innerHTML = `Criteria: <strong>${lightLabel}</strong> • <strong>${waterLabel}</strong> • <strong>${petText}</strong>`;
    }

    fetch(`${API_BASE_URL}/api/plants/quiz-recommendations?light=${encodeURIComponent(light)}&water=${encodeURIComponent(water)}&pets=${encodeURIComponent(pets)}`)
        .then((res) => res.json())
        .then((data) => {
            if (data.success && Array.isArray(data.recommendations) && data.recommendations.length > 0) {
                renderQuizMatches(data.recommendations);
            } else {
                fallbackLocalQuizMatch();
            }
        })
        .catch(() => {
            fallbackLocalQuizMatch();
        });
};

function fallbackLocalQuizMatch() {
    const allPlants = getAllStorePlantsList();
    const { light, water, pets } = quizUserChoices;
    const requirePets = pets === "1";

    const scored = allPlants.map((plant) => {
        let score = 75;
        const reasons = [];

        if (requirePets) {
            if (plant.is_pet_safe) {
                score += 20;
                reasons.push("🐾 100% Pet Safe");
            } else {
                score -= 100;
            }
        } else if (plant.is_pet_safe) {
            reasons.push("🐾 Pet Friendly");
        }

        const pLight = (plant.quiz_light || "indirect").toLowerCase();
        if (pLight === light.toLowerCase()) {
            score += 15;
            reasons.push("☀️ Ideal Lighting Match");
        }

        const pWater = (plant.quiz_water || "moderate").toLowerCase();
        if (pWater === water.toLowerCase()) {
            score += 10;
            reasons.push("💧 Fits Your Routine");
        }

        return {
            ...plant,
            matchScore: Math.min(99, Math.max(70, score)),
            matchReasons: reasons.slice(0, 2)
        };
    });

    const matches = scored.filter((p) => p.matchScore >= 70).sort((a, b) => b.matchScore - a.matchScore).slice(0, 6);
    renderQuizMatches(matches);
}

function renderQuizMatches(plants) {
    const grid = document.getElementById("quizMatchedGrid");
    if (!grid) return;

    if (!plants || plants.length === 0) {
        grid.innerHTML = `
            <div style="grid-column: 1 / -1; text-align: center; padding: 40px 20px; background: #f8fafc; border-radius: 16px;">
                <i class="fa-solid fa-leaf" style="font-size: 32px; color: #94a3b8; margin-bottom: 10px; display: block;"></i>
                <h4 style="font-size: 17px; color: #1e293b; margin-bottom: 6px;">No exact plant matches for this combination</h4>
                <p style="color: #64748b; font-size: 13.5px; margin-bottom: 16px;">Try adjusting your lighting or pet filter, or explore our full plant catalog.</p>
                <button type="button" class="quiz-reset-btn" onclick="resetPlantQuiz()">
                    <i class="fa-solid fa-rotate-left"></i> Retake Quiz
                </button>
            </div>
        `;
        return;
    }

    let html = "";
    plants.forEach((plant) => {
        const detailUrl = getDetailUrl(plant.id);
        const imgSrc = resolvePlantImageSrc(plant.image);
        const matchScore = plant.matchScore || 95;
        const reasons = plant.matchReasons || ["✨ Top Match"];
        const isPetSafe = Boolean(plant.is_pet_safe);

        const reasonsHTML = reasons
            .map((r) => `<span class="quiz-reason-chip">${r}</span>`)
            .join("");

        html += `
            <div class="quiz-matched-card">
                <div class="quiz-card-top-tags">
                    <span class="quiz-score-pill"><i class="fa-solid fa-wand-magic-sparkles"></i> ${matchScore}% Match</span>
                    ${isPetSafe ? `<span class="quiz-pet-pill"><i class="fa-solid fa-shield-dog"></i> Pet Safe</span>` : ""}
                </div>

                <div class="quiz-card-img-wrap">
                    <img src="${imgSrc}" alt="${plant.name}" onerror="this.src='images/plants/money-plant.jpeg'">
                </div>

                <div class="quiz-card-body">
                    <span class="quiz-card-cat">${plant.category || "Indoor Plant"}</span>
                    <h4 class="quiz-card-title">${plant.name}</h4>

                    <div class="quiz-card-reasons">
                        ${reasonsHTML}
                    </div>

                    <div class="quiz-card-bottom-row">
                        <div class="quiz-card-price">₹${plant.price}</div>
                        <div class="quiz-card-actions">
                            <a href="${detailUrl}" class="quiz-detail-link" title="View Full Care Guide & Details">
                                Details <i class="fa-solid fa-arrow-right"></i>
                            </a>
                            <button type="button" class="quiz-quick-add-btn" onclick="handleQuizAddToCart('${plant.id}', '${plant.name.replace(/'/g, "\\'")}', ${plant.price}, '${plant.image}', '${plant.category}')" title="Quick Add to Cart">
                                <i class="fa-solid fa-cart-plus"></i>
                            </button>
                        </div>
                    </div>
                </div>
            </div>
        `;
    });

    grid.innerHTML = html;
}

window.handleQuizAddToCart = function (id, name, price, image, category) {
    const product = {
        id: id,
        name: name,
        price: Number(price),
        image: resolvePlantImageSrc(image),
        category: category || "Indoor Plant"
    };
    addProductToCartWithQty(product, 1);
};

window.resetPlantQuiz = function () {
    quizUserChoices = {
        light: "indirect",
        water: "moderate",
        pets: "all"
    };

    const quizSection = document.getElementById("plantQuizSection");
    if (quizSection) {
        // Reset selections in UI
        const defaultLight = quizSection.querySelector('.quiz-option-card[data-group="light"][data-val="indirect"]');
        const defaultWater = quizSection.querySelector('.quiz-option-card[data-group="water"][data-val="moderate"]');
        const defaultPets = quizSection.querySelector('.quiz-option-card[data-group="pets"][data-val="all"]');

        quizSection.querySelectorAll(".quiz-option-card").forEach((c) => c.classList.remove("selected"));
        if (defaultLight) defaultLight.classList.add("selected");
        if (defaultWater) defaultWater.classList.add("selected");
        if (defaultPets) defaultPets.classList.add("selected");
    }

    window.goToQuizStep(1);
};

// Initialize quiz on DOMContentLoaded
document.addEventListener("DOMContentLoaded", function () {
    initPlantQuiz();
});