const Database = require("better-sqlite3");
const path = require("path");
const bcrypt = require("bcryptjs");

const dbPath = path.join(__dirname, process.env.DB_PATH || "greenleaf.db");
const db = new Database(dbPath);

// Enable WAL mode for better concurrency performance
db.pragma("journal_mode = WAL");

// Initialize Database Schema
db.exec(`
    CREATE TABLE IF NOT EXISTS users (
        id TEXT PRIMARY KEY,
        name TEXT NOT NULL,
        email TEXT UNIQUE NOT NULL,
        password TEXT NOT NULL,
        role TEXT DEFAULT 'customer',
        phone TEXT DEFAULT '',
        dob TEXT DEFAULT '',
        address TEXT DEFAULT '',
        createdAt TEXT NOT NULL,
        updatedAt TEXT NOT NULL
    );

    CREATE TABLE IF NOT EXISTS plants (
        id TEXT PRIMARY KEY,
        name TEXT NOT NULL,
        category TEXT NOT NULL,
        price REAL NOT NULL,
        rating REAL DEFAULT 5.0,
        image TEXT NOT NULL,
        description TEXT DEFAULT '',
        watering TEXT DEFAULT '',
        sunlight TEXT DEFAULT '',
        careInstructions TEXT DEFAULT '',
        plantType TEXT DEFAULT '',
        suitablePlace TEXT DEFAULT '',
        height TEXT DEFAULT '',
        potSize TEXT DEFAULT '',
        careLevel TEXT DEFAULT 'Easy',
        benefits TEXT DEFAULT '[]',
        isPublished INTEGER DEFAULT 1,
        createdAt TEXT NOT NULL,
        updatedAt TEXT NOT NULL
    );

    CREATE TABLE IF NOT EXISTS testimonials (
        id TEXT PRIMARY KEY,
        name TEXT NOT NULL,
        rating REAL DEFAULT 5.0,
        comment TEXT NOT NULL,
        avatar TEXT DEFAULT '',
        location TEXT DEFAULT '',
        isPublished INTEGER DEFAULT 1,
        createdAt TEXT NOT NULL,
        updatedAt TEXT NOT NULL
    );

    CREATE TABLE IF NOT EXISTS announcements (
        id TEXT PRIMARY KEY,
        text TEXT NOT NULL DEFAULT '',
        isEnabled INTEGER DEFAULT 0,
        updatedAt TEXT NOT NULL
    );

    CREATE TABLE IF NOT EXISTS notifications (
        id TEXT PRIMARY KEY,
        title TEXT NOT NULL,
        message TEXT DEFAULT '',
        type TEXT DEFAULT 'promo',
        destinationType TEXT DEFAULT 'page',
        targetPlantId TEXT DEFAULT '',
        targetPage TEXT DEFAULT 'plants',
        offerBadge TEXT DEFAULT 'NEW OFFER',
        offerDiscount TEXT DEFAULT '',
        link TEXT DEFAULT '',
        isPublished INTEGER DEFAULT 1,
        createdAt TEXT NOT NULL,
        updatedAt TEXT NOT NULL
    );

    CREATE TABLE IF NOT EXISTS orders (
        id TEXT PRIMARY KEY,
        order_id TEXT UNIQUE NOT NULL,
        user_id TEXT NOT NULL,
        customer_name TEXT NOT NULL,
        customer_email TEXT NOT NULL,
        customer_phone TEXT NOT NULL,
        subtotal REAL NOT NULL,
        discount REAL DEFAULT 0,
        delivery_fee REAL DEFAULT 0,
        gift_wrap_fee REAL DEFAULT 0,
        total REAL NOT NULL,
        payment_method TEXT NOT NULL,
        payment_status TEXT DEFAULT 'Completed',
        order_status TEXT DEFAULT 'Pending',
        shipping_address TEXT NOT NULL,
        delivery_method TEXT DEFAULT 'Standard Eco Delivery',
        gift_option INTEGER DEFAULT 0,
        gift_message TEXT DEFAULT '',
        gift_wrap INTEGER DEFAULT 0,
        tracking_number TEXT DEFAULT '',
        created_at TEXT NOT NULL,
        updated_at TEXT NOT NULL
    );

    CREATE TABLE IF NOT EXISTS order_items (
        id TEXT PRIMARY KEY,
        order_id TEXT NOT NULL,
        plant_id TEXT NOT NULL,
        plant_name TEXT NOT NULL,
        plant_image TEXT DEFAULT '',
        quantity INTEGER NOT NULL,
        price REAL NOT NULL,
        subtotal REAL NOT NULL,
        FOREIGN KEY (order_id) REFERENCES orders(order_id) ON DELETE CASCADE
    );

    CREATE TABLE IF NOT EXISTS coupons (
        id TEXT PRIMARY KEY,
        code TEXT UNIQUE NOT NULL,
        discount_type TEXT NOT NULL, -- 'percentage', 'fixed', 'freeship'
        discount_value REAL NOT NULL,
        min_order_amount REAL DEFAULT 0,
        max_discount REAL DEFAULT 0,
        expiry_date TEXT DEFAULT NULL,
        usage_limit INTEGER DEFAULT 0,
        usage_count INTEGER DEFAULT 0,
        is_active INTEGER DEFAULT 1,
        created_at TEXT NOT NULL,
        updated_at TEXT NOT NULL
    );
`);

// Ensure 'role' column exists in users table
try {
    const columns = db.pragma("table_info(users)");
    const hasRole = columns.some((col) => col.name === "role");
    if (!hasRole) {
        db.exec("ALTER TABLE users ADD COLUMN role TEXT DEFAULT 'customer'");
    }
} catch (e) {
    // Ignore if already present
}

// Ensure 'coupon_code' column exists in orders table
try {
    const orderCols = db.pragma("table_info(orders)");
    const orderColNames = orderCols.map((c) => c.name);
    if (!orderColNames.includes("coupon_code")) {
        db.exec("ALTER TABLE orders ADD COLUMN coupon_code TEXT DEFAULT ''");
    }
} catch (e) {
    // Ignore if already present
}

// Ensure 'topViewImage', 'stock_quantity', 'is_pet_safe', 'pet_safety_badge', and quiz columns exist in plants table safely
try {
    const columns = db.pragma("table_info(plants)");
    const colNames = columns.map((col) => col.name);

    if (!colNames.includes("topViewImage")) {
        db.exec("ALTER TABLE plants ADD COLUMN topViewImage TEXT DEFAULT ''");
    }
    if (!colNames.includes("stock_quantity")) {
        db.exec("ALTER TABLE plants ADD COLUMN stock_quantity INTEGER DEFAULT 25");
        db.exec("UPDATE plants SET stock_quantity = 25 WHERE stock_quantity IS NULL");
    }
    if (!colNames.includes("is_pet_safe")) {
        db.exec("ALTER TABLE plants ADD COLUMN is_pet_safe INTEGER DEFAULT 0");
    }
    if (!colNames.includes("pet_safety_badge")) {
        db.exec("ALTER TABLE plants ADD COLUMN pet_safety_badge INTEGER DEFAULT 1");
    }
    if (!colNames.includes("quiz_light")) {
        db.exec("ALTER TABLE plants ADD COLUMN quiz_light TEXT DEFAULT 'indirect'");
    }
    if (!colNames.includes("quiz_water")) {
        db.exec("ALTER TABLE plants ADD COLUMN quiz_water TEXT DEFAULT 'moderate'");
    }
    if (!colNames.includes("quiz_experience")) {
        db.exec("ALTER TABLE plants ADD COLUMN quiz_experience TEXT DEFAULT 'beginner'");
    }

    // Set intelligent default values for initial stock plants if not set yet
    db.prepare("UPDATE plants SET is_pet_safe = 1 WHERE (is_pet_safe IS NULL OR is_pet_safe = 0) AND (LOWER(name) LIKE '%palm%' OR LOWER(name) LIKE '%rose%' OR LOWER(name) LIKE '%hibiscus%' OR LOWER(name) LIKE '%tulsi%' OR LOWER(name) LIKE '%fern%' OR LOWER(name) LIKE '%spider%' OR LOWER(name) LIKE '%calathea%' OR LOWER(name) LIKE '%peperomia%' OR LOWER(name) LIKE '%bamboo%')").run();
    db.prepare("UPDATE plants SET is_pet_safe = 0 WHERE LOWER(name) LIKE '%snake%' OR LOWER(name) LIKE '%jade%' OR LOWER(name) LIKE '%money%' OR LOWER(name) LIKE '%aloe%' OR LOWER(name) LIKE '%peace lily%' OR LOWER(name) LIKE '%monstera%' OR LOWER(name) LIKE '%pothos%' OR LOWER(name) LIKE '%zz%'").run();

    db.prepare("UPDATE plants SET quiz_light = 'low', quiz_water = 'low' WHERE LOWER(name) LIKE '%snake%' OR LOWER(name) LIKE '%zz%' OR LOWER(name) LIKE '%cast iron%'").run();
    db.prepare("UPDATE plants SET quiz_light = 'bright', quiz_water = 'low' WHERE LOWER(name) LIKE '%jade%' OR LOWER(name) LIKE '%aloe%' OR LOWER(name) LIKE '%succulent%' OR LOWER(name) LIKE '%cactus%'").run();
    db.prepare("UPDATE plants SET quiz_light = 'bright', quiz_water = 'moderate' WHERE LOWER(name) LIKE '%rose%' OR LOWER(name) LIKE '%hibiscus%' OR LOWER(name) LIKE '%flowering%'").run();
    db.prepare("UPDATE plants SET quiz_light = 'bright', quiz_water = 'frequent' WHERE LOWER(name) LIKE '%tulsi%'").run();
    db.prepare("UPDATE plants SET quiz_light = 'indirect', quiz_water = 'moderate' WHERE quiz_light IS NULL OR quiz_light = ''").run();
} catch (e) {
    // Ignore if already present
}

// Ensure notification offer columns exist in notifications table
try {
    const notifCols = db.pragma("table_info(notifications)");
    const notifColNames = notifCols.map((c) => c.name);
    if (!notifColNames.includes("destinationType")) {
        db.exec("ALTER TABLE notifications ADD COLUMN destinationType TEXT DEFAULT 'page'");
    }
    if (!notifColNames.includes("targetPlantId")) {
        db.exec("ALTER TABLE notifications ADD COLUMN targetPlantId TEXT DEFAULT ''");
    }
    if (!notifColNames.includes("targetPage")) {
        db.exec("ALTER TABLE notifications ADD COLUMN targetPage TEXT DEFAULT 'plants'");
    }
    if (!notifColNames.includes("offerBadge")) {
        db.exec("ALTER TABLE notifications ADD COLUMN offerBadge TEXT DEFAULT 'NEW OFFER'");
    }
    if (!notifColNames.includes("offerDiscount")) {
        db.exec("ALTER TABLE notifications ADD COLUMN offerDiscount TEXT DEFAULT ''");
    }
} catch (e) {
    // Ignore if already present
}

// Seed default announcement if not exists
try {
    const existingAnn = db.prepare("SELECT id FROM announcements WHERE id = 'default_announcement'").get();
    if (!existingAnn) {
        db.prepare(`
            INSERT INTO announcements (id, text, isEnabled, updatedAt)
            VALUES ('default_announcement', '🌿 Special Offer: Free Eco-Friendly Shipping on all orders over $50! Use code GREEN20 at checkout for 20% off indoor plants.', 1, datetime('now'))
        `).run();
    }
} catch (e) {
    // Ignore error if already seeded
}

// Seed default notifications if not exists or update seed offers
try {
    const countNotifs = db.prepare("SELECT COUNT(*) as count FROM notifications").get().count;
    if (countNotifs === 0) {
        const seedNotifs = [
            {
                id: "notif_seed_001",
                title: "New plants added 🌱",
                message: "Discover our fresh collection of exotic indoor and flowering plants in stock!",
                type: "product",
                destinationType: "page",
                targetPlantId: "",
                targetPage: "plants",
                offerBadge: "NEW ARRIVALS",
                offerDiscount: "Fresh Catalog",
                link: "pages/plants.html",
                isPublished: 1,
                createdAt: new Date(Date.now() - 3600 * 1000 * 2).toISOString()
            },
            {
                id: "notif_seed_002",
                title: "Weekend Sale – 20% OFF",
                message: "Enjoy 20% flat discount on all indoor plants using promo code GREEN20 at checkout.",
                type: "promo",
                destinationType: "page",
                targetPlantId: "",
                targetPage: "plants",
                offerBadge: "WEEKEND SALE",
                offerDiscount: "20% OFF",
                link: "pages/plants.html",
                isPublished: 1,
                createdAt: new Date(Date.now() - 3600 * 1000 * 5).toISOString()
            },
            {
                id: "notif_seed_003",
                title: "Money Plant Special – 50% OFF",
                message: "Get flat 50% discount on healthy Money Plants with premium decorative pot!",
                type: "promo",
                destinationType: "plant",
                targetPlantId: "money-plant",
                targetPage: "",
                offerBadge: "NEW OFFER",
                offerDiscount: "50% OFF",
                link: "pages/plant-detail.html?id=money-plant",
                isPublished: 1,
                createdAt: new Date(Date.now() - 3600 * 1000 * 24).toISOString()
            }
        ];

        const insertStmt = db.prepare(`
            INSERT INTO notifications (id, title, message, type, destinationType, targetPlantId, targetPage, offerBadge, offerDiscount, link, isPublished, createdAt, updatedAt)
            VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)
        `);

        for (const n of seedNotifs) {
            insertStmt.run(n.id, n.title, n.message, n.type, n.destinationType, n.targetPlantId, n.targetPage, n.offerBadge, n.offerDiscount, n.link, n.isPublished, n.createdAt, n.createdAt);
        }
    } else {
        // Ensure existing seed 003 has plant offer setup
        db.prepare(`
            UPDATE notifications
            SET destinationType = 'plant', targetPlantId = 'money-plant', offerBadge = 'NEW OFFER', offerDiscount = '50% OFF', link = 'pages/plant-detail.html?id=money-plant'
            WHERE id = 'notif_seed_003' AND (destinationType IS NULL OR destinationType = '' OR destinationType = 'page')
        `).run();
    }
} catch (e) {
    // Ignore error if already seeded
}

// Seed / Update Admin Accounts
function seedDefaultAccounts() {
    const checkStmt = db.prepare("SELECT id FROM users WHERE email = ?");

    const defaultAccounts = [
        {
            id: "user_admin_001",
            name: "GreenLeaf Admin",
            email: "admin@greenleaf.com",
            password: "123456",
            role: "admin",
            phone: "9876543210",
            dob: "1995-01-01",
            address: "123 Botanical Boulevard, Green City"
        },
        {
            id: "user_demo_002",
            name: "Niranjana",
            email: "niranjana2@test.com",
            password: "123456",
            role: "customer",
            phone: "9876543210",
            dob: "1998-05-15",
            address: "45 Garden Avenue, Eco Hills"
        }
    ];

    const insertStmt = db.prepare(`
        INSERT INTO users (id, name, email, password, role, phone, dob, address, createdAt, updatedAt)
        VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?)
    `);

    for (const acc of defaultAccounts) {
        const existing = checkStmt.get(acc.email);
        if (!existing) {
            const salt = bcrypt.genSaltSync(10);
            const hashedPassword = bcrypt.hashSync(acc.password, salt);
            const now = new Date().toISOString();

            insertStmt.run(
                acc.id,
                acc.name,
                acc.email,
                hashedPassword,
                acc.role,
                acc.phone,
                acc.dob,
                acc.address,
                now,
                now
            );
            console.log(`🌱 Seeded default account: ${acc.email} (${acc.role})`);
        } else {
            db.prepare("UPDATE users SET role = ? WHERE email = ?").run(acc.role, acc.email);
        }
    }

    // Set Sudhakar N as Admin
    db.prepare("UPDATE users SET role = 'admin' WHERE LOWER(email) = LOWER('sudhakarnatarajan501@gmail.com')").run();
}

seedDefaultAccounts();

// Seed Default Plants if catalog is sparse
function seedDefaultPlants() {
    const checkCount = db.prepare("SELECT COUNT(*) as count FROM plants").get();
    const defaultCatalog = [
        {
            id: "money-plant",
            name: "Money Plant",
            category: "Indoor Plant",
            price: 299,
            rating: 4.8,
            image: "images/plants/money-plant.jpeg",
            description: "A trailing beauty with glossy heart-shaped foliage. Believed to bring prosperity and positive energy.",
            watering: "Once every 7–10 days",
            sunlight: "Bright indirect light",
            careInstructions: "Wipe leaves occasionally, prune trailing vines to encourage dense growth.",
            plantType: "Climbing / Trailing Vine",
            suitablePlace: "Living rooms, office desks, hanging baskets",
            height: "30 cm – 2 m",
            potSize: "4–6 inch pot",
            careLevel: "Easy - Beginner Friendly",
            benefits: ["Air Purifying", "Low Maintenance", "Vibrant Evergreen Foliage"],
            isPublished: 1
        },
        {
            id: "snake-plant",
            name: "Snake Plant",
            category: "Indoor Plant",
            price: 349,
            rating: 4.9,
            image: "images/plants/snake-plant.jpeg",
            description: "Architectural upright sword-like foliage that releases oxygen at night and removes indoor toxins.",
            watering: "Once every 2–3 weeks",
            sunlight: "Low to bright indirect light",
            careInstructions: "Allow soil to dry completely between waterings.",
            plantType: "Upright Succulent",
            suitablePlace: "Bedrooms, living rooms, low-light corners",
            height: "40 cm – 90 cm",
            potSize: "5–8 inch pot",
            careLevel: "Easy - Beginner Friendly",
            benefits: ["Night Oxygen Producer", "NASA Air Purifier", "Drought Tolerant"],
            isPublished: 1
        },
        {
            id: "jade-plant",
            name: "Jade Plant",
            category: "Succulent Plant",
            price: 399,
            rating: 4.7,
            image: "images/plants/jade-plant.jpeg",
            description: "Charming succulent with plump emerald jade leaves and woody bonsai-like stems.",
            watering: "Once every 10–14 days",
            sunlight: "Direct to bright indirect light",
            careInstructions: "Use well-draining succulent soil and sunny window sill.",
            plantType: "Crassula Ovata Succulent",
            suitablePlace: "Sunny window sills, balconies, office desks",
            height: "20 cm – 50 cm",
            potSize: "4–6 inch pot",
            careLevel: "Easy - Beginner Friendly",
            benefits: ["Feng Shui Good Fortune", "Drought Resistant", "Long Living"],
            isPublished: 1
        },
        {
            id: "outdoor-palm",
            name: "Outdoor Palm",
            category: "Outdoor Plant",
            price: 499,
            rating: 4.8,
            image: "images/plants/outdoor-palm.jpeg",
            description: "Feathery tropical fronds that bring a lush resort ambiance to your garden or terrace.",
            watering: "Every 2–3 days",
            sunlight: "Full sun to partial shade",
            careInstructions: "Keep soil evenly moist, fertilize during growing season.",
            plantType: "Tropical Palm",
            suitablePlace: "Patios, balconies, outdoor garden borders",
            height: "1 m – 2.5 m",
            potSize: "10–14 inch pot",
            careLevel: "Moderate",
            benefits: ["Tropical Aesthetic", "Natural Wind & Sun Shade", "Rapid Outdoor Growth"],
            isPublished: 1
        },
        {
            id: "rose",
            name: "Rose Plant",
            category: "Flowering Plant",
            price: 249,
            rating: 4.6,
            image: "images/plants/rose.jpeg",
            description: "Classic fragrant blossoms with rich velvety petals. A romantic addition to gardens and balconies.",
            watering: "Daily or when topsoil feels dry",
            sunlight: "Direct sunlight 6+ hours daily",
            careInstructions: "Deadhead spent blooms to encourage continuous floral flushes.",
            plantType: "Flowering Shrub",
            suitablePlace: "Sunny balconies, terrace gardens, courtyards",
            height: "45 cm – 90 cm",
            potSize: "8–12 inch pot",
            careLevel: "Moderate",
            benefits: ["Sweet Natural Fragrance", "Vibrant Floral Blooms", "Pollinator Magnet"],
            isPublished: 1
        },
        {
            id: "hibiscus",
            name: "Hibiscus",
            category: "Flowering Plant",
            price: 279,
            rating: 4.7,
            image: "images/plants/hibiscus.jpeg",
            description: "Exotic trumpet flowers in striking tropical crimson. Blooms abundantly in warm sunlight.",
            watering: "Water when top inch of soil is dry",
            sunlight: "Direct sunlight 5–6 hours",
            careInstructions: "Prune in spring, provide regular potassium-rich organic feed.",
            plantType: "Tropical Flowering Shrub",
            suitablePlace: "Terraces, garden beds, open sunny balconies",
            height: "60 cm – 1.5 m",
            potSize: "8–10 inch pot",
            careLevel: "Moderate",
            benefits: ["Daily Fresh Blooms", "Ayurvedic Hair Care Use", "Eye-catching Colors"],
            isPublished: 1
        },
        {
            id: "aloe-vera",
            name: "Aloe Vera",
            category: "Medicinal Plant",
            price: 199,
            rating: 4.9,
            image: "images/plants/aloe-vera.jpeg",
            description: "Thick succulent leaves brimming with soothing pure aloe gel. A timeless home wellness essential.",
            watering: "Once every 10–14 days",
            sunlight: "Bright indirect to direct light",
            careInstructions: "Use porous terracotta pots and sandy well-draining cactus mix.",
            plantType: "Medicinal Succulent",
            suitablePlace: "Kitchen window sills, balconies, office desks",
            height: "25 cm – 45 cm",
            potSize: "5–7 inch pot",
            careLevel: "Easy - Beginner Friendly",
            benefits: ["Instant Skin Soothing Gel", "First Aid Natural Care", "Drought Tolerant"],
            isPublished: 1
        },
        {
            id: "tulsi",
            name: "Tulsi (Holy Basil)",
            category: "Medicinal Plant",
            price: 149,
            rating: 5.0,
            image: "images/plants/tulsi.jpeg",
            description: "Sacred Ayurvedic herb revered for purity, aroma, and therapeutic immunity-boosting herbal teas.",
            watering: "Daily moderate watering",
            sunlight: "Direct morning sunlight 4+ hours",
            careInstructions: "Pinch flower buds to keep foliage lush and tender.",
            plantType: "Aromatic Medicinal Herb",
            suitablePlace: "Courtyards, temple spaces, sunny balconies",
            height: "30 cm – 60 cm",
            potSize: "6–8 inch pot",
            careLevel: "Easy - Beginner Friendly",
            benefits: ["Immunity Boosting Herbal Tea", "Natural Mosquito Deterrent", "Sacred Cultural Presence"],
            isPublished: 1
        }
    ];

    if (checkCount.count < 4) {
        const insertStmt = db.prepare(`
            INSERT OR REPLACE INTO plants (
                id, name, category, price, rating, image, description,
                watering, sunlight, careInstructions, plantType, suitablePlace,
                height, potSize, careLevel, benefits, isPublished, createdAt, updatedAt
            ) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)
        `);

        const now = new Date().toISOString();
        for (const p of defaultCatalog) {
            insertStmt.run(
                p.id,
                p.name,
                p.category,
                p.price,
                p.rating,
                p.image,
                p.description,
                p.watering,
                p.sunlight,
                p.careInstructions,
                p.plantType,
                p.suitablePlace,
                p.height,
                p.potSize,
                p.careLevel,
                JSON.stringify(p.benefits),
                p.isPublished,
                now,
                now
            );
        }
        console.log("🌱 Default GreenLeaf catalog seeded with localhost images.");
    } else {
        // Fix any rose plant misassigned to money-plant image
        db.prepare("UPDATE plants SET image = 'images/plants/rose.jpeg' WHERE LOWER(name) LIKE '%rose%' AND image LIKE '%money-plant%'").run();
        
        // Seed default top-view images if empty
        const defaultDiffMap = {
            "money-plant": "images/diff_angle/money-plant-diffangle.jpeg",
            "snake-plant": "images/diff_angle/snake-plant-diffangle.jpeg",
            "jade-plant": "images/diff_angle/jade-plant-diffangle.jpeg",
            "outdoor-palm": "images/diff_angle/outdoor-palm-diffangle.jpeg",
            "rose": "images/diff_angle/rose-diffangle.jpeg",
            "hibiscus": "images/diff_angle/hibiscus-diffangle.jpeg",
            "aloe-vera": "images/diff_angle/aloe-vera-diffangle.jpeg",
            "tulsi": "images/diff_angle/tulsi-diffangle.jpeg"
        };
        const updateTopStmt = db.prepare("UPDATE plants SET topViewImage = ? WHERE id = ? AND (topViewImage IS NULL OR topViewImage = '')");
        for (const [id, topPath] of Object.entries(defaultDiffMap)) {
            updateTopStmt.run(topPath, id);
        }
    }

    // Ensure all 32 document plants exist safely without touching existing records
    try {
        const { runComparison } = require("./import-doc-plants");
        const { toInsert } = runComparison();
        if (toInsert && toInsert.length > 0) {
            const insertStmt = db.prepare(`
                INSERT INTO plants (
                    id, name, category, price, rating, image, topViewImage, description,
                    watering, sunlight, careInstructions, plantType, suitablePlace,
                    height, potSize, careLevel, benefits, isPublished, createdAt, updatedAt
                ) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)
            `);
            const now = new Date().toISOString();
            for (const p of toInsert) {
                insertStmt.run(
                    p.id,
                    p.name,
                    p.category,
                    p.price,
                    p.rating,
                    "",
                    "",
                    p.description,
                    p.watering,
                    p.sunlight,
                    p.careInstructions,
                    p.plantType,
                    p.suitablePlace,
                    p.height,
                    p.potSize,
                    p.careLevel,
                    JSON.stringify(p.benefits),
                    1,
                    now,
                    now
                );
            }
        }
    } catch (e) {
        // Safe fallback if helper unavailable
    }
}

seedDefaultPlants();

// ==========================================
// USER HELPERS
// ==========================================
function sanitizeUser(row) {
    if (!row) return null;
    const { password, ...user } = row;
    return {
        ...user,
        role: user.role || "customer",
        _id: user.id
    };
}

function getUserByEmail(email) {
    if (!email) return null;
    const stmt = db.prepare("SELECT * FROM users WHERE LOWER(email) = LOWER(?)");
    return stmt.get(email.trim());
}

function getUserById(id) {
    if (!id) return null;
    const stmt = db.prepare("SELECT * FROM users WHERE id = ?");
    return stmt.get(id);
}

function getAllUsers() {
    const stmt = db.prepare("SELECT id, name, email, role, phone, dob, address, createdAt FROM users ORDER BY createdAt DESC");
    return stmt.all().map(sanitizeUser);
}

function createUser({ name, email, password, phone, dob, address, role }) {
    const id = "usr_" + Date.now() + "_" + Math.random().toString(36).substring(2, 7);
    const now = new Date().toISOString();
    const userRole = role || "customer";

    const stmt = db.prepare(`
        INSERT INTO users (id, name, email, password, role, phone, dob, address, createdAt, updatedAt)
        VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?)
    `);

    stmt.run(
        id,
        name.trim(),
        email.toLowerCase().trim(),
        password,
        userRole,
        phone ? phone.trim() : "",
        dob || "",
        address ? address.trim() : "",
        now,
        now
    );

    return getUserById(id);
}

function updateUserPassword(email, newHashedPassword) {
    const now = new Date().toISOString();
    const stmt = db.prepare(`
        UPDATE users 
        SET password = ?, updatedAt = ? 
        WHERE LOWER(email) = LOWER(?)
    `);
    const result = stmt.run(newHashedPassword, now, email.toLowerCase().trim());
    return result.changes > 0;
}

function updateUserRole(email, role) {
    const now = new Date().toISOString();
    const stmt = db.prepare(`
        UPDATE users 
        SET role = ?, updatedAt = ? 
        WHERE LOWER(email) = LOWER(?)
    `);
    const result = stmt.run(role, now, email.toLowerCase().trim());
    return result.changes > 0;
}

// ==========================================
// PLANT HELPERS (CRUD & Live Publishing)
// ==========================================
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

function getPlants(options = {}) {
    const { onlyPublished = false, category = null } = options;
    let query = "SELECT * FROM plants";
    const conditions = [];
    const params = [];

    if (onlyPublished) {
        conditions.push("isPublished = 1");
    }
    if (category) {
        conditions.push("LOWER(category) LIKE ?");
        params.push(`%${category.toLowerCase()}%`);
    }

    if (conditions.length > 0) {
        query += " WHERE " + conditions.join(" AND ");
    }

    query += " ORDER BY createdAt DESC";

    const stmt = db.prepare(query);
    const rows = params.length > 0 ? stmt.all(...params) : stmt.all();
    return rows.map(parsePlant);
}

function getPlantById(id) {
    if (!id) return null;
    const cleanId = String(id).trim();

    // 1. Exact ID match
    let stmt = db.prepare("SELECT * FROM plants WHERE id = ?");
    let row = stmt.get(cleanId);
    if (row) return parsePlant(row);

    // 2. Case-insensitive ID match
    stmt = db.prepare("SELECT * FROM plants WHERE LOWER(id) = LOWER(?)");
    row = stmt.get(cleanId);
    if (row) return parsePlant(row);

    // 3. Match by extracted timestamp or numeric suffix if present in id
    const numMatch = cleanId.match(/\d{6,}/);
    if (numMatch) {
        stmt = db.prepare("SELECT * FROM plants WHERE id LIKE ?");
        row = stmt.get(`%${numMatch[0]}%`);
        if (row) return parsePlant(row);
    }

    // 4. Match by extracted name text from slug
    const textOnly = cleanId
        .replace(/^plant[-_]/i, "")
        .replace(/[-_]\d+$/, "")
        .replace(/[-_]/g, " ")
        .trim();

    if (textOnly) {
        stmt = db.prepare("SELECT * FROM plants WHERE LOWER(name) = LOWER(?) OR LOWER(name) LIKE ? OR LOWER(id) LIKE ?");
        row = stmt.get(textOnly, `%${textOnly.toLowerCase()}%`, `%${textOnly.toLowerCase().replace(/\s+/g, "-")}%`);
        if (row) return parsePlant(row);
    }

    return null;
}

function createPlant(data) {
    const now = new Date().toISOString();
    let id = data.id;
    if (!id) {
        const slug = (data.name || "plant").toLowerCase().trim().replace(/[^a-z0-9]+/g, "-").replace(/^-+|-+$/g, "");
        id = slug || ("plant_" + Date.now());
        const existing = db.prepare("SELECT id FROM plants WHERE id = ?").get(id);
        if (existing) {
            id = `${slug}-${Date.now().toString().slice(-4)}`;
        }
    } else {
        id = data.id.toLowerCase().trim().replace(/[^a-z0-9_-]/g, "-");
    }

    const benefitsJSON = Array.isArray(data.benefits)
        ? JSON.stringify(data.benefits)
        : (typeof data.benefits === "string" ? data.benefits : "[]");

    const stockQty = data.stock_quantity !== undefined && data.stock_quantity !== null
        ? parseInt(data.stock_quantity, 10)
        : 25;

    const isPetSafe = data.is_pet_safe !== undefined ? (data.is_pet_safe ? 1 : 0) : 0;
    const petBadge = data.pet_safety_badge !== undefined ? (data.pet_safety_badge ? 1 : 0) : 1;
    const quizLight = data.quiz_light || "indirect";
    const quizWater = data.quiz_water || "moderate";
    const quizExp = data.quiz_experience || "beginner";

    const stmt = db.prepare(`
        INSERT INTO plants (
            id, name, category, price, rating, image, topViewImage, description,
            watering, sunlight, careInstructions, plantType, suitablePlace,
            height, potSize, careLevel, benefits, stock_quantity,
            is_pet_safe, pet_safety_badge, quiz_light, quiz_water, quiz_experience,
            isPublished, createdAt, updatedAt
        ) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)
    `);

    stmt.run(
        id,
        data.name ? data.name.trim() : "Untitled Plant",
        data.category ? data.category.trim() : "Indoor Plant",
        parseFloat(data.price) || 0,
        parseFloat(data.rating) || 5.0,
        data.image || "images/plants/money-plant.jpeg",
        data.topViewImage || "",
        data.description || "",
        data.watering || "",
        data.sunlight || "",
        data.careInstructions || "",
        data.plantType || "",
        data.suitablePlace || "",
        data.height || "",
        data.potSize || "",
        data.careLevel || "Easy",
        benefitsJSON,
        stockQty,
        isPetSafe,
        petBadge,
        quizLight,
        quizWater,
        quizExp,
        data.isPublished !== undefined ? (data.isPublished ? 1 : 0) : 1,
        now,
        now
    );

    return getPlantById(id);
}

function updatePlant(id, data) {
    const existing = getPlantById(id);
    if (!existing) return null;

    const now = new Date().toISOString();
    const benefitsJSON = data.benefits !== undefined
        ? (Array.isArray(data.benefits) ? JSON.stringify(data.benefits) : data.benefits)
        : JSON.stringify(existing.benefits);

    const stockQty = data.stock_quantity !== undefined && data.stock_quantity !== null
        ? parseInt(data.stock_quantity, 10)
        : (existing.stock_quantity !== undefined ? existing.stock_quantity : 25);

    const isPetSafe = data.is_pet_safe !== undefined
        ? (data.is_pet_safe ? 1 : 0)
        : (existing.is_pet_safe ? 1 : 0);

    const petBadge = data.pet_safety_badge !== undefined
        ? (data.pet_safety_badge ? 1 : 0)
        : (existing.pet_safety_badge !== undefined ? (existing.pet_safety_badge ? 1 : 0) : 1);

    const quizLight = data.quiz_light !== undefined ? data.quiz_light : (existing.quiz_light || "indirect");
    const quizWater = data.quiz_water !== undefined ? data.quiz_water : (existing.quiz_water || "moderate");
    const quizExp = data.quiz_experience !== undefined ? data.quiz_experience : (existing.quiz_experience || "beginner");

    const stmt = db.prepare(`
        UPDATE plants SET
            name = ?,
            category = ?,
            price = ?,
            rating = ?,
            image = ?,
            topViewImage = ?,
            description = ?,
            watering = ?,
            sunlight = ?,
            careInstructions = ?,
            plantType = ?,
            suitablePlace = ?,
            height = ?,
            potSize = ?,
            careLevel = ?,
            benefits = ?,
            stock_quantity = ?,
            is_pet_safe = ?,
            pet_safety_badge = ?,
            quiz_light = ?,
            quiz_water = ?,
            quiz_experience = ?,
            isPublished = ?,
            updatedAt = ?
        WHERE id = ?
    `);

    stmt.run(
        data.name !== undefined ? data.name.trim() : existing.name,
        data.category !== undefined ? data.category.trim() : existing.category,
        data.price !== undefined ? parseFloat(data.price) : existing.price,
        data.rating !== undefined ? parseFloat(data.rating) : existing.rating,
        data.image !== undefined ? data.image : existing.image,
        data.topViewImage !== undefined ? data.topViewImage : (existing.topViewImage || ""),
        data.description !== undefined ? data.description : existing.description,
        data.watering !== undefined ? data.watering : existing.watering,
        data.sunlight !== undefined ? data.sunlight : existing.sunlight,
        data.careInstructions !== undefined ? data.careInstructions : existing.careInstructions,
        data.plantType !== undefined ? data.plantType : existing.plantType,
        data.suitablePlace !== undefined ? data.suitablePlace : existing.suitablePlace,
        data.height !== undefined ? data.height : existing.height,
        data.potSize !== undefined ? data.potSize : existing.potSize,
        data.careLevel !== undefined ? data.careLevel : existing.careLevel,
        benefitsJSON,
        stockQty,
        isPetSafe,
        petBadge,
        quizLight,
        quizWater,
        quizExp,
        data.isPublished !== undefined ? (data.isPublished ? 1 : 0) : (existing.isPublished ? 1 : 0),
        now,
        id
    );

    return getPlantById(id);
}

function deletePlant(id) {
    const stmt = db.prepare("DELETE FROM plants WHERE id = ?");
    const result = stmt.run(id);
    return result.changes > 0;
}

// ==========================================
// TESTIMONIAL HELPERS (Post/Publish/Unpublish)
// ==========================================
function parseTestimonial(row) {
    if (!row) return null;
    return {
        ...row,
        isPublished: Boolean(row.isPublished)
    };
}

function getTestimonials(options = {}) {
    const { onlyPublished = false } = options;
    let query = "SELECT * FROM testimonials";
    if (onlyPublished) {
        query += " WHERE isPublished = 1";
    }
    query += " ORDER BY createdAt DESC";
    const stmt = db.prepare(query);
    return stmt.all().map(parseTestimonial);
}

function getTestimonialById(id) {
    if (!id) return null;
    const stmt = db.prepare("SELECT * FROM testimonials WHERE id = ?");
    return parseTestimonial(stmt.get(id));
}

function createTestimonial(data) {
    const id = "tst_" + Date.now() + "_" + Math.random().toString(36).substring(2, 6);
    const now = new Date().toISOString();

    const stmt = db.prepare(`
        INSERT INTO testimonials (id, name, rating, comment, avatar, location, isPublished, createdAt, updatedAt)
        VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?)
    `);

    stmt.run(
        id,
        data.name ? data.name.trim() : "Anonymous",
        parseFloat(data.rating) || 5.0,
        data.comment ? data.comment.trim() : "",
        data.avatar || "",
        data.location ? data.location.trim() : "India",
        data.isPublished !== undefined ? (data.isPublished ? 1 : 0) : 1,
        now,
        now
    );

    return getTestimonialById(id);
}

function updateTestimonial(id, data) {
    const existing = getTestimonialById(id);
    if (!existing) return null;

    const now = new Date().toISOString();
    const stmt = db.prepare(`
        UPDATE testimonials SET
            name = ?,
            rating = ?,
            comment = ?,
            avatar = ?,
            location = ?,
            isPublished = ?,
            updatedAt = ?
        WHERE id = ?
    `);

    stmt.run(
        data.name !== undefined ? data.name.trim() : existing.name,
        data.rating !== undefined ? parseFloat(data.rating) : existing.rating,
        data.comment !== undefined ? data.comment.trim() : existing.comment,
        data.avatar !== undefined ? data.avatar : existing.avatar,
        data.location !== undefined ? data.location.trim() : existing.location,
        data.isPublished !== undefined ? (data.isPublished ? 1 : 0) : (existing.isPublished ? 1 : 0),
        now,
        id
    );

    return getTestimonialById(id);
}

function deleteTestimonial(id) {
    const stmt = db.prepare("DELETE FROM testimonials WHERE id = ?");
    const result = stmt.run(id);
    return result.changes > 0;
}

// ==========================================
// ADMIN STATS
// ==========================================
function getAdminStats() {
    const usersCount = db.prepare("SELECT COUNT(*) as count FROM users").get().count;
    const plantsCount = db.prepare("SELECT COUNT(*) as count FROM plants").get().count;
    const publishedPlantsCount = db.prepare("SELECT COUNT(*) as count FROM plants WHERE isPublished = 1").get().count;
    const testimonialsCount = db.prepare("SELECT COUNT(*) as count FROM testimonials").get().count;
    const publishedTestimonialsCount = db.prepare("SELECT COUNT(*) as count FROM testimonials WHERE isPublished = 1").get().count;
    const notificationsCount = db.prepare("SELECT COUNT(*) as count FROM notifications").get().count;
    const publishedNotificationsCount = db.prepare("SELECT COUNT(*) as count FROM notifications WHERE isPublished = 1").get().count;

    let ordersCount = 0;
    let totalRevenue = 0;
    let pendingOrdersCount = 0;
    try {
        ordersCount = db.prepare("SELECT COUNT(*) as count FROM orders").get().count;
        const revenueRow = db.prepare("SELECT SUM(total) as revenue FROM orders WHERE order_status != 'Cancelled'").get();
        totalRevenue = revenueRow && revenueRow.revenue ? Number(revenueRow.revenue) : 0;
        pendingOrdersCount = db.prepare("SELECT COUNT(*) as count FROM orders WHERE order_status = 'Pending'").get().count;
    } catch (e) {
        // Fallback if table not ready
    }

    return {
        totalUsers: usersCount,
        totalPlants: plantsCount,
        publishedPlants: publishedPlantsCount,
        totalTestimonials: testimonialsCount,
        publishedTestimonials: publishedTestimonialsCount,
        totalNotifications: notificationsCount,
        publishedNotifications: publishedNotificationsCount,
        totalOrders: ordersCount,
        totalRevenue: Math.round(totalRevenue),
        pendingOrders: pendingOrdersCount
    };
}

// ==========================================
// ANNOUNCEMENT / NEWS TICKER
// ==========================================
function getAnnouncement() {
    let ann = db.prepare("SELECT * FROM announcements WHERE id = 'default_announcement'").get();
    if (!ann) {
        const now = new Date().toISOString();
        db.prepare("INSERT INTO announcements (id, text, isEnabled, updatedAt) VALUES ('default_announcement', '', 0, ?)").run(now);
        ann = { id: "default_announcement", text: "", isEnabled: 0, updatedAt: now };
    }
    return {
        id: ann.id,
        text: ann.text || "",
        isEnabled: Boolean(ann.isEnabled),
        updatedAt: ann.updatedAt
    };
}

function updateAnnouncement(data) {
    const existing = getAnnouncement();
    const now = new Date().toISOString();
    const newText = data && data.text !== undefined ? String(data.text).trim() : existing.text;
    const newIsEnabled = data && data.isEnabled !== undefined ? (data.isEnabled ? 1 : 0) : (existing.isEnabled ? 1 : 0);

    const stmt = db.prepare(`
        UPDATE announcements
        SET text = ?, isEnabled = ?, updatedAt = ?
        WHERE id = 'default_announcement'
    `);
    stmt.run(newText, newIsEnabled, now);

    return getAnnouncement();
}

// ==========================================
// NOTIFICATIONS MANAGEMENT (CRUD)
// ==========================================
function getNotifications({ onlyPublished = true, type = null } = {}) {
    let query = "SELECT * FROM notifications";
    const conditions = [];
    const params = [];

    if (onlyPublished) {
        conditions.push("isPublished = 1");
    }

    if (type && type !== "all") {
        conditions.push("type = ?");
        params.push(type);
    }

    if (conditions.length > 0) {
        query += " WHERE " + conditions.join(" AND ");
    }

    query += " ORDER BY createdAt DESC";

    const rows = db.prepare(query).all(...params);
    return rows.map((r) => ({
        ...r,
        isPublished: Boolean(r.isPublished)
    }));
}

function getNotificationById(id) {
    const row = db.prepare("SELECT * FROM notifications WHERE id = ?").get(id);
    if (!row) return null;
    return {
        ...row,
        isPublished: Boolean(row.isPublished)
    };
}

function createNotification(data) {
    const now = new Date().toISOString();
    const id = "notif_" + Date.now() + "_" + Math.random().toString(36).substring(2, 6);

    const title = data.title ? String(data.title).trim() : "Store Notice";
    const message = data.message ? String(data.message).trim() : "";
    const type = data.type ? String(data.type).trim() : "promo";
    const destinationType = data.destinationType === "plant" ? "plant" : "page";
    const targetPlantId = data.targetPlantId ? String(data.targetPlantId).trim() : "";
    const targetPage = data.targetPage ? String(data.targetPage).trim() : (destinationType === "page" ? "plants" : "");
    const offerBadge = data.offerBadge ? String(data.offerBadge).trim() : (destinationType === "plant" ? "NEW OFFER" : "WEEKEND SALE");
    const offerDiscount = data.offerDiscount ? String(data.offerDiscount).trim() : "";

    let link = "";
    if (destinationType === "plant" && targetPlantId) {
        link = `pages/plant-detail.html?id=${encodeURIComponent(targetPlantId)}`;
    } else if (destinationType === "page" && targetPage) {
        link = `pages/${targetPage}.html`;
    } else if (data.link) {
        link = String(data.link).trim();
    }

    const isPublished = data.isPublished !== undefined ? (data.isPublished ? 1 : 0) : 1;

    const stmt = db.prepare(`
        INSERT INTO notifications (id, title, message, type, destinationType, targetPlantId, targetPage, offerBadge, offerDiscount, link, isPublished, createdAt, updatedAt)
        VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)
    `);

    stmt.run(id, title, message, type, destinationType, targetPlantId, targetPage, offerBadge, offerDiscount, link, isPublished, now, now);
    return getNotificationById(id);
}

function updateNotification(id, data) {
    const existing = getNotificationById(id);
    if (!existing) return null;

    const now = new Date().toISOString();
    const title = data.title !== undefined ? String(data.title).trim() : existing.title;
    const message = data.message !== undefined ? String(data.message).trim() : existing.message;
    const type = data.type !== undefined ? String(data.type).trim() : existing.type;
    const destinationType = data.destinationType !== undefined ? (data.destinationType === "plant" ? "plant" : "page") : (existing.destinationType || "page");
    const targetPlantId = data.targetPlantId !== undefined ? String(data.targetPlantId).trim() : (existing.targetPlantId || "");
    const targetPage = data.targetPage !== undefined ? String(data.targetPage).trim() : (existing.targetPage || (destinationType === "page" ? "plants" : ""));
    const offerBadge = data.offerBadge !== undefined ? String(data.offerBadge).trim() : (existing.offerBadge || (destinationType === "plant" ? "NEW OFFER" : "WEEKEND SALE"));
    const offerDiscount = data.offerDiscount !== undefined ? String(data.offerDiscount).trim() : (existing.offerDiscount || "");

    let link = existing.link;
    if (data.link !== undefined && data.link !== "") {
        link = String(data.link).trim();
    } else if (destinationType === "plant" && targetPlantId) {
        link = `pages/plant-detail.html?id=${encodeURIComponent(targetPlantId)}`;
    } else if (destinationType === "page" && targetPage) {
        link = `pages/${targetPage}.html`;
    }

    const isPublished = data.isPublished !== undefined ? (data.isPublished ? 1 : 0) : (existing.isPublished ? 1 : 0);

    const stmt = db.prepare(`
        UPDATE notifications
        SET title = ?, message = ?, type = ?, destinationType = ?, targetPlantId = ?, targetPage = ?, offerBadge = ?, offerDiscount = ?, link = ?, isPublished = ?, updatedAt = ?
        WHERE id = ?
    `);

    stmt.run(title, message, type, destinationType, targetPlantId, targetPage, offerBadge, offerDiscount, link, isPublished, now, id);
    return getNotificationById(id);
}

function deleteNotification(id) {
    const stmt = db.prepare("DELETE FROM notifications WHERE id = ?");
    const result = stmt.run(id);
    return result.changes > 0;
}

// ==========================================
// ORDER MANAGEMENT (Phase 1 Core E-Commerce)
// ==========================================

function generateUniqueOrderId() {
    let orderId = "";
    let isUnique = false;
    while (!isUnique) {
        const rand4 = Math.floor(1000 + Math.random() * 9000);
        orderId = `GL-2026-${rand4}`;
        const existing = db.prepare("SELECT id FROM orders WHERE order_id = ?").get(orderId);
        if (!existing) {
            isUnique = true;
        }
    }
    return orderId;
}

function generateTrackingNumber() {
    const rand = Math.floor(100000 + Math.random() * 900000);
    return `TRK-GL-${rand}`;
}

function getOrderItemsByOrderId(orderId) {
    const stmt = db.prepare("SELECT * FROM order_items WHERE order_id = ?");
    return stmt.all(orderId);
}

function parseOrder(orderRow) {
    if (!orderRow) return null;
    let shippingAddress = orderRow.shipping_address;
    try {
        if (typeof shippingAddress === "string" && (shippingAddress.startsWith("{") || shippingAddress.startsWith("["))) {
            shippingAddress = JSON.parse(shippingAddress);
        }
    } catch (e) {
        // Keep as string
    }

    const items = getOrderItemsByOrderId(orderRow.order_id);

    return {
        ...orderRow,
        coupon_code: orderRow.coupon_code || "",
        gift_option: Boolean(orderRow.gift_option),
        gift_wrap: Boolean(orderRow.gift_wrap),
        shipping_address: shippingAddress,
        items: items
    };
}

// ==========================================
// COUPON MANAGEMENT METHODS
// ==========================================

function getAllCouponsAdmin() {
    return db.prepare("SELECT * FROM coupons ORDER BY datetime(created_at) DESC, created_at DESC").all();
}

function getCouponByCode(code) {
    if (!code) return null;
    const cleanCode = String(code).trim().toUpperCase();
    return db.prepare("SELECT * FROM coupons WHERE UPPER(code) = ?").get(cleanCode);
}

function getCouponById(id) {
    if (!id) return null;
    return db.prepare("SELECT * FROM coupons WHERE id = ?").get(String(id).trim());
}

function createCoupon(data) {
    if (!data.code || !String(data.code).trim()) {
        throw new Error("Coupon code is required.");
    }
    const cleanCode = String(data.code).trim().toUpperCase();
    const existing = getCouponByCode(cleanCode);
    if (existing) {
        throw new Error(`A coupon with code "${cleanCode}" already exists.`);
    }

    const id = "coupon_" + Date.now() + "_" + Math.random().toString(36).substring(2, 7);
    const validTypes = ["percentage", "fixed", "freeship"];
    const discountType = validTypes.includes(data.discount_type) ? data.discount_type : "percentage";
    const discountValue = Math.max(0, Number(data.discount_value) || 0);
    const minOrderAmount = Math.max(0, Number(data.min_order_amount) || 0);
    const maxDiscount = Math.max(0, Number(data.max_discount) || 0);
    const expiryDate = data.expiry_date && String(data.expiry_date).trim() ? String(data.expiry_date).trim() : null;
    const usageLimit = Math.max(0, parseInt(data.usage_limit, 10) || 0);
    const isActive = data.is_active !== undefined ? (data.is_active ? 1 : 0) : 1;
    const now = new Date().toISOString();

    const stmt = db.prepare(`
        INSERT INTO coupons (
            id, code, discount_type, discount_value, min_order_amount,
            max_discount, expiry_date, usage_limit, usage_count, is_active,
            created_at, updated_at
        ) VALUES (
            ?, ?, ?, ?, ?,
            ?, ?, ?, 0, ?,
            ?, ?
        )
    `);

    stmt.run(
        id,
        cleanCode,
        discountType,
        discountValue,
        minOrderAmount,
        maxDiscount,
        expiryDate,
        usageLimit,
        isActive,
        now,
        now
    );

    return getCouponById(id);
}

function updateCoupon(id, data) {
    const existing = getCouponById(id);
    if (!existing) {
        throw new Error("Coupon not found.");
    }

    let cleanCode = existing.code;
    if (data.code && String(data.code).trim()) {
        cleanCode = String(data.code).trim().toUpperCase();
        if (cleanCode !== existing.code) {
            const dup = getCouponByCode(cleanCode);
            if (dup && dup.id !== existing.id) {
                throw new Error(`A coupon with code "${cleanCode}" already exists.`);
            }
        }
    }

    const validTypes = ["percentage", "fixed", "freeship"];
    const discountType = data.discount_type && validTypes.includes(data.discount_type) ? data.discount_type : existing.discount_type;
    const discountValue = data.discount_value !== undefined ? Math.max(0, Number(data.discount_value) || 0) : existing.discount_value;
    const minOrderAmount = data.min_order_amount !== undefined ? Math.max(0, Number(data.min_order_amount) || 0) : existing.min_order_amount;
    const maxDiscount = data.max_discount !== undefined ? Math.max(0, Number(data.max_discount) || 0) : existing.max_discount;
    const expiryDate = data.expiry_date !== undefined ? (data.expiry_date ? String(data.expiry_date).trim() : null) : existing.expiry_date;
    const usageLimit = data.usage_limit !== undefined ? Math.max(0, parseInt(data.usage_limit, 10) || 0) : existing.usage_limit;
    const isActive = data.is_active !== undefined ? (data.is_active ? 1 : 0) : existing.is_active;
    const now = new Date().toISOString();

    const stmt = db.prepare(`
        UPDATE coupons SET
            code = ?,
            discount_type = ?,
            discount_value = ?,
            min_order_amount = ?,
            max_discount = ?,
            expiry_date = ?,
            usage_limit = ?,
            is_active = ?,
            updated_at = ?
        WHERE id = ?
    `);

    stmt.run(
        cleanCode,
        discountType,
        discountValue,
        minOrderAmount,
        maxDiscount,
        expiryDate,
        usageLimit,
        isActive,
        now,
        id
    );

    return getCouponById(id);
}

function deleteCoupon(id) {
    const existing = getCouponById(id);
    if (!existing) {
        return false;
    }
    const stmt = db.prepare("DELETE FROM coupons WHERE id = ?");
    const result = stmt.run(id);
    return result.changes > 0;
}

/**
 * Validate coupon against order subtotal and delivery fee.
 * Backend source of truth.
 */
function validateCouponCalculation({ code, subtotal = 0, delivery_fee = 0 }) {
    if (!code || !String(code).trim()) {
        return { valid: false, message: "Coupon code is required." };
    }

    const cleanCode = String(code).trim().toUpperCase();
    const coupon = getCouponByCode(cleanCode);

    if (!coupon) {
        return {
            valid: false,
            message: `Coupon code "${cleanCode}" does not exist. Please check the code and try again.`
        };
    }

    if (coupon.is_active !== 1) {
        return {
            valid: false,
            message: `Coupon "${coupon.code}" is currently inactive or disabled.`
        };
    }

    // Expiry date verification
    if (coupon.expiry_date) {
        const todayStr = new Date().toISOString().split("T")[0];
        const expiryStr = String(coupon.expiry_date).trim().split("T")[0];
        if (expiryStr < todayStr) {
            return {
                valid: false,
                message: `Coupon "${coupon.code}" expired on ${expiryStr}.`
            };
        }
    }

    // Usage limit verification
    if (coupon.usage_limit > 0 && coupon.usage_count >= coupon.usage_limit) {
        return {
            valid: false,
            message: `Coupon "${coupon.code}" usage limit of ${coupon.usage_limit} redemptions has been reached.`
        };
    }

    // Minimum order amount verification
    const orderSubtotal = Math.max(0, Number(subtotal) || 0);
    if (coupon.min_order_amount > 0 && orderSubtotal < coupon.min_order_amount) {
        return {
            valid: false,
            message: `Coupon "${coupon.code}" requires a minimum order subtotal of ₹${coupon.min_order_amount}. (Your current subtotal: ₹${orderSubtotal})`
        };
    }

    // Calculate discount amount
    let discount = 0;
    let isFreeShipping = false;
    let appliedTo = "subtotal";

    const isFreeshipType = coupon.discount_type === "freeship" || coupon.code === "FREESHIP";

    if (isFreeshipType) {
        // FREESHIP reduces delivery fee ONLY, never plant subtotal
        isFreeShipping = true;
        appliedTo = "delivery";
        discount = Math.max(0, Math.min(delivery_fee, Number(coupon.discount_value) > 0 ? Number(coupon.discount_value) : delivery_fee));
    } else if (coupon.discount_type === "percentage") {
        discount = Math.round((orderSubtotal * coupon.discount_value) / 100);
        if (coupon.max_discount > 0 && discount > coupon.max_discount) {
            discount = coupon.max_discount;
        }
        discount = Math.min(discount, orderSubtotal);
    } else if (coupon.discount_type === "fixed") {
        discount = Math.min(Number(coupon.discount_value) || 0, orderSubtotal);
    }

    return {
        valid: true,
        coupon: {
            id: coupon.id,
            code: coupon.code,
            discount_type: coupon.discount_type,
            discount_value: coupon.discount_value,
            min_order_amount: coupon.min_order_amount,
            max_discount: coupon.max_discount,
            expiry_date: coupon.expiry_date,
            usage_limit: coupon.usage_limit,
            usage_count: coupon.usage_count
        },
        discount: discount,
        is_free_shipping: isFreeShipping,
        applied_to: appliedTo,
        message: `Coupon "${coupon.code}" applied successfully! 🎉`
    };
}

function incrementCouponUsage(code) {
    const now = new Date().toISOString();
    const cleanCode = String(code).trim().toUpperCase();
    const stmt = db.prepare(`
        UPDATE coupons 
        SET usage_count = usage_count + 1, updated_at = ?
        WHERE UPPER(code) = ? AND (usage_limit = 0 OR usage_count < usage_limit)
    `);
    const result = stmt.run(now, cleanCode);
    if (result.changes === 0) {
        throw new Error(`Coupon "${cleanCode}" usage limit was just reached or is no longer available.`);
    }
}

function getOrderById(orderId) {
    if (!orderId) return null;
    const cleanId = String(orderId).trim();
    const row = db.prepare("SELECT * FROM orders WHERE id = ? OR order_id = ?").get(cleanId, cleanId);
    return parseOrder(row);
}

function getOrdersByUserId(userId, userEmail = null) {
    let query = "SELECT * FROM orders WHERE user_id = ?";
    const params = [userId];

    if (userEmail) {
        query += " OR LOWER(customer_email) = LOWER(?)";
        params.push(userEmail);
    }

    query += " ORDER BY datetime(created_at) DESC, created_at DESC";

    const rows = db.prepare(query).all(...params);
    return rows.map(parseOrder);
}

function getAllOrdersAdmin() {
    const rows = db.prepare("SELECT * FROM orders ORDER BY datetime(created_at) DESC, created_at DESC").all();
    return rows.map(parseOrder);
}

/**
 * Transactional Order Creation:
 * 1. Validates user and items
 * 2. Checks and locks stock for each plant
 * 3. Calculates verified subtotal, verified delivery fee, and verified coupon discount
 * 4. Atomic coupon usage increment inside transaction
 * 5. Atomic stock decrement inside transaction
 * 6. Commits order and order items or rolls back completely
 */
function createOrderWithItems(orderData, rawItems) {
    if (!rawItems || !Array.isArray(rawItems) || rawItems.length === 0) {
        throw new Error("Cart is empty. Please add items to your cart before checking out.");
    }

    const createTransaction = db.transaction(() => {
        let serverSubtotal = 0;
        const verifiedItems = [];

        // 1. Validate each item against database and check stock
        for (const item of rawItems) {
            const plantId = item.id || item.plant_id;
            if (!plantId) {
                throw new Error("Invalid plant product specified in cart.");
            }

            const plant = getPlantById(plantId);
            if (!plant) {
                throw new Error(`The plant "${item.name || plantId}" is no longer available in our catalog.`);
            }

            const qty = parseInt(item.quantity, 10);
            if (!qty || qty <= 0) {
                throw new Error(`Invalid quantity for "${plant.name}".`);
            }

            const availableStock = plant.stock_quantity !== undefined && plant.stock_quantity !== null
                ? Number(plant.stock_quantity)
                : 25;

            if (availableStock < qty) {
                throw new Error(
                    availableStock <= 0
                        ? `"${plant.name}" is currently Sold Out.`
                        : `Insufficient stock for "${plant.name}". Only ${availableStock} available (requested ${qty}).`
                );
            }

            const verifiedPrice = Number(plant.price);
            const itemSubtotal = verifiedPrice * qty;
            serverSubtotal += itemSubtotal;

            // Decrement stock safely
            const updateStockStmt = db.prepare("UPDATE plants SET stock_quantity = stock_quantity - ? WHERE id = ?");
            updateStockStmt.run(qty, plant.id);

            verifiedItems.push({
                plant_id: plant.id,
                plant_name: plant.name,
                plant_image: plant.image || item.image || "",
                quantity: qty,
                price: verifiedPrice,
                subtotal: itemSubtotal
            });
        }

        // 2. Server-side delivery fee calculation
        let deliveryFee = 50;
        const deliveryMethod = orderData.delivery_method || "Standard Eco Delivery";

        if (deliveryMethod.includes("Express")) {
            deliveryFee = 120;
        } else if (deliveryMethod.includes("Fragile")) {
            deliveryFee = 90;
        } else {
            // Standard Eco
            if (serverSubtotal >= 1500) {
                deliveryFee = 0; // Free delivery above ₹1500
            } else {
                deliveryFee = 50;
            }
        }

        // 3. Server-side coupon & discount calculation
        let discount = 0;
        let appliedCouponCode = "";
        const couponCodeInput = (orderData.coupon_code || "").trim();

        if (couponCodeInput) {
            const validation = validateCouponCalculation({
                code: couponCodeInput,
                subtotal: serverSubtotal,
                delivery_fee: deliveryFee
            });

            if (!validation.valid) {
                throw new Error(validation.message || "Invalid coupon code.");
            }

            appliedCouponCode = validation.coupon.code;

            if (validation.is_free_shipping) {
                // FREESHIP reduces delivery fee ONLY, never plant subtotal
                const freeShipDiscount = validation.discount; // The delivery fee discount amount
                deliveryFee = Math.max(0, deliveryFee - freeShipDiscount);
                discount = freeShipDiscount;
            } else {
                discount = validation.discount;
            }

            // Increment coupon usage count inside transaction (throws on limit reached -> rolls back)
            incrementCouponUsage(appliedCouponCode);
        } else {
            // Default automatic offer discount (10% for orders >= ₹1000 if no coupon is used)
            if (serverSubtotal >= 1000) {
                discount = Math.round(serverSubtotal * 0.10);
            }
        }

        const giftWrap = orderData.gift_wrap ? 1 : 0;
        const giftWrapFee = giftWrap ? 40 : 0;

        // Compute final total:
        // If free shipping coupon was used, deliveryFee was already reduced
        let total = 0;
        if (appliedCouponCode && (appliedCouponCode.toUpperCase() === "FREESHIP" || appliedCouponCode.toLowerCase().includes("freeship"))) {
            total = Math.max(0, serverSubtotal + deliveryFee + giftWrapFee);
        } else {
            total = Math.max(0, serverSubtotal - discount + deliveryFee + giftWrapFee);
        }

        // 4. Generate IDs
        const id = "ord_" + Date.now() + "_" + Math.random().toString(36).substring(2, 7);
        const orderId = generateUniqueOrderId();
        const trackingNumber = generateTrackingNumber();
        const now = new Date().toISOString();

        let shippingAddressStr = "";
        if (typeof orderData.shipping_address === "object") {
            shippingAddressStr = JSON.stringify(orderData.shipping_address);
        } else {
            shippingAddressStr = String(orderData.shipping_address || "").trim();
        }

        // 5. Insert into orders table
        const insertOrderStmt = db.prepare(`
            INSERT INTO orders (
                id, order_id, user_id, customer_name, customer_email, customer_phone,
                subtotal, discount, delivery_fee, gift_wrap_fee, total,
                payment_method, payment_status, order_status,
                shipping_address, delivery_method,
                gift_option, gift_message, gift_wrap,
                tracking_number, coupon_code, created_at, updated_at
            ) VALUES (
                ?, ?, ?, ?, ?, ?,
                ?, ?, ?, ?, ?,
                ?, ?, ?,
                ?, ?,
                ?, ?, ?,
                ?, ?, ?, ?
            )
        `);

        insertOrderStmt.run(
            id,
            orderId,
            orderData.user_id,
            orderData.customer_name || "Valued Customer",
            (orderData.customer_email || "").toLowerCase().trim(),
            orderData.customer_phone || "",
            serverSubtotal,
            discount,
            deliveryFee,
            giftWrapFee,
            total,
            orderData.payment_method || "UPI (Simulator)",
            orderData.payment_status || "Completed",
            "Pending",
            shippingAddressStr,
            deliveryMethod,
            orderData.gift_option ? 1 : 0,
            orderData.gift_message ? String(orderData.gift_message).trim() : "",
            giftWrap,
            trackingNumber,
            appliedCouponCode,
            now,
            now
        );

        // 6. Insert each item into order_items table
        const insertItemStmt = db.prepare(`
            INSERT INTO order_items (
                id, order_id, plant_id, plant_name, plant_image, quantity, price, subtotal
            ) VALUES (?, ?, ?, ?, ?, ?, ?, ?)
        `);

        for (const item of verifiedItems) {
            const itemId = "item_" + Date.now() + "_" + Math.random().toString(36).substring(2, 6);
            insertItemStmt.run(
                itemId,
                orderId,
                item.plant_id,
                item.plant_name,
                item.plant_image,
                item.quantity,
                item.price,
                item.subtotal
            );
        }

        return getOrderById(orderId);
    });

    return createTransaction();
}

function updateOrderStatus(orderId, newStatus) {
    const validStatuses = ["Pending", "Confirmed", "Packed with Care", "Out for Delivery", "Delivered", "Cancelled"];
    if (!validStatuses.includes(newStatus)) {
        throw new Error(`Invalid status "${newStatus}". Must be one of: ${validStatuses.join(", ")}`);
    }

    const existing = getOrderById(orderId);
    if (!existing) {
        throw new Error("Order not found");
    }

    const now = new Date().toISOString();
    const stmt = db.prepare("UPDATE orders SET order_status = ?, updated_at = ? WHERE order_id = ? OR id = ?");
    stmt.run(newStatus, now, orderId, orderId);

    return getOrderById(orderId);
}

/**
 * Transactional Order Cancellation:
 * Restores stock for each plant item exactly once.
 */
function cancelOrder(orderId, userId, isAdmin = false) {
    const cancelTx = db.transaction(() => {
        const order = getOrderById(orderId);
        if (!order) {
            throw new Error("Order not found");
        }

        if (!isAdmin && order.user_id !== userId) {
            throw new Error("Unauthorized: You do not have permission to cancel this order.");
        }

        if (order.order_status === "Cancelled") {
            throw new Error("This order has already been cancelled.");
        }

        if (!isAdmin && ["Out for Delivery", "Delivered"].includes(order.order_status)) {
            throw new Error(`Cannot cancel order in "${order.order_status}" status. Please contact GreenLeaf customer support.`);
        }

        // Restore stock for each item in the order
        const restoreStockStmt = db.prepare("UPDATE plants SET stock_quantity = stock_quantity + ? WHERE id = ?");
        for (const item of order.items) {
            restoreStockStmt.run(item.quantity, item.plant_id);
        }

        const now = new Date().toISOString();
        const updateStmt = db.prepare("UPDATE orders SET order_status = 'Cancelled', updated_at = ? WHERE order_id = ? OR id = ?");
        updateStmt.run(now, order.order_id, order.id);

        return getOrderById(order.order_id);
    });

    return cancelTx();
}

module.exports = {
    db,
    dbPath,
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
    validateCouponCalculation,
    incrementCouponUsage
};


