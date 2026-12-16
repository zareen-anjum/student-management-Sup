require("dotenv").config();

const bcrypt = require("bcryptjs");
const supabase = require("./config/supabase");

const seedUser = async () => {
  const name = process.env.SEED_ADMIN_NAME;
  const email = process.env.SEED_ADMIN_EMAIL?.trim().toLowerCase();
  const password = process.env.SEED_ADMIN_PASSWORD;

  if (!name || !email || !password) {
    throw new Error(
      "Set SEED_ADMIN_NAME, SEED_ADMIN_EMAIL, and SEED_ADMIN_PASSWORD before seeding."
    );
  }

  const { data: existingUser, error: lookupError } = await supabase
    .from("users")
    .select("id")
    .eq("email", email)
    .maybeSingle();

  if (lookupError) throw lookupError;
  if (existingUser) {
    console.log(`Admin account ${email} already exists.`);
    return;
  }

  const passwordHash = await bcrypt.hash(password, 10);
  const { error } = await supabase.from("users").insert({
    name: name.trim(),
    email,
    password_hash: passwordHash,
    role: "admin",
  });

  if (error) throw error;
  console.log(`Admin account ${email} created successfully.`);
};

seedUser().catch((error) => {
  console.error("Admin seed failed:", error.message);
  process.exitCode = 1;
});