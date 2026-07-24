/**
 * Bootstraps the reference data and the first Superadmin account.
 *
 * Usage:
 *   SUPERADMIN_EMAIL=... SUPERADMIN_PHONE=... SUPERADMIN_PASSWORD=... npm run seed
 *
 * Safe to re-run: regions and roles are upserted, and an existing superadmin
 * is left untouched rather than having its password reset.
 */
import "dotenv/config";
import mongoose from "mongoose";
import { connectDB } from "../src/lib/mongodb";
import { RegionModel } from "../src/models/Region";
import { RoleModel } from "../src/models/Role";
import { StaffModel } from "../src/models/Staff";
import { hashPassword } from "../src/lib/auth/password";

const REGIONS = [
  { name: "North", code: "NRT" },
  { name: "North East", code: "NE" },
  { name: "North West", code: "NW" },
  { name: "East", code: "EST" },
  { name: "West", code: "WST" },
  { name: "Central 1", code: "CN1" },
  { name: "Central 2", code: "CN2" },
  { name: "South 1", code: "SO1" },
  { name: "South 2", code: "SO2" },
  { name: "South West", code: "SW" },
];

const ROLES = [
  { name: "Campus Staff", category: "Campus & Ministry" },
  { name: "Regional Coordinator", category: "Campus & Ministry" },
  { name: "Student Ministries Officer", category: "Campus & Ministry" },
  { name: "Media Team", category: "Communications" },
  { name: "Graphic Designer", category: "Communications" },
  { name: "Content Officer", category: "Communications" },
  { name: "Accountant", category: "Finance & Admin" },
  { name: "Finance Officer", category: "Finance & Admin" },
  { name: "HR/Admin Officer", category: "Finance & Admin" },
  { name: "Software Developer", category: "Technology" },
  { name: "IT Support", category: "Technology" },
  { name: "National Director", category: "Leadership" },
  { name: "Regional Director", category: "Leadership" },
];

async function seed() {
  await connectDB();

  for (const region of REGIONS) {
    await RegionModel.updateOne(
      { code: region.code },
      { $setOnInsert: region },
      { upsert: true }
    );
  }
  console.log(`Regions ready (${REGIONS.length}).`);

  for (const role of ROLES) {
    await RoleModel.updateOne(
      { name: role.name },
      { $setOnInsert: { ...role, isActive: true } },
      { upsert: true }
    );
  }
  console.log(`Roles ready (${ROLES.length}).`);

  const email = process.env.SUPERADMIN_EMAIL;
  const phone = process.env.SUPERADMIN_PHONE;
  const password = process.env.SUPERADMIN_PASSWORD;

  if (!email || !phone || !password) {
    console.log(
      "Skipping superadmin: set SUPERADMIN_EMAIL, SUPERADMIN_PHONE and SUPERADMIN_PASSWORD to create one."
    );
    return;
  }

  if (password.length < 10) {
    throw new Error("SUPERADMIN_PASSWORD must be at least 10 characters long.");
  }

  const existing = await StaffModel.findOne({ accessLevel: "superadmin" });

  if (existing) {
    console.log(`Superadmin already exists (${existing.fullName}) — skipping.`);
    return;
  }

  const region = await RegionModel.findOne({ code: "CN1" }).orFail();
  const role = await RoleModel.findOne({ name: "National Director" }).orFail();

  await StaffModel.create({
    fullName: process.env.SUPERADMIN_NAME ?? "EvaSUE Superadmin",
    email,
    phone,
    regionId: region._id,
    roleId: role._id,
    passwordHash: await hashPassword(password),
    accessLevel: "superadmin",
    employmentStatus: "active",
    joinDate: new Date(),
    consentGivenAt: new Date(),
  });

  console.log(`Superadmin created for ${email}.`);
}

seed()
  .catch((error) => {
    console.error(error);
    process.exitCode = 1;
  })
  .finally(() => mongoose.disconnect());
