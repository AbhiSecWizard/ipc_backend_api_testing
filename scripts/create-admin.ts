
import bcrypt from "bcryptjs";
import mongoose from "mongoose";

import { connectDatabase, disconnectDatabase } from "../src/config/database.js";
import { User } from "../src/database/models/user.model.js";

async function createAdmin(): Promise<void> {
  const name = process.env.ADMIN_NAME;
  const email = process.env.ADMIN_EMAIL?.toLowerCase().trim();
  const password = process.env.ADMIN_PASSWORD;

  if (!name || !email || !password) {
    throw new Error(
      "Set ADMIN_NAME, ADMIN_EMAIL and ADMIN_PASSWORD before running"
    );
  }

  if (password.length < 12) {
    throw new Error("Admin password must be at least 12 characters");
  }

  await connectDatabase();

  try {
    const existingUser = await User.findOne({ email });

    if (existingUser) {
      throw new Error("A user with this email already exists");
    }

    const passwordHash = await bcrypt.hash(password, 12);

    await User.create({
      name,
      email,
      passwordHash,
      role: "super_admin",
      status: "active"
    });

    console.log("Super administrator created successfully");
  } finally {
    await disconnectDatabase();
    await mongoose.disconnect();
  }
}

createAdmin().catch((error: unknown) => {
  console.error("Admin creation failed:", error);
  process.exit(1);
});
