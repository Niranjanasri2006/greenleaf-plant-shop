const path = require("path");
const { updateUserRole, getUserByEmail, getAllUsers } = require("./db");

const args = process.argv.slice(2);
const email = args[0];
const newRole = args[1] ? args[1].toLowerCase() : null;

if (!email || !newRole) {
    console.log("\n=======================================================");
    console.log("🌿 GreenLeaf - User Role Manager CLI");
    console.log("=======================================================");
    console.log("Usage: node backend/set-role.js <email> <admin|customer>");
    console.log("Example: node backend/set-role.js niranjana2@test.com admin\n");
    console.log("Current Users in greenleaf.db:");
    const users = getAllUsers();
    users.forEach((u) => {
        console.log(` • ${u.email.padEnd(32)} | Name: ${u.name.padEnd(16)} | Role: [${u.role.toUpperCase()}]`);
    });
    console.log("=======================================================\n");
    process.exit(0);
}

if (!["admin", "customer"].includes(newRole)) {
    console.error(`❌ Invalid role: "${newRole}". Must be either "admin" or "customer".`);
    process.exit(1);
}

const user = getUserByEmail(email);
if (!user) {
    console.error(`❌ User with email "${email}" not found in greenleaf.db.`);
    process.exit(1);
}

const success = updateUserRole(email, newRole);
if (success) {
    console.log(`✅ Successfully updated role in greenleaf.db!`);
    console.log(`   User: ${user.name} (${email})`);
    console.log(`   New Role: [${newRole.toUpperCase()}]`);
} else {
    console.error(`❌ Could not update role in greenleaf.db.`);
}
