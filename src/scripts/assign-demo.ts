// Gives a real manager some demo packages, so their dashboard is not empty.
// It MOVES the packages of one demo business (the one with the fewest) to that manager.
// Moving, not copying: a copy would show the same package twice on the public catalog.
//
//   npm run assign:demo -- manager@example.com            shows what it would do (changes nothing)
//   npm run assign:demo -- manager@example.com --apply    does it
import mongoose from "mongoose";
import { connectDB } from "../config/db.js";
import { ManagerProfile } from "../modules/manager-profiles/manager-profile.model.js";
import { Package } from "../modules/packages/package.model.js";
import { User } from "../modules/users/user.model.js";
import { demoManagers } from "./demo-data.js";

const fail = (message: string): never => {
  throw new Error(message);
};

const assignDemo = async () => {
  const args = process.argv.slice(2);
  const email = args.find((arg) => !arg.startsWith("--")) ?? fail("Give the manager's email: npm run assign:demo -- <email> [--apply]");
  const apply = args.includes("--apply");

  await connectDB();
  console.log(`Connected to database "${mongoose.connection.name}"`);

  // The target must be a real manager who already filled in the business profile
  const target = await User.findOne({ email }).select("_id role");
  if (!target) fail(`No account with the email ${email}.`);
  if (target!.role !== "manager") fail(`${email} is not a manager.`);
  if (!(await ManagerProfile.exists({ user: target!._id }))) {
    fail("That manager has no business profile yet. Sign in as them, fill in the Profile page, then run this again.");
  }

  // Count the live packages of each demo business
  const demoUsers = await User.find({ email: { $in: demoManagers.map((manager) => manager.email) } }).select("_id");
  const businesses = [];
  for (const { _id } of demoUsers) {
    const profile = await ManagerProfile.findOne({ user: _id }).select("businessName");
    const packages = await Package.countDocuments({ manager: _id, deletedAt: null });
    if (packages > 0) businesses.push({ id: _id, name: profile?.businessName ?? "(no name)", packages });
  }
  if (businesses.length === 0) fail("The demo businesses have no packages left to move.");

  businesses.sort((a, b) => a.packages - b.packages);
  for (const business of businesses) console.log(`  ${business.name}: ${business.packages} packages`);
  const chosen = businesses[0];
  console.log(`\nThe smallest is "${chosen.name}" (${chosen.packages} packages). Moving them to ${email}.`);

  if (!apply) {
    console.log("Dry run: nothing was changed. Add --apply to do it.");
    return;
  }

  const result = await Package.updateMany({ manager: chosen.id, deletedAt: null }, { $set: { manager: target!._id } });
  console.log(`Done: moved ${result.modifiedCount} packages to ${email}.`);
};

assignDemo()
  .then(() => mongoose.disconnect())
  .catch(async (error) => {
    console.error("Failed:", error instanceof Error ? error.message : error);
    await mongoose.disconnect();
    process.exit(1);
  });
