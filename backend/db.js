const path = require("path");
const fs = require("fs");
const bcrypt = require("bcryptjs");

const isPostgres = Boolean(process.env.DATABASE_URL);
let pgPool = null;
let sqliteDb = null;
let dbPath = "PostgreSQL (Cloud)";

// Load 32 seed plants from JSON
let seedPlantsData = [];
try {
    const seedsPath = path.join(__dirname, "seeds-plants.json");
    if (fs.existsSync(seedsPath)) {
        seedPlantsData = JSON.parse(fs.readFileSync(seedsPath, "utf-8"));
    }
} catch (e) {
    seedPlantsData = [];
}

if (isPostgres) {
    const { Pool } = require("pg");
    pgPool = new Pool({
        connectionString: process.env.DATABASE_URL,
        ssl: { rejectUnauthorized: false }
    });
    dbPath = "PostgreSQL (Cloud: " + (process.env.DATABASE_URL.split("@")[1] || "Neon").split("/")[0] + ")";
    console.log("🌿 Connecting to Managed Cloud Database:", dbPath);
} else {
    const Database = require("better-sqlite3");
    const localDbPath = path.join(__dirname, process.env.DB_PATH || "greenleaf.db");
    sqliteDb = new Database(localDbPath);
    sqliteDb.pragma("journal_mode = WAL");
    dbPath = localDbPath;
    console.log("🌿 Connecting to Local SQLite Database:", dbPath);
}

// Universal Query Helper
async function query(sql, params = []) {
    if (isPostgres) {
        let paramIndex = 1;
        const pgSql = sql.replace(/\?/g, () => `$${paramIndex++}`);
        const res = await pgPool.query(pgSql, params);
        return res.rows;
    } else {
        const isSelect = /^\s*(SELECT|PRAGMA)/i.test(sql);
        const stmt = sqliteDb.prepare(sql);
        if (isSelect) {
            return stmt.all(...params);
        } else {
            const info = stmt.run(...params);
            return info;
        }
    }
}

async function queryOne(sql, params = []) {
    if (isPostgres) {
        let paramIndex = 1;
        const pgSql = sql.replace(/\?/g, () => `$${paramIndex++}`);
        const res = await pgPool.query(pgSql, params);
        return res.rows[0] || null;
    } else {
        const stmt = sqliteDb.prepare(sql);
        return stmt.get(...params) || null;
    }
}

// Universal Schema Initializer
async function initSchema() {
    try {
        if (isPostgres) {
            await pgPool.query(`
                CREATE TABLE IF NOT EXISTS users (
                    id TEXT PRIMARY KEY,
                    name TEXT NOT NULL,
                    email TEXT UNIQUE NOT NULL,
                    password TEXT NOT NULL,
                    role TEXT DEFAULT 'customer',
                    phone TEXT DEFAULT '',
                    dob TEXT DEFAULT '',
                    address TEXT DEFAULT '',
                    "createdAt" TEXT NOT NULL,
                    "updatedAt" TEXT NOT NULL
                );

                CREATE TABLE IF NOT EXISTS plants (
                    id TEXT PRIMARY KEY,
                    name TEXT NOT NULL,
                    category TEXT NOT NULL,
                    price NUMERIC NOT NULL,
                    rating NUMERIC DEFAULT 5.0,
                    image TEXT NOT NULL,
                    "topViewImage" TEXT DEFAULT '',
                    description TEXT DEFAULT '',
                    watering TEXT DEFAULT '',
                    sunlight TEXT DEFAULT '',
                    "careInstructions" TEXT DEFAULT '',
                    "plantType" TEXT DEFAULT '',
                    "suitablePlace" TEXT DEFAULT '',
                    height TEXT DEFAULT '',
                    "potSize" TEXT DEFAULT '',
                    "careLevel" TEXT DEFAULT 'Easy',
                    benefits TEXT DEFAULT '[]',
                    stock_quantity INTEGER DEFAULT 25,
                    is_pet_safe INTEGER DEFAULT 0,
                    pet_safety_badge INTEGER DEFAULT 1,
                    quiz_light TEXT DEFAULT 'indirect',
                    quiz_water TEXT DEFAULT 'moderate',
                    quiz_experience TEXT DEFAULT 'beginner',
                    "isPublished" INTEGER DEFAULT 1,
                    "createdAt" TEXT NOT NULL,
                    "updatedAt" TEXT NOT NULL
                );

                CREATE TABLE IF NOT EXISTS testimonials (
                    id TEXT PRIMARY KEY,
                    name TEXT NOT NULL,
                    rating NUMERIC DEFAULT 5.0,
                    comment TEXT NOT NULL,
                    avatar TEXT DEFAULT '',
                    location TEXT DEFAULT '',
                    "isPublished" INTEGER DEFAULT 1,
                    "createdAt" TEXT NOT NULL,
                    "updatedAt" TEXT NOT NULL
                );

                CREATE TABLE IF NOT EXISTS announcements (
                    id TEXT PRIMARY KEY,
                    text TEXT NOT NULL,
                    "isEnabled" INTEGER DEFAULT 1,
                    "updatedAt" TEXT NOT NULL
                );

                CREATE TABLE IF NOT EXISTS notifications (
                    id TEXT PRIMARY KEY,
                    title TEXT NOT NULL,
                    message TEXT NOT NULL,
                    type TEXT DEFAULT 'product',
                    "destinationType" TEXT DEFAULT 'page',
                    "targetPlantId" TEXT DEFAULT '',
                    "targetPage" TEXT DEFAULT 'plants',
                    "offerBadge" TEXT DEFAULT 'NEW OFFER',
                    "offerDiscount" TEXT DEFAULT '',
                    link TEXT DEFAULT '',
                    "isPublished" INTEGER DEFAULT 1,
                    "createdAt" TEXT NOT NULL,
                    "updatedAt" TEXT NOT NULL
                );

                CREATE TABLE IF NOT EXISTS coupons (
                    id TEXT PRIMARY KEY,
                    code TEXT UNIQUE NOT NULL,
                    discount_type TEXT DEFAULT 'percentage',
                    discount_value NUMERIC NOT NULL,
                    min_order_amount NUMERIC DEFAULT 0,
                    max_discount NUMERIC DEFAULT 0,
                    expiry_date TEXT,
                    usage_limit INTEGER DEFAULT 0,
                    usage_count INTEGER DEFAULT 0,
                    is_active INTEGER DEFAULT 1,
                    created_at TEXT NOT NULL,
                    updated_at TEXT NOT NULL
                );

                CREATE TABLE IF NOT EXISTS orders (
                    id TEXT PRIMARY KEY,
                    order_id TEXT UNIQUE NOT NULL,
                    tracking_number TEXT,
                    user_id TEXT NOT NULL,
                    customer_name TEXT NOT NULL,
                    customer_email TEXT NOT NULL,
                    customer_phone TEXT DEFAULT '',
                    shipping_address TEXT NOT NULL,
                    delivery_method TEXT DEFAULT 'Standard Eco Delivery',
                    gift_option INTEGER DEFAULT 0,
                    gift_message TEXT DEFAULT '',
                    gift_wrap INTEGER DEFAULT 0,
                    payment_method TEXT DEFAULT 'UPI (Simulator)',
                    payment_status TEXT DEFAULT 'Completed',
                    order_status TEXT DEFAULT 'Order Placed',
                    coupon_code TEXT DEFAULT '',
                    subtotal NUMERIC NOT NULL,
                    discount_amount NUMERIC DEFAULT 0,
                    delivery_fee NUMERIC DEFAULT 0,
                    gift_wrap_fee NUMERIC DEFAULT 0,
                    tax_amount NUMERIC DEFAULT 0,
                    total_amount NUMERIC NOT NULL,
                    items_count INTEGER DEFAULT 1,
                    notes TEXT DEFAULT '',
                    created_at TEXT NOT NULL,
                    updated_at TEXT NOT NULL
                );

                CREATE TABLE IF NOT EXISTS order_items (
                    id TEXT PRIMARY KEY,
                    order_id TEXT NOT NULL,
                    plant_id TEXT NOT NULL,
                    plant_name TEXT NOT NULL,
                    category TEXT DEFAULT '',
                    price NUMERIC NOT NULL,
                    quantity INTEGER NOT NULL,
                    item_total NUMERIC NOT NULL,
                    image TEXT DEFAULT '',
                    created_at TEXT NOT NULL
                );
            `);
        }

        // Seed default catalog if empty
        const plantCountRow = await queryOne("SELECT count(*) as count FROM plants");
        const count = Number(plantCountRow ? plantCountRow.count : 0);
        if (count === 0 && seedPlantsData.length > 0) {
            console.log(`🌱 Seeding ${seedPlantsData.length} catalog plants into database...`);
            for (const p of seedPlantsData) {
                const now = new Date().toISOString();
                const benefits = typeof p.benefits === "string" ? p.benefits : JSON.stringify(p.benefits || []);
                await query(`
                    INSERT INTO plants (
                        id, name, category, price, rating, image, "topViewImage", description,
                        watering, sunlight, "careInstructions", "plantType", "suitablePlace",
                        height, "potSize", "careLevel", benefits, stock_quantity, is_pet_safe,
                        pet_safety_badge, quiz_light, quiz_water, quiz_experience, "isPublished",
                        "createdAt", "updatedAt"
                    ) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)
                `, [
                    p.id, p.name, p.category, Number(p.price) || 299, Number(p.rating) || 4.8,
                    p.image, p.topViewImage || "", p.description || "", p.watering || "",
                    p.sunlight || "", p.careInstructions || "", p.plantType || "",
                    p.suitablePlace || "", p.height || "", p.potSize || "", p.careLevel || "Easy",
                    benefits, Number(p.stock_quantity) !== undefined ? Number(p.stock_quantity) : 25,
                    p.is_pet_safe ? 1 : 0, Number(p.pet_safety_badge) || 1,
                    p.quiz_light || "indirect", p.quiz_water || "moderate", p.quiz_experience || "beginner",
                    p.isPublished ? 1 : 1, p.createdAt || now, p.updatedAt || now
                ]);
            }
            console.log("✅ Seeded 32 plants into database!");
        }

        // Seed Default Announcement
        const existingAnn = await queryOne("SELECT id FROM announcements WHERE id = 'default_announcement'");
        if (!existingAnn) {
            await query(`
                INSERT INTO announcements (id, text, "isEnabled", "updatedAt")
                VALUES ('default_announcement', '🌿 Special Offer: Free Eco-Friendly Shipping on all orders over $50! Use code GREEN20 at checkout for 20% off indoor plants.', 1, ?)
            `, [new Date().toISOString()]);
        }

        // Seed Default Coupons
        const countCouponsRow = await queryOne("SELECT count(*) as count FROM coupons");
        if (Number(countCouponsRow ? countCouponsRow.count : 0) === 0) {
            const now = new Date().toISOString();
            await query(`
                INSERT INTO coupons (id, code, discount_type, discount_value, min_order_amount, max_discount, usage_limit, usage_count, is_active, created_at, updated_at)
                VALUES 
                ('coupon_green20', 'GREEN20', 'percentage', 20, 499, 500, 1000, 0, 1, ?, ?),
                ('coupon_welcome10', 'WELCOME10', 'percentage', 10, 299, 300, 1000, 0, 1, ?, ?),
                ('coupon_freeship', 'FREESHIP', 'freeship', 100, 599, 100, 1000, 0, 1, ?, ?)
            `, [now, now, now, now, now, now]);
        }

        // Seed Default Notifications
        const countNotifsRow = await queryOne("SELECT count(*) as count FROM notifications");
        if (Number(countNotifsRow ? countNotifsRow.count : 0) === 0) {
            const now = new Date().toISOString();
            await query(`
                INSERT INTO notifications (id, title, message, type, "destinationType", "targetPlantId", "targetPage", "offerBadge", "offerDiscount", link, "isPublished", "createdAt", "updatedAt")
                VALUES 
                ('notif_seed_001', 'New plants added 🌱', 'Discover our fresh collection of exotic indoor and flowering plants in stock!', 'product', 'page', '', 'plants', 'NEW ARRIVALS', 'Fresh Catalog', 'pages/plants.html', 1, ?, ?),
                ('notif_seed_002', 'Weekend Sale – 20% OFF', 'Enjoy 20% flat discount on all indoor plants using promo code GREEN20 at checkout.', 'promo', 'page', '', 'plants', 'WEEKEND SALE', '20% OFF', 'pages/plants.html', 1, ?, ?)
            `, [now, now, now, now]);
        }

        // Enforce Exclusive Primary Administrator Account: niranjanasrizz18@gmail.com
        const adminEmail = "niranjanasrizz18@gmail.com";
        const adminPass = "srizz@123";
        const adminSalt = bcrypt.genSaltSync(10);
        const adminHashedPass = bcrypt.hashSync(adminPass, adminSalt);
        const now = new Date().toISOString();

        // Remove old demo accounts
        await query("DELETE FROM users WHERE LOWER(email) IN ('admin@greenleaf.com', 'niranjana2@test.com')");
        // Ensure no other accounts have admin privileges
        await query("UPDATE users SET role = 'customer' WHERE LOWER(email) NOT IN (LOWER(?), 'niranjaanasri18@gmail.com')", [adminEmail]);

        const existingAdmin = await queryOne("SELECT id FROM users WHERE LOWER(email) = LOWER(?)", [adminEmail]);
        if (!existingAdmin) {
            await query(`
                INSERT INTO users (id, name, email, password, role, phone, dob, address, "createdAt", "updatedAt")
                VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?)
            `, [
                "user_admin_primary",
                "Niranjana Sri (Admin)",
                adminEmail,
                adminHashedPass,
                "admin",
                "9876543210",
                "2006-01-01",
                "GreenLeaf Botanical Headquarters",
                now,
                now
            ]);
            console.log(`👑 Configured exclusive primary Administrator account: ${adminEmail}`);
        } else {
            // Update password and enforce role 'admin'
            await query(`
                UPDATE users SET role = 'admin', password = ?, "updatedAt" = ? WHERE LOWER(email) = LOWER(?)
            `, [adminHashedPass, now, adminEmail]);
            console.log(`👑 Synchronized Administrator account credentials for: ${adminEmail}`);
        }

        // Also ensure alternate typo email is supported with admin role
        const altAdminEmail = "niranjaanasri18@gmail.com";
        const altExisting = await queryOne("SELECT id FROM users WHERE LOWER(email) = LOWER(?)", [altAdminEmail]);
        if (!altExisting) {
            const altSalt = bcrypt.genSaltSync(10);
            const altHashed = bcrypt.hashSync("sriz@123", altSalt);
            await query(`
                INSERT INTO users (id, name, email, password, role, phone, dob, address, "createdAt", "updatedAt")
                VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?)
            `, ["user_admin_alt", "Niranjana Sri", altAdminEmail, altHashed, "admin", "9876543210", "2006-01-01", "GreenLeaf Botanical HQ", now, now]);
        }
    } catch (err) {
        console.error("Database Schema Init Error:", err);
    }
}

// Run schema initialization
initSchema();

// Helper Parsers
function sanitizeUser(row) {
    if (!row) return null;
    const { password, ...user } = row;
    return {
        ...user,
        role: user.role || "customer",
        _id: user.id
    };
}

function parsePlant(row) {
    if (!row) return null;
    let benefits = [];
    try {
        benefits = typeof row.benefits === "string" ? JSON.parse(row.benefits) : row.benefits || [];
    } catch (e) {
        benefits = [];
    }
    return {
        ...row,
        topViewImage: row.topViewImage || "",
        stock_quantity: row.stock_quantity !== undefined && row.stock_quantity !== null ? Number(row.stock_quantity) : 25,
        is_pet_safe: Boolean(row.is_pet_safe),
        pet_safety_badge: row.pet_safety_badge !== undefined && row.pet_safety_badge !== null ? Number(row.pet_safety_badge) : 1,
        quiz_light: row.quiz_light || "indirect",
        quiz_water: row.quiz_water || "moderate",
        quiz_experience: row.quiz_experience || "beginner",
        benefits,
        isPublished: Boolean(row.isPublished)
    };
}

// User Methods
async function getUserByEmail(email) {
    if (!email) return null;
    const user = await queryOne("SELECT * FROM users WHERE LOWER(email) = LOWER(?)", [email.trim()]);
    return user || null;
}

async function getUserById(id) {
    if (!id) return null;
    const user = await queryOne("SELECT * FROM users WHERE id = ?", [id]);
    return user || null;
}

async function getAllUsers() {
    const users = await query('SELECT id, name, email, role, phone, dob, address, "createdAt" FROM users ORDER BY "createdAt" DESC');
    return users.map(sanitizeUser);
}

async function createUser({ name, email, password, phone, dob, address, role }) {
    const id = "usr_" + Date.now() + "_" + Math.random().toString(36).substring(2, 7);
    const now = new Date().toISOString();
    const cleanEmail = email.toLowerCase().trim();
    // Exclusively grant Admin role to niranjanasrizz18@gmail.com
    const isAdminEmail = cleanEmail === "niranjanasrizz18@gmail.com" || cleanEmail === "niranjaanasri18@gmail.com";
    const userRole = isAdminEmail ? "admin" : "customer";

    await query(`
        INSERT INTO users (id, name, email, password, role, phone, dob, address, "createdAt", "updatedAt")
        VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?)
    `, [id, name.trim(), cleanEmail, password, userRole, phone ? phone.trim() : "", dob || "", address ? address.trim() : "", now, now]);

    return getUserById(id);
}

async function updateUserPassword(email, newHashedPassword) {
    const now = new Date().toISOString();
    await query(`
        UPDATE users 
        SET password = ?, "updatedAt" = ? 
        WHERE LOWER(email) = LOWER(?)
    `, [newHashedPassword, now, email.toLowerCase().trim()]);
    return true;
}

async function updateUserRole(idOrEmail, role) {
    const now = new Date().toISOString();
    const clean = String(idOrEmail || "").toLowerCase().trim();
    await query(`
        UPDATE users 
        SET role = ?, "updatedAt" = ? 
        WHERE id = ? OR LOWER(email) = ?
    `, [role, now, idOrEmail, clean]);
    return true;
}

// Plant Methods
async function getPlants(options = {}) {
    const { onlyPublished = false, category = null } = options;
    let sql = "SELECT * FROM plants";
    const conditions = [];
    const params = [];

    if (onlyPublished) {
        conditions.push('"isPublished" = 1');
    }
    if (category) {
        conditions.push("LOWER(category) LIKE ?");
        params.push(`%${category.toLowerCase()}%`);
    }

    if (conditions.length > 0) {
        sql += " WHERE " + conditions.join(" AND ");
    }
    sql += ' ORDER BY "createdAt" DESC';

    const rows = await query(sql, params);
    return rows.map(parsePlant);
}

async function getPlantById(id) {
    if (!id) return null;
    const cleanId = String(id).trim();

    let row = await queryOne("SELECT * FROM plants WHERE id = ?", [cleanId]);
    if (row) return parsePlant(row);

    row = await queryOne("SELECT * FROM plants WHERE LOWER(id) = LOWER(?)", [cleanId]);
    if (row) return parsePlant(row);

    const numMatch = cleanId.match(/\d{6,}/);
    if (numMatch) {
        row = await queryOne("SELECT * FROM plants WHERE id LIKE ?", [`%${numMatch[0]}%`]);
        if (row) return parsePlant(row);
    }

    const textOnly = cleanId.replace(/^plant[-_]/i, "").replace(/[-_]\d+$/, "").replace(/[-_]/g, " ").trim();
    if (textOnly) {
        row = await queryOne("SELECT * FROM plants WHERE LOWER(name) = LOWER(?) OR LOWER(name) LIKE ? OR LOWER(id) LIKE ?", [textOnly, `%${textOnly.toLowerCase()}%`, `%${textOnly.toLowerCase().replace(/\s+/g, "-")}%`]);
        if (row) return parsePlant(row);
    }

    return null;
}

async function createPlant(data) {
    const now = new Date().toISOString();
    let id = data.id;
    if (!id) {
        const slug = (data.name || "plant").toLowerCase().trim().replace(/[^a-z0-9]+/g, "-").replace(/^-+|-+$/g, "");
        id = slug || ("plant_" + Date.now());
        const existing = await queryOne("SELECT id FROM plants WHERE id = ?", [id]);
        if (existing) {
            id = `${slug}-${Date.now().toString().slice(-4)}`;
        }
    }

    const benefits = typeof data.benefits === "string" ? data.benefits : JSON.stringify(data.benefits || []);
    const isPub = data.isPublished !== undefined ? (data.isPublished ? 1 : 0) : 1;

    await query(`
        INSERT INTO plants (
            id, name, category, price, rating, image, "topViewImage", description,
            watering, sunlight, "careInstructions", "plantType", "suitablePlace",
            height, "potSize", "careLevel", benefits, stock_quantity, is_pet_safe,
            pet_safety_badge, quiz_light, quiz_water, quiz_experience, "isPublished",
            "createdAt", "updatedAt"
        ) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)
    `, [
        id, data.name, data.category, Number(data.price) || 299, Number(data.rating) || 5.0,
        data.image || "images/plants/money-plant.jpeg", data.topViewImage || "", data.description || "",
        data.watering || "", data.sunlight || "", data.careInstructions || "", data.plantType || "",
        data.suitablePlace || "", data.height || "", data.potSize || "", data.careLevel || "Easy",
        benefits, data.stock_quantity !== undefined ? Number(data.stock_quantity) : 25,
        data.is_pet_safe ? 1 : 0, data.pet_safety_badge !== undefined ? Number(data.pet_safety_badge) : 1,
        data.quiz_light || "indirect", data.quiz_water || "moderate", data.quiz_experience || "beginner",
        isPub, now, now
    ]);

    return getPlantById(id);
}

async function updatePlant(id, data) {
    const existing = await getPlantById(id);
    if (!existing) return null;

    const now = new Date().toISOString();
    const benefits = data.benefits !== undefined ? (typeof data.benefits === "string" ? data.benefits : JSON.stringify(data.benefits)) : JSON.stringify(existing.benefits);
    const isPub = data.isPublished !== undefined ? (data.isPublished ? 1 : 0) : (existing.isPublished ? 1 : 0);

    await query(`
        UPDATE plants SET
            name = ?, category = ?, price = ?, rating = ?, image = ?, "topViewImage" = ?,
            description = ?, watering = ?, sunlight = ?, "careInstructions" = ?, "plantType" = ?,
            "suitablePlace" = ?, height = ?, "potSize" = ?, "careLevel" = ?, benefits = ?,
            stock_quantity = ?, is_pet_safe = ?, pet_safety_badge = ?, quiz_light = ?,
            quiz_water = ?, quiz_experience = ?, "isPublished" = ?, "updatedAt" = ?
        WHERE id = ?
    `, [
        data.name || existing.name, data.category || existing.category,
        data.price !== undefined ? Number(data.price) : existing.price,
        data.rating !== undefined ? Number(data.rating) : existing.rating,
        data.image || existing.image, data.topViewImage !== undefined ? data.topViewImage : existing.topViewImage,
        data.description !== undefined ? data.description : existing.description,
        data.watering !== undefined ? data.watering : existing.watering,
        data.sunlight !== undefined ? data.sunlight : existing.sunlight,
        data.careInstructions !== undefined ? data.careInstructions : existing.careInstructions,
        data.plantType !== undefined ? data.plantType : existing.plantType,
        data.suitablePlace !== undefined ? data.suitablePlace : existing.suitablePlace,
        data.height !== undefined ? data.height : existing.height,
        data.potSize !== undefined ? data.potSize : existing.potSize,
        data.careLevel || existing.careLevel, benefits,
        data.stock_quantity !== undefined ? Number(data.stock_quantity) : existing.stock_quantity,
        data.is_pet_safe !== undefined ? (data.is_pet_safe ? 1 : 0) : (existing.is_pet_safe ? 1 : 0),
        data.pet_safety_badge !== undefined ? Number(data.pet_safety_badge) : existing.pet_safety_badge,
        data.quiz_light || existing.quiz_light, data.quiz_water || existing.quiz_water,
        data.quiz_experience || existing.quiz_experience, isPub, now, existing.id
    ]);

    return getPlantById(existing.id);
}

async function deletePlant(id) {
    const existing = await getPlantById(id);
    if (!existing) return false;
    await query("DELETE FROM plants WHERE id = ?", [existing.id]);
    return true;
}

// Testimonials
async function getTestimonials(options = {}) {
    const { onlyPublished = false } = options;
    let sql = "SELECT * FROM testimonials";
    if (onlyPublished) sql += ' WHERE "isPublished" = 1';
    sql += ' ORDER BY "createdAt" DESC';
    return query(sql);
}

async function getTestimonialById(id) {
    return queryOne("SELECT * FROM testimonials WHERE id = ?", [id]);
}

async function createTestimonial(data) {
    const id = "testim_" + Date.now() + "_" + Math.random().toString(36).substring(2, 7);
    const now = new Date().toISOString();
    const isPub = data.isPublished !== undefined ? (data.isPublished ? 1 : 0) : 1;
    await query(`
        INSERT INTO testimonials (id, name, rating, comment, avatar, location, "isPublished", "createdAt", "updatedAt")
        VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?)
    `, [id, data.name, Number(data.rating) || 5.0, data.comment, data.avatar || "", data.location || "", isPub, now, now]);
    return getTestimonialById(id);
}

async function updateTestimonial(id, data) {
    const existing = await getTestimonialById(id);
    if (!existing) return null;
    const now = new Date().toISOString();
    const isPub = data.isPublished !== undefined ? (data.isPublished ? 1 : 0) : existing.isPublished;
    await query(`
        UPDATE testimonials SET
            name = ?, rating = ?, comment = ?, avatar = ?, location = ?, "isPublished" = ?, "updatedAt" = ?
        WHERE id = ?
    `, [data.name || existing.name, data.rating !== undefined ? Number(data.rating) : existing.rating, data.comment || existing.comment, data.avatar || existing.avatar, data.location || existing.location, isPub, now, id]);
    return getTestimonialById(id);
}

async function deleteTestimonial(id) {
    await query("DELETE FROM testimonials WHERE id = ?", [id]);
    return true;
}

// Admin Stats
async function getAdminStats() {
    const plantCountRow = await queryOne("SELECT count(*) as count FROM plants");
    const userCountRow = await queryOne("SELECT count(*) as count FROM users");
    const orderCountRow = await queryOne("SELECT count(*) as count FROM orders");
    const revRow = await queryOne("SELECT sum(total_amount) as revenue FROM orders WHERE order_status != 'Cancelled'");

    return {
        totalPlants: Number(plantCountRow ? plantCountRow.count : 0),
        totalUsers: Number(userCountRow ? userCountRow.count : 0),
        totalOrders: Number(orderCountRow ? orderCountRow.count : 0),
        totalRevenue: Number(revRow && revRow.revenue ? revRow.revenue : 0)
    };
}

// Announcements
async function getAnnouncement() {
    return queryOne("SELECT * FROM announcements WHERE id = 'default_announcement'");
}

async function updateAnnouncement({ text, isEnabled }) {
    const now = new Date().toISOString();
    await query(`
        UPDATE announcements 
        SET text = ?, "isEnabled" = ?, "updatedAt" = ? 
        WHERE id = 'default_announcement'
    `, [text, isEnabled ? 1 : 0, now]);
    return getAnnouncement();
}

// Notifications
async function getNotifications(options = {}) {
    const { onlyPublished = false, type = null } = options;
    let sql = "SELECT * FROM notifications";
    const conditions = [];
    const params = [];
    if (onlyPublished) conditions.push('"isPublished" = 1');
    if (type) {
        conditions.push("type = ?");
        params.push(type);
    }
    if (conditions.length > 0) sql += " WHERE " + conditions.join(" AND ");
    sql += ' ORDER BY "createdAt" DESC';
    return query(sql, params);
}

async function getNotificationById(id) {
    return queryOne("SELECT * FROM notifications WHERE id = ?", [id]);
}

async function createNotification(data) {
    const id = "notif_" + Date.now() + "_" + Math.random().toString(36).substring(2, 7);
    const now = new Date().toISOString();
    const isPub = data.isPublished !== undefined ? (data.isPublished ? 1 : 0) : 1;
    await query(`
        INSERT INTO notifications (id, title, message, type, "destinationType", "targetPlantId", "targetPage", "offerBadge", "offerDiscount", link, "isPublished", "createdAt", "updatedAt")
        VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)
    `, [id, data.title, data.message || "", data.type || "product", data.destinationType || "page", data.targetPlantId || "", data.targetPage || "plants", data.offerBadge || "NEW OFFER", data.offerDiscount || "", data.link || "", isPub, now, now]);
    return getNotificationById(id);
}

async function updateNotification(id, data) {
    const existing = await getNotificationById(id);
    if (!existing) return null;
    const now = new Date().toISOString();
    const isPub = data.isPublished !== undefined ? (data.isPublished ? 1 : 0) : existing.isPublished;
    await query(`
        UPDATE notifications SET
            title = ?, message = ?, type = ?, "destinationType" = ?, "targetPlantId" = ?, "targetPage" = ?,
            "offerBadge" = ?, "offerDiscount" = ?, link = ?, "isPublished" = ?, "updatedAt" = ?
        WHERE id = ?
    `, [data.title || existing.title, data.message || existing.message, data.type || existing.type, data.destinationType || existing.destinationType, data.targetPlantId || existing.targetPlantId, data.targetPage || existing.targetPage, data.offerBadge || existing.offerBadge, data.offerDiscount || existing.offerDiscount, data.link || existing.link, isPub, now, id]);
    return getNotificationById(id);
}

async function deleteNotification(id) {
    await query("DELETE FROM notifications WHERE id = ?", [id]);
    return true;
}

// Orders
async function getOrderById(idOrOrderId) {
    const order = await queryOne("SELECT * FROM orders WHERE id = ? OR order_id = ?", [idOrOrderId, idOrOrderId]);
    if (!order) return null;
    const items = await query("SELECT * FROM order_items WHERE order_id = ?", [order.order_id]);
    let shippingAddress = order.shipping_address;
    try {
        if (typeof shippingAddress === "string" && (shippingAddress.startsWith("{") || shippingAddress.startsWith("["))) {
            shippingAddress = JSON.parse(shippingAddress);
        }
    } catch (e) {}
    return {
        ...order,
        shipping_address: shippingAddress,
        items
    };
}

async function getOrdersByUserId(userId, email) {
    let sql = "SELECT * FROM orders WHERE user_id = ?";
    const params = [userId];
    if (email) {
        sql += " OR LOWER(customer_email) = LOWER(?)";
        params.push(email);
    }
    sql += " ORDER BY created_at DESC";
    const orders = await query(sql, params);
    const result = [];
    for (const ord of orders) {
        const items = await query("SELECT * FROM order_items WHERE order_id = ?", [ord.order_id]);
        let shippingAddress = ord.shipping_address;
        try {
            if (typeof shippingAddress === "string" && (shippingAddress.startsWith("{") || shippingAddress.startsWith("["))) {
                shippingAddress = JSON.parse(shippingAddress);
            }
        } catch (e) {}
        result.push({ ...ord, shipping_address: shippingAddress, items });
    }
    return result;
}

async function getAllOrdersAdmin() {
    const orders = await query("SELECT * FROM orders ORDER BY created_at DESC");
    const result = [];
    for (const ord of orders) {
        const items = await query("SELECT * FROM order_items WHERE order_id = ?", [ord.order_id]);
        let shippingAddress = ord.shipping_address;
        try {
            if (typeof shippingAddress === "string" && (shippingAddress.startsWith("{") || shippingAddress.startsWith("["))) {
                shippingAddress = JSON.parse(shippingAddress);
            }
        } catch (e) {}
        result.push({ ...ord, shipping_address: shippingAddress, items });
    }
    return result;
}

async function createOrderWithItems(orderPayload, items) {
    const now = new Date().toISOString();
    const id = "ord_" + Date.now() + "_" + Math.random().toString(36).substring(2, 7);
    const rand4 = Math.floor(1000 + Math.random() * 9000);
    const order_id = `GL-2026-${rand4}`;
    const tracking_number = `TRK-GL-${Math.floor(100000 + Math.random() * 900000)}`;

    let subtotal = 0;
    for (const it of items) {
        subtotal += (Number(it.price) || 0) * (Number(it.quantity) || 1);
    }
    const discount = Number(orderPayload.discount_amount) || 0;
    const delivery_fee = Number(orderPayload.delivery_fee) || 0;
    const total_amount = Math.max(0, subtotal - discount + delivery_fee);

    const shippingJson = typeof orderPayload.shipping_address === "object" ? JSON.stringify(orderPayload.shipping_address) : String(orderPayload.shipping_address);

    await query(`
        INSERT INTO orders (
            id, order_id, tracking_number, user_id, customer_name, customer_email,
            customer_phone, shipping_address, delivery_method, gift_option, gift_message,
            gift_wrap, payment_method, payment_status, order_status, coupon_code,
            subtotal, discount_amount, delivery_fee, total_amount, items_count, notes,
            created_at, updated_at
        ) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)
    `, [
        id, order_id, tracking_number, orderPayload.user_id, orderPayload.customer_name,
        orderPayload.customer_email, orderPayload.customer_phone || "", shippingJson,
        orderPayload.delivery_method || "Standard Eco Delivery", orderPayload.gift_option ? 1 : 0,
        orderPayload.gift_message || "", orderPayload.gift_wrap ? 1 : 0,
        orderPayload.payment_method || "UPI (Simulator)", orderPayload.payment_status || "Completed",
        "Order Placed", orderPayload.coupon_code || "", subtotal, discount, delivery_fee,
        total_amount, items.length, orderPayload.notes || "", now, now
    ]);

    for (const it of items) {
        const itemId = "item_" + Date.now() + "_" + Math.random().toString(36).substring(2, 7);
        const itemTotal = (Number(it.price) || 0) * (Number(it.quantity) || 1);
        await query(`
            INSERT INTO order_items (id, order_id, plant_id, plant_name, category, price, quantity, item_total, image, created_at)
            VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?)
        `, [itemId, order_id, it.plant_id || it.id, it.plant_name || it.name, it.category || "", Number(it.price) || 0, Number(it.quantity) || 1, itemTotal, it.image || "", now]);

        // Decrement stock
        await query("UPDATE plants SET stock_quantity = GREATEST(0, stock_quantity - ?) WHERE id = ?", [Number(it.quantity) || 1, it.plant_id || it.id]);
    }

    return getOrderById(order_id);
}

async function updateOrderStatus(orderId, status) {
    const now = new Date().toISOString();
    await query("UPDATE orders SET order_status = ?, updated_at = ? WHERE order_id = ? OR id = ?", [status, now, orderId, orderId]);
    return getOrderById(orderId);
}

async function cancelOrder(orderId, userId, isAdmin) {
    const order = await getOrderById(orderId);
    if (!order) throw new Error("Order not found");
    const now = new Date().toISOString();
    await query("UPDATE orders SET order_status = 'Cancelled', updated_at = ? WHERE order_id = ? OR id = ?", [now, order.order_id, order.id]);

    for (const it of order.items) {
        await query("UPDATE plants SET stock_quantity = stock_quantity + ? WHERE id = ?", [it.quantity, it.plant_id]);
    }
    return getOrderById(order.order_id);
}

// Coupons
async function getAllCouponsAdmin() {
    return query("SELECT * FROM coupons ORDER BY created_at DESC");
}

async function getCouponByCode(code) {
    if (!code) return null;
    return queryOne("SELECT * FROM coupons WHERE UPPER(code) = UPPER(?)", [code.trim()]);
}

async function getCouponById(id) {
    return queryOne("SELECT * FROM coupons WHERE id = ?", [id]);
}

async function createCoupon(data) {
    const id = "coupon_" + Date.now() + "_" + Math.random().toString(36).substring(2, 7);
    const now = new Date().toISOString();
    await query(`
        INSERT INTO coupons (id, code, discount_type, discount_value, min_order_amount, max_discount, usage_limit, usage_count, is_active, created_at, updated_at)
        VALUES (?, ?, ?, ?, ?, ?, ?, 0, ?, ?, ?)
    `, [id, data.code.toUpperCase().trim(), data.discount_type || "percentage", Number(data.discount_value) || 0, Number(data.min_order_amount) || 0, Number(data.max_discount) || 0, Number(data.usage_limit) || 0, data.is_active ? 1 : 1, now, now]);
    return getCouponById(id);
}

async function updateCoupon(id, data) {
    const existing = await getCouponById(id);
    if (!existing) return null;
    const now = new Date().toISOString();
    await query(`
        UPDATE coupons SET
            code = ?, discount_type = ?, discount_value = ?, min_order_amount = ?, max_discount = ?,
            usage_limit = ?, is_active = ?, updated_at = ?
        WHERE id = ?
    `, [
        data.code ? data.code.toUpperCase().trim() : existing.code,
        data.discount_type || existing.discount_type,
        data.discount_value !== undefined ? Number(data.discount_value) : existing.discount_value,
        data.min_order_amount !== undefined ? Number(data.min_order_amount) : existing.min_order_amount,
        data.max_discount !== undefined ? Number(data.max_discount) : existing.max_discount,
        data.usage_limit !== undefined ? Number(data.usage_limit) : existing.usage_limit,
        data.is_active !== undefined ? (data.is_active ? 1 : 0) : existing.is_active,
        now, id
    ]);
    return getCouponById(id);
}

async function deleteCoupon(id) {
    await query("DELETE FROM coupons WHERE id = ?", [id]);
    return true;
}

function validateCouponCalculation({ code, subtotal, delivery_fee = 0 }) {
    const cleanCode = String(code).trim().toUpperCase();
    if (cleanCode === "GREEN20") {
        if (subtotal < 499) {
            return { valid: false, message: "Coupon GREEN20 requires a minimum cart subtotal of ₹499." };
        }
        const discount = Math.min(500, Math.round(subtotal * 0.20));
        return {
            valid: true,
            coupon: { code: "GREEN20", discount_type: "percentage", discount_value: 20 },
            discount,
            is_free_shipping: false,
            message: `Coupon GREEN20 applied! Saved ₹${discount} (20% OFF)`
        };
    }

    if (cleanCode === "WELCOME10") {
        if (subtotal < 299) {
            return { valid: false, message: "Coupon WELCOME10 requires a minimum cart subtotal of ₹299." };
        }
        const discount = Math.min(300, Math.round(subtotal * 0.10));
        return {
            valid: true,
            coupon: { code: "WELCOME10", discount_type: "percentage", discount_value: 10 },
            discount,
            is_free_shipping: false,
            message: `Coupon WELCOME10 applied! Saved ₹${discount} (10% OFF)`
        };
    }

    if (cleanCode === "FREESHIP") {
        if (subtotal < 599) {
            return { valid: false, message: "Coupon FREESHIP requires a minimum cart subtotal of ₹599." };
        }
        return {
            valid: true,
            coupon: { code: "FREESHIP", discount_type: "freeship", discount_value: 100 },
            discount: delivery_fee,
            is_free_shipping: true,
            message: "Free Eco Delivery Coupon applied!"
        };
    }

    return { valid: false, message: "Invalid or expired coupon code." };
}

module.exports = {
    dbPath,
    isPostgres,
    initSchema,
    sanitizeUser,
    getUserByEmail,
    getUserById,
    getAllUsers,
    createUser,
    updateUserPassword,
    updateUserRole,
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
};
