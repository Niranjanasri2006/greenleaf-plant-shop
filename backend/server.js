const express = require("express");
const cors = require("cors");
const bcrypt = require("bcryptjs");
const jwt = require("jsonwebtoken");
const path = require("path");
const fs = require("fs");
const multer = require("multer");
require("dotenv").config({ path: path.join(__dirname, ".env") });

const {
    db,
    dbPath,
    getUserByEmail,
    getUserById,
    getAllUsers,
    createUser,
    updateUserPassword,
    updateUserRole,
    sanitizeUser,
    getPlants,
    getPlantById,
    createPlant,
    updatePlant,
    deletePlant,
    getTestimonials,
    getTestimonialById,
    createTestimonial,
    updateTestimonial,
    deleteTestimonial,
    getAdminStats,
    getAnnouncement,
    updateAnnouncement,
    getNotifications,
    getNotificationById,
    createNotification,
    updateNotification,
    deleteNotification,
    createOrderWithItems,
    getOrderById,
    getOrdersByUserId,
    getAllOrdersAdmin,
    updateOrderStatus,
    cancelOrder,
    getAllCouponsAdmin,
    getCouponByCode,
    getCouponById,
    createCoupon,
    updateCoupon,
    deleteCoupon,
    validateCouponCalculation
} = require("./db");

const app = express();
const PORT = process.env.PORT || 5000;
const JWT_SECRET = process.env.JWT_SECRET || "greenleaf_super_secret_key_2026";

// Static Directories
const rootDir = path.join(__dirname, "..");
const uploadsDir = path.join(__dirname, "../uploads");
const imagesDir = path.join(__dirname, "../images");
if (!fs.existsSync(uploadsDir)) {
    fs.mkdirSync(uploadsDir, { recursive: true });
}

// Middleware
app.use(cors({
    origin: "*",
    methods: ["GET", "POST", "PUT", "DELETE", "OPTIONS"],
    allowedHeaders: ["Content-Type", "Authorization", "x-user-id", "x-user-email", "X-User-Id", "X-User-Email"]
}));
app.use(express.json({ limit: "50mb" }));
app.use(express.urlencoded({ extended: true, limit: "50mb" }));

// Static Assets & Frontend Serving
app.use("/uploads", express.static(uploadsDir));
app.use("/images", express.static(imagesDir));
app.use("/css", express.static(path.join(rootDir, "css")));
app.use("/js", express.static(path.join(rootDir, "js")));
app.use("/pages", express.static(path.join(rootDir, "pages"), { extensions: ["html", "htm"] }));
app.use(express.static(rootDir, { extensions: ["html", "htm"] }));

// Multer Storage Configuration
const storage = multer.diskStorage({
    destination: (req, file, cb) => {
        cb(null, uploadsDir);
    },
    filename: (req, file, cb) => {
        const ext = path.extname(file.originalname).toLowerCase() || ".jpeg";
        const cleanName = path.basename(file.originalname, ext).replace(/[^a-zA-Z0-9_-]/g, "_");
        const uniqueName = `plant_${cleanName}_${Date.now()}${ext}`;
        cb(null, uniqueName);
    }
});

const upload = multer({
    storage: storage,
    limits: { fileSize: 15 * 1024 * 1024 }, // 15MB
    fileFilter: (req, file, cb) => {
        const allowed = /jpeg|jpg|png|webp|gif|svg|bmp/i;
        const ext = allowed.test(path.extname(file.originalname).toLowerCase());
        const mime = allowed.test(file.mimetype) || file.mimetype.startsWith("image/");
        if (ext || mime) {
            return cb(null, true);
        }
        cb(new Error("Only image files (JPEG, PNG, WebP, GIF, SVG, BMP) are allowed"));
    }
});

// Generate JWT Helper
function generateToken(userId) {
    return jwt.sign({ id: userId }, JWT_SECRET, { expiresIn: "7d" });
}

// Authentication Helper for Requests (Bearer Token or Header User)
function getAuthUser(req) {
    const authHeader = req.headers.authorization;
    if (authHeader && authHeader.startsWith("Bearer ")) {
        const token = authHeader.split(" ")[1];
        try {
            const decoded = jwt.verify(token, JWT_SECRET);
            if (decoded && decoded.id) {
                const user = getUserById(decoded.id);
                if (user) return user;
            }
        } catch (e) {
            // Invalid JWT token, fallback to header check
        }
    }

    const customUserId = req.headers["x-user-id"] || (req.body && req.body.user_id);
    if (customUserId) {
        const user = getUserById(customUserId);
        if (user) return user;
    }

    const customUserEmail = req.headers["x-user-email"] || (req.body && req.body.customer_email);
    if (customUserEmail) {
        const user = getUserByEmail(customUserEmail);
        if (user) return user;
    }

    return null;
}

// Health Check
app.get(["/health", "/api/health"], (req, res) => {
    res.json({
        status: "ok",
        message: "GreenLeaf API Server is running 🌿",
        database: "SQLite (Connected: " + path.basename(dbPath) + ")",
        timestamp: new Date().toISOString()
    });
});

// ==========================================
// AUTH ENDPOINTS (/register & /login)
// ==========================================
const handleRegister = (req, res) => {
    try {
        const { name, email, password, dob, address, phone } = req.body;

        if (!name || !email || !password) {
            return res.status(400).json({
                success: false,
                message: "Name, email and password are required"
            });
        }

        if (password.length < 6) {
            return res.status(400).json({
                success: false,
                message: "Password must be at least 6 characters"
            });
        }

        const normalizedEmail = email.toLowerCase().trim();

        const existingUser = getUserByEmail(normalizedEmail);
        if (existingUser) {
            return res.status(400).json({
                success: false,
                message: "An account with this email already exists"
            });
        }

        const salt = bcrypt.genSaltSync(10);
        const hashedPassword = bcrypt.hashSync(password, salt);

        const newUser = createUser({
            name,
            email: normalizedEmail,
            password: hashedPassword,
            phone,
            dob,
            address,
            role: "customer"
        });

        const token = generateToken(newUser.id);

        return res.status(201).json({
            success: true,
            message: "User registered successfully",
            token: token,
            user: sanitizeUser(newUser)
        });
    } catch (error) {
        console.error("Register Error:", error);
        return res.status(500).json({
            success: false,
            message: "Server error during registration: " + error.message
        });
    }
};

app.post("/register", handleRegister);
app.post("/api/auth/register", handleRegister);

const handleLogin = (req, res) => {
    try {
        const { email, password } = req.body;

        if (!email || !password) {
            return res.status(400).json({
                success: false,
                message: "Email and password are required"
            });
        }

        const normalizedEmail = email.toLowerCase().trim();
        const user = getUserByEmail(normalizedEmail);

        if (!user) {
            return res.status(401).json({
                success: false,
                message: "Invalid email or password"
            });
        }

        const isMatch = bcrypt.compareSync(password, user.password);
        if (!isMatch) {
            return res.status(401).json({
                success: false,
                message: "Invalid email or password"
            });
        }

        const token = generateToken(user.id);

        return res.json({
            success: true,
            message: "Login successful",
            token: token,
            user: sanitizeUser(user)
        });
    } catch (error) {
        console.error("Login Error:", error);
        return res.status(500).json({
            success: false,
            message: "Server error during login: " + error.message
        });
    }
};

app.post("/login", handleLogin);
app.post("/api/auth/login", handleLogin);

const handleForgotPassword = (req, res) => {
    try {
        const { email, phone, newPassword } = req.body;

        if (!email || !phone || !newPassword) {
            return res.status(400).json({
                success: false,
                message: "Email, phone number, and new password are required"
            });
        }

        if (newPassword.length < 6) {
            return res.status(400).json({
                success: false,
                message: "New password must be at least 6 characters"
            });
        }

        const normalizedEmail = email.toLowerCase().trim();
        const normalizedPhone = phone.trim();

        const user = getUserByEmail(normalizedEmail);
        if (!user) {
            return res.status(404).json({
                success: false,
                message: "No account found with this email address"
            });
        }

        if (user.phone && user.phone.replace(/\D/g, "") !== normalizedPhone.replace(/\D/g, "")) {
            return res.status(400).json({
                success: false,
                message: "Provided phone number does not match registered account records"
            });
        }

        const salt = bcrypt.genSaltSync(10);
        const hashedPassword = bcrypt.hashSync(newPassword, salt);
        updateUserPassword(normalizedEmail, hashedPassword);

        return res.json({
            success: true,
            message: "Password reset successful! You can now log in with your new password."
        });
    } catch (error) {
        console.error("Forgot Password Error:", error);
        return res.status(500).json({
            success: false,
            message: "Server error during password reset: " + error.message
        });
    }
};

app.post("/forgot-password", handleForgotPassword);
app.post("/api/auth/forgot-password", handleForgotPassword);

// ==========================================
// PLANT PRODUCT REST ENDPOINTS
// ==========================================
app.get("/api/plants", (req, res) => {
    try {
        const onlyPublished = req.query.all !== "true";
        const category = req.query.category || null;
        const plants = getPlants({ onlyPublished, category });
        return res.json({
            success: true,
            count: plants.length,
            plants: plants
        });
    } catch (error) {
        console.error("Get Plants Error:", error);
        return res.status(500).json({ success: false, message: error.message });
    }
});

app.get("/api/plants/quiz-recommendations", (req, res) => {
    try {
        const { light = "indirect", water = "moderate", pets = "all", experience = "beginner" } = req.query;
        const requirePets = pets === "1" || pets === "true" || pets === "yes";
        const allPlants = getPlants({ onlyPublished: true });

        const scoredPlants = allPlants.map((plant) => {
            let score = 50;
            const reasons = [];

            // 1. Pet safety check
            if (requirePets) {
                if (plant.is_pet_safe) {
                    score += 35;
                    reasons.push("🐾 100% Pet Safe");
                } else {
                    score -= 100; // Incompatible with strict pet requirement
                }
            } else if (plant.is_pet_safe) {
                reasons.push("🐾 Pet Friendly");
            }

            // 2. Light compatibility
            const pLight = (plant.quiz_light || "indirect").toLowerCase();
            const qLight = light.toLowerCase();
            if (pLight === qLight) {
                score += 25;
                if (qLight === "low") reasons.push("🌑 Low Light Champion");
                else if (qLight === "bright") reasons.push("☀️ Thrives in Bright Sun");
                else reasons.push("⛅ Perfect for Filtered Light");
            } else if (
                (qLight === "indirect" && (pLight === "low" || pLight === "bright")) ||
                (qLight === "low" && pLight === "indirect")
            ) {
                score += 12;
            }

            // 3. Water / Maintenance style
            const pWater = (plant.quiz_water || "moderate").toLowerCase();
            const qWater = water.toLowerCase();
            if (pWater === qWater) {
                score += 25;
                if (qWater === "low") reasons.push("💧 Drought Tolerant");
                else if (qWater === "frequent") reasons.push("🌱 Loves Regular Hydration");
                else reasons.push("🌿 Easy Weekly Routine");
            } else if (
                (qWater === "moderate" && (pWater === "low" || pWater === "frequent")) ||
                (qWater === "low" && pWater === "moderate")
            ) {
                score += 10;
            }

            // 4. Care level
            const pCare = (plant.careLevel || "Easy").toLowerCase();
            if (pCare.includes("easy") || pCare.includes("beginner")) {
                score += 15;
                reasons.push("✨ Beginner Friendly");
            }

            const matchPercentage = Math.min(99, Math.max(70, score));

            return {
                ...plant,
                matchScore: matchPercentage,
                matchReasons: reasons.slice(0, 3)
            };
        });

        // Filter out disqualified and sort by match score
        const validRecommendations = scoredPlants
            .filter((p) => p.matchScore >= 70)
            .sort((a, b) => b.matchScore - a.matchScore)
            .slice(0, 8);

        return res.json({
            success: true,
            totalMatched: validRecommendations.length,
            quizCriteria: { light, water, pets: requirePets ? "Pet-Safe Only" : "All Plants", experience },
            recommendations: validRecommendations
        });
    } catch (error) {
        console.error("Quiz recommendations error:", error);
        return res.status(500).json({ success: false, message: error.message });
    }
});

app.get("/api/plants/:id", (req, res) => {
    try {
        const plant = getPlantById(req.params.id);
        if (!plant) {
            return res.status(404).json({ success: false, message: "Plant not found" });
        }
        return res.json({ success: true, plant: plant });
    } catch (error) {
        console.error("Get Plant Error:", error);
        return res.status(500).json({ success: false, message: error.message });
    }
});

app.post("/api/plants", (req, res) => {
    try {
        const { name, price, category } = req.body;
        if (!name || price === undefined) {
            return res.status(400).json({ success: false, message: "Plant name and price are required" });
        }
        const newPlant = createPlant(req.body);
        return res.status(201).json({
            success: true,
            message: "Plant created successfully",
            plant: newPlant
        });
    } catch (error) {
        console.error("Create Plant Error:", error);
        return res.status(500).json({ success: false, message: error.message });
    }
});

app.put("/api/plants/:id", (req, res) => {
    try {
        const updated = updatePlant(req.params.id, req.body);
        if (!updated) {
            return res.status(404).json({ success: false, message: "Plant not found" });
        }
        return res.json({
            success: true,
            message: "Plant updated successfully",
            plant: updated
        });
    } catch (error) {
        console.error("Update Plant Error:", error);
        return res.status(500).json({ success: false, message: error.message });
    }
});

app.delete("/api/plants/:id", (req, res) => {
    try {
        const deleted = deletePlant(req.params.id);
        if (!deleted) {
            return res.status(404).json({ success: false, message: "Plant not found" });
        }
        return res.json({ success: true, message: "Plant deleted successfully" });
    } catch (error) {
        console.error("Delete Plant Error:", error);
        return res.status(500).json({ success: false, message: error.message });
    }
});

// ==========================================
// LOCALHOST IMAGE UPLOAD & PRESET DISCOVERY
// ==========================================
app.post("/api/upload", (req, res) => {
    // Check if multipart form data or base64 JSON payload
    upload.fields([{ name: "image", maxCount: 1 }, { name: "file", maxCount: 1 }])(req, res, (err) => {
        if (err) {
            return res.status(400).json({ success: false, message: err.message });
        }

        const uploadedFile = (req.files && (req.files.image?.[0] || req.files.file?.[0])) || req.file;

        if (uploadedFile) {
            const relPath = `uploads/${uploadedFile.filename}`;
            const fullHost = req.protocol + "://" + req.get("host");
            return res.status(201).json({
                success: true,
                message: "Image uploaded successfully",
                filename: uploadedFile.filename,
                path: relPath,
                url: relPath,
                fullUrl: `${fullHost}/${relPath}`
            });
        }

        // Handle Base64 string fallback if provided in json body
        if (req.body && (req.body.imageBase64 || req.body.dataUrl || req.body.image)) {
            try {
                const dataUrl = req.body.imageBase64 || req.body.dataUrl || req.body.image;
                const matches = dataUrl.match(/^data:image\/([a-zA-Z0-9+]+);base64,(.+)$/);
                if (matches) {
                    const ext = matches[1] === "jpeg" ? ".jpeg" : `.${matches[1]}`;
                    const base64Data = matches[2];
                    const filename = `plant_upload_${Date.now()}${ext}`;
                    const targetFile = path.join(uploadsDir, filename);
                    fs.writeFileSync(targetFile, Buffer.from(base64Data, "base64"));

                    const relPath = `uploads/${filename}`;
                    const fullHost = req.protocol + "://" + req.get("host");
                    return res.status(201).json({
                        success: true,
                        message: "Base64 image saved successfully",
                        filename: filename,
                        path: relPath,
                        url: relPath,
                        fullUrl: `${fullHost}/${relPath}`
                    });
                }
            } catch (b64Err) {
                console.error("Base64 save error:", b64Err);
                return res.status(500).json({ success: false, message: "Failed to process base64 image data" });
            }
        }

        return res.status(400).json({ success: false, message: "No image file or base64 data provided" });
    });
});

// Endpoint to list all local images available in images/plants/ and uploads/
app.get("/api/local-images", (req, res) => {
    try {
        const plantsDir = path.join(__dirname, "../images/plants");
        const list = [];
        const seenValues = new Set();

        // 1. Scan images/plants/
        if (fs.existsSync(plantsDir)) {
            const files = fs.readdirSync(plantsDir);
            for (const file of files) {
                if (/\.(jpe?g|png|webp|gif|svg)$/i.test(file) && !file.startsWith(".")) {
                    const cleanName = file
                        .replace(/\.[^/.]+$/, "")
                        .replace(/[-_]/g, " ")
                        .replace(/\b\w/g, (c) => c.toUpperCase());
                    const value = `images/plants/${file}`;
                    if (!seenValues.has(value)) {
                        seenValues.add(value);
                        list.push({
                            name: cleanName,
                            filename: file,
                            path: value,
                            url: value,
                            type: "Stock Plant Image",
                            category: "Stock Catalog"
                        });
                    }
                }
            }
        }

        // 2. Scan uploads/
        if (fs.existsSync(uploadsDir)) {
            const upFiles = fs.readdirSync(uploadsDir);
            for (const file of upFiles) {
                if (/\.(jpe?g|png|webp|gif|svg)$/i.test(file) && !file.startsWith(".")) {
                    const cleanName = file
                        .replace(/\.[^/.]+$/, "")
                        .replace(/^plant_/, "")
                        .replace(/_\d+$/, "")
                        .replace(/[-_]/g, " ")
                        .replace(/\b\w/g, (c) => c.toUpperCase());
                    const value = `uploads/${file}`;
                    if (!seenValues.has(value)) {
                        seenValues.add(value);
                        list.unshift({
                            name: cleanName || "Uploaded Image",
                            filename: file,
                            path: value,
                            url: value,
                            type: "Custom Upload",
                            category: "Uploaded from Localhost"
                        });
                    }
                }
            }
        }

        return res.json({
            success: true,
            count: list.length,
            images: list
        });
    } catch (err) {
        console.error("Get local images error:", err);
        return res.status(500).json({ success: false, message: err.message });
    }
});

// ==========================================
// TESTIMONIAL REST ENDPOINTS
// ==========================================
app.get("/api/testimonials", (req, res) => {
    try {
        const onlyPublished = req.query.all !== "true";
        const testimonials = getTestimonials({ onlyPublished });
        return res.json({
            success: true,
            count: testimonials.length,
            testimonials: testimonials
        });
    } catch (error) {
        console.error("Get Testimonials Error:", error);
        return res.status(500).json({ success: false, message: error.message });
    }
});

app.post("/api/testimonials", (req, res) => {
    try {
        const { name, comment } = req.body;
        if (!name || !comment) {
            return res.status(400).json({ success: false, message: "Customer name and comment are required" });
        }
        const newTestimonial = createTestimonial(req.body);
        return res.status(201).json({
            success: true,
            message: "Testimonial created successfully",
            testimonial: newTestimonial
        });
    } catch (error) {
        console.error("Create Testimonial Error:", error);
        return res.status(500).json({ success: false, message: error.message });
    }
});

app.put("/api/testimonials/:id", (req, res) => {
    try {
        const updated = updateTestimonial(req.params.id, req.body);
        if (!updated) {
            return res.status(404).json({ success: false, message: "Testimonial not found" });
        }
        return res.json({
            success: true,
            message: "Testimonial updated successfully",
            testimonial: updated
        });
    } catch (error) {
        console.error("Update Testimonial Error:", error);
        return res.status(500).json({ success: false, message: error.message });
    }
});

app.delete("/api/testimonials/:id", (req, res) => {
    try {
        const deleted = deleteTestimonial(req.params.id);
        if (!deleted) {
            return res.status(404).json({ success: false, message: "Testimonial not found" });
        }
        return res.json({ success: true, message: "Testimonial deleted successfully" });
    } catch (error) {
        console.error("Delete Testimonial Error:", error);
        return res.status(500).json({ success: false, message: error.message });
    }
});

// ==========================================
// ADMIN METRICS & USERS ENDPOINTS
// ==========================================
app.get("/api/admin/stats", (req, res) => {
    try {
        const stats = getAdminStats();
        return res.json({ success: true, stats: stats });
    } catch (error) {
        console.error("Get Admin Stats Error:", error);
        return res.status(500).json({ success: false, message: error.message });
    }
});

app.get("/api/admin/users", (req, res) => {
    try {
        const users = getAllUsers();
        return res.json({ success: true, users: users });
    } catch (error) {
        console.error("Get Users Error:", error);
        return res.status(500).json({ success: false, message: error.message });
    }
});

app.put("/api/admin/users/:email/role", (req, res) => {
    try {
        const { role } = req.body;
        if (!role || !["admin", "customer"].includes(role)) {
            return res.status(400).json({ success: false, message: "Invalid role. Must be admin or customer." });
        }
        const updated = updateUserRole(req.params.email, role);
        if (!updated) {
            return res.status(404).json({ success: false, message: "User not found" });
        }
        return res.json({ success: true, message: "User role updated successfully" });
    } catch (error) {
        console.error("Update Role Error:", error);
        return res.status(500).json({ success: false, message: error.message });
    }
});

// ==========================================
// ANNOUNCEMENT / NEWS TICKER ENDPOINTS
// ==========================================
app.get("/api/announcement", (req, res) => {
    try {
        const announcement = getAnnouncement();
        return res.json({
            success: true,
            announcement: announcement
        });
    } catch (error) {
        console.error("Get Announcement Error:", error);
        return res.status(500).json({ success: false, message: error.message });
    }
});

const handleUpdateAnnouncement = (req, res) => {
    try {
        const { text, isEnabled } = req.body;
        const updated = updateAnnouncement({ text, isEnabled });
        return res.json({
            success: true,
            message: "Announcement updated successfully",
            announcement: updated
        });
    } catch (error) {
        console.error("Update Announcement Error:", error);
        return res.status(500).json({ success: false, message: error.message });
    }
};

app.put("/api/announcement", handleUpdateAnnouncement);
app.post("/api/announcement", handleUpdateAnnouncement);

// ==========================================
// NOTIFICATIONS REST ENDPOINTS
// ==========================================
app.get("/api/notifications", (req, res) => {
    try {
        const onlyPublished = req.query.all !== "true";
        const type = req.query.type || null;
        const list = getNotifications({ onlyPublished, type });
        return res.json({
            success: true,
            count: list.length,
            notifications: list
        });
    } catch (error) {
        console.error("Get Notifications Error:", error);
        return res.status(500).json({ success: false, message: error.message });
    }
});

app.get("/api/notifications/:id", (req, res) => {
    try {
        const notif = getNotificationById(req.params.id);
        if (!notif) {
            return res.status(404).json({ success: false, message: "Notification not found" });
        }
        return res.json({ success: true, notification: notif });
    } catch (error) {
        console.error("Get Notification Error:", error);
        return res.status(500).json({ success: false, message: error.message });
    }
});

app.post("/api/notifications", (req, res) => {
    try {
        const { title } = req.body;
        if (!title || !title.trim()) {
            return res.status(400).json({ success: false, message: "Notification title is required" });
        }
        const created = createNotification(req.body);
        return res.status(201).json({
            success: true,
            message: "Notification created successfully",
            notification: created
        });
    } catch (error) {
        console.error("Create Notification Error:", error);
        return res.status(500).json({ success: false, message: error.message });
    }
});

app.put("/api/notifications/:id", (req, res) => {
    try {
        const updated = updateNotification(req.params.id, req.body);
        if (!updated) {
            return res.status(404).json({ success: false, message: "Notification not found" });
        }
        return res.json({
            success: true,
            message: "Notification updated successfully",
            notification: updated
        });
    } catch (error) {
        console.error("Update Notification Error:", error);
        return res.status(500).json({ success: false, message: error.message });
    }
});

app.delete("/api/notifications/:id", (req, res) => {
    try {
        const deleted = deleteNotification(req.params.id);
        if (!deleted) {
            return res.status(404).json({ success: false, message: "Notification not found" });
        }
        return res.json({ success: true, message: "Notification deleted successfully" });
    } catch (error) {
        console.error("Delete Notification Error:", error);
        return res.status(500).json({ success: false, message: error.message });
    }
});

// ==========================================
// ORDER REST ENDPOINTS (Phase 1)
// ==========================================

// Create Order (Transactional + Stock Decrement)
app.post("/api/orders", (req, res) => {
    try {
        const user = getAuthUser(req);
        if (!user) {
            return res.status(401).json({
                success: false,
                message: "Authentication required. Please log in to complete your checkout."
            });
        }

        const {
            items,
            shipping_address,
            delivery_method,
            gift_option,
            gift_message,
            gift_wrap,
            payment_method,
            payment_status,
            customer_name,
            customer_phone,
            coupon_code
        } = req.body;

        if (!items || !Array.isArray(items) || items.length === 0) {
            return res.status(400).json({
                success: false,
                message: "Your cart is empty. Please add plants to your cart before placing an order."
            });
        }

        if (!shipping_address) {
            return res.status(400).json({
                success: false,
                message: "Shipping delivery address is required."
            });
        }

        const orderPayload = {
            user_id: user.id,
            customer_name: (customer_name || user.name || "Customer").trim(),
            customer_email: user.email,
            customer_phone: (customer_phone || user.phone || "").trim(),
            shipping_address,
            delivery_method: delivery_method || "Standard Eco Delivery",
            gift_option: Boolean(gift_option),
            gift_message: gift_message || "",
            gift_wrap: Boolean(gift_wrap),
            payment_method: payment_method || "UPI (Simulator)",
            payment_status: payment_status || "Completed",
            coupon_code: coupon_code || ""
        };

        const createdOrder = createOrderWithItems(orderPayload, items);

        return res.status(201).json({
            success: true,
            message: "Order placed successfully! 🎉",
            order: createdOrder
        });
    } catch (error) {
        console.error("Create Order Error:", error);
        return res.status(400).json({
            success: false,
            message: error.message || "Failed to process order."
        });
    }
});

// Get Current User Orders
app.get("/api/orders/my-orders", (req, res) => {
    try {
        const user = getAuthUser(req);
        if (!user) {
            return res.status(401).json({
                success: false,
                message: "Authentication required to view your order history."
            });
        }

        const orders = getOrdersByUserId(user.id, user.email);
        return res.json({
            success: true,
            count: orders.length,
            orders: orders
        });
    } catch (error) {
        console.error("Get My Orders Error:", error);
        return res.status(500).json({ success: false, message: error.message });
    }
});

// Get Single Order (by Order ID, e.g. GL-2026-XXXX or id)
app.get("/api/orders/:id", (req, res) => {
    try {
        const order = getOrderById(req.params.id);
        if (!order) {
            return res.status(404).json({
                success: false,
                message: "Order not found with ID: " + req.params.id
            });
        }

        // Allow public tracking by order ID (GL-2026-XXXX) or verify user
        const user = getAuthUser(req);
        if (user && user.role !== "admin" && order.user_id !== user.id && order.customer_email.toLowerCase() !== user.email.toLowerCase()) {
            return res.status(403).json({
                success: false,
                message: "You are not authorized to view this order."
            });
        }

        return res.json({
            success: true,
            order: order
        });
    } catch (error) {
        console.error("Get Order Error:", error);
        return res.status(500).json({ success: false, message: error.message });
    }
});

// Cancel Order (Restores Stock Transactionally)
app.put("/api/orders/:id/cancel", (req, res) => {
    try {
        const user = getAuthUser(req);
        if (!user) {
            return res.status(401).json({
                success: false,
                message: "Authentication required to cancel an order."
            });
        }

        const isAdmin = user.role === "admin";
        const cancelled = cancelOrder(req.params.id, user.id, isAdmin);

        return res.json({
            success: true,
            message: "Order has been cancelled successfully and inventory was restored.",
            order: cancelled
        });
    } catch (error) {
        console.error("Cancel Order Error:", error);
        return res.status(400).json({
            success: false,
            message: error.message || "Failed to cancel order."
        });
    }
});

// ==========================================
// ADMIN ORDERS MANAGEMENT ENDPOINTS
// ==========================================

// Get All Orders (Admin only)
app.get("/api/admin/orders", (req, res) => {
    try {
        const user = getAuthUser(req);
        if (user && user.role !== "admin") {
            return res.status(403).json({
                success: false,
                message: "Admin authorization required to access store orders."
            });
        }

        const orders = getAllOrdersAdmin();
        return res.json({
            success: true,
            count: orders.length,
            orders: orders
        });
    } catch (error) {
        console.error("Get Admin Orders Error:", error);
        return res.status(500).json({ success: false, message: error.message });
    }
});

// Update Order Status (Admin only)
app.put("/api/admin/orders/:id/status", (req, res) => {
    try {
        const user = getAuthUser(req);
        if (user && user.role !== "admin") {
            return res.status(403).json({
                success: false,
                message: "Admin authorization required to update order status."
            });
        }

        const { status } = req.body;
        if (!status) {
            return res.status(400).json({
                success: false,
                message: "Order status is required."
            });
        }

        let updatedOrder;
        if (status === "Cancelled") {
            updatedOrder = cancelOrder(req.params.id, (user ? user.id : "admin"), true);
        } else {
            updatedOrder = updateOrderStatus(req.params.id, status);
        }

        return res.json({
            success: true,
            message: `Order status updated to "${status}" successfully.`,
            order: updatedOrder
        });
    } catch (error) {
        console.error("Update Admin Order Status Error:", error);
        return res.status(400).json({
            success: false,
            message: error.message || "Failed to update order status."
        });
    }
});

// ==========================================
// COUPON VALIDATION & MANAGEMENT ENDPOINTS
// ==========================================

// Validate Coupon (Public / Customer)
app.post("/api/coupons/validate", (req, res) => {
    try {
        const { code, subtotal, delivery_fee } = req.body;
        if (!code || !String(code).trim()) {
            return res.status(400).json({
                success: false,
                valid: false,
                message: "Please enter a coupon code."
            });
        }

        const result = validateCouponCalculation({
            code: String(code).trim(),
            subtotal: Number(subtotal) || 0,
            delivery_fee: Number(delivery_fee) || 0
        });

        if (!result.valid) {
            return res.status(400).json({
                success: false,
                valid: false,
                message: result.message
            });
        }

        return res.json({
            success: true,
            valid: true,
            coupon: result.coupon,
            discount: result.discount,
            is_free_shipping: result.is_free_shipping,
            applied_to: result.applied_to,
            message: result.message
        });
    } catch (error) {
        console.error("Validate Coupon Error:", error);
        return res.status(500).json({ success: false, valid: false, message: error.message });
    }
});

// Get All Coupons (Admin)
app.get("/api/admin/coupons", (req, res) => {
    try {
        const user = getAuthUser(req);
        if (user && user.role !== "admin") {
            return res.status(403).json({
                success: false,
                message: "Admin authorization required to view coupons."
            });
        }

        const coupons = getAllCouponsAdmin();
        return res.json({
            success: true,
            count: coupons.length,
            coupons: coupons
        });
    } catch (error) {
        console.error("Get Admin Coupons Error:", error);
        return res.status(500).json({ success: false, message: error.message });
    }
});

// Create Coupon (Admin)
app.post("/api/admin/coupons", (req, res) => {
    try {
        const user = getAuthUser(req);
        if (user && user.role !== "admin") {
            return res.status(403).json({
                success: false,
                message: "Admin authorization required to create coupons."
            });
        }

        const newCoupon = createCoupon(req.body);
        return res.status(201).json({
            success: true,
            message: `Coupon "${newCoupon.code}" created successfully!`,
            coupon: newCoupon
        });
    } catch (error) {
        console.error("Create Coupon Error:", error);
        return res.status(400).json({
            success: false,
            message: error.message || "Failed to create coupon."
        });
    }
});

// Update Coupon (Admin)
app.put("/api/admin/coupons/:id", (req, res) => {
    try {
        const user = getAuthUser(req);
        if (user && user.role !== "admin") {
            return res.status(403).json({
                success: false,
                message: "Admin authorization required to update coupons."
            });
        }

        const updated = updateCoupon(req.params.id, req.body);
        return res.json({
            success: true,
            message: `Coupon "${updated.code}" updated successfully!`,
            coupon: updated
        });
    } catch (error) {
        console.error("Update Coupon Error:", error);
        return res.status(400).json({
            success: false,
            message: error.message || "Failed to update coupon."
        });
    }
});

// Delete Coupon (Admin)
app.delete("/api/admin/coupons/:id", (req, res) => {
    try {
        const user = getAuthUser(req);
        if (user && user.role !== "admin") {
            return res.status(403).json({
                success: false,
                message: "Admin authorization required to delete coupons."
            });
        }

        const deleted = deleteCoupon(req.params.id);
        if (!deleted) {
            return res.status(404).json({
                success: false,
                message: "Coupon not found."
            });
        }

        return res.json({
            success: true,
            message: "Coupon deleted successfully."
        });
    } catch (error) {
        console.error("Delete Coupon Error:", error);
        return res.status(500).json({
            success: false,
            message: error.message || "Failed to delete coupon."
        });
    }
});

// Serve Frontend Index for Root
app.get("/", (req, res) => {
    res.sendFile(path.join(rootDir, "index.html"));
});

// Fallback 404 for undefined API routes vs frontend routes
app.use((req, res) => {
    if (req.path.startsWith("/api/")) {
        return res.status(404).json({ success: false, message: "API endpoint not found" });
    }
    res.sendFile(path.join(rootDir, "index.html"));
});

// Start Server
app.listen(PORT, () => {
    console.log(`🌿 GreenLeaf Server running at http://localhost:${PORT}`);
    console.log(`👉 Database: SQLite (${dbPath})`);
    console.log(`👉 Health Check: http://localhost:${PORT}/health`);
});
