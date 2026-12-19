// Fills the database with fictional demo categories, managers and packages.
// Run it with: npm run seed:demo
// Safe to run again: it only creates what is missing and never changes or deletes anything else.
import mongoose, { type Types } from "mongoose";
import { connectDB } from "../config/db.js";
import { Category } from "../modules/categories/category.model.js";
import { ManagerProfile } from "../modules/manager-profiles/manager-profile.model.js";
import { Package } from "../modules/packages/package.model.js";
import { User } from "../modules/users/user.model.js";
import { demoCategories, demoManagers, demoPackages } from "./demo-data.js";

const seedDemo = async () => {
  await connectDB();
  console.log(`Connected to database "${mongoose.connection.name}"`);

  const created = { categories: 0, managers: 0, packages: 0 };

  // Categories (found by slug)
  const categoryIds = new Map<string, Types.ObjectId>();
  for (const data of demoCategories) {
    let category = await Category.findOne({ slug: data.slug }).select("_id");
    if (!category) {
      category = await Category.create(data);
      created.categories++;
    }
    categoryIds.set(data.slug, category._id);
  }

  // Managers (found by email). They are Better Auth users, so we add them to the "user" collection
  // the way Better Auth does. They have no password, so nobody can sign in as them.
  const managerIds = new Map<string, Types.ObjectId>();
  for (const data of demoManagers) {
    let managerId = (await User.findOne({ email: data.email }).select("_id"))?._id;
    if (!managerId) {
      const now = new Date();
      const result = await User.collection.insertOne({
        name: data.ownerName,
        email: data.email,
        emailVerified: false,
        role: "manager",
        status: "active",
        isDemo: true, // marks it as seed data
        createdAt: now,
        updatedAt: now,
      });
      managerId = result.insertedId as Types.ObjectId;
      created.managers++;
    }

    if (!(await ManagerProfile.exists({ user: managerId }))) {
      await ManagerProfile.create({
        user: managerId,
        businessName: data.businessName,
        description: data.description,
        address: data.address,
        phone: data.phone,
        image: data.image,
      });
    }
    managerIds.set(data.key, managerId);
  }

  // Packages (found by manager and name)
  for (const { manager, category, ...data } of demoPackages) {
    const managerId = managerIds.get(manager);
    const categoryId = categoryIds.get(category);
    if (!managerId || !categoryId) {
      throw new Error(`Package "${data.name}" uses an unknown manager or category`);
    }

    if (!(await Package.exists({ manager: managerId, name: data.name }))) {
      await Package.create({ ...data, manager: managerId, category: categoryId, status: "published" });
      created.packages++;
    }
  }

  const total = created.categories + created.managers + created.packages;
  console.log(
    total === 0
      ? "Nothing to change: the demo data is already there."
      : `Created ${created.categories} categories, ${created.managers} managers and ${created.packages} packages.`,
  );
};

seedDemo()
  .then(() => mongoose.disconnect())
  .catch(async (error) => {
    console.error("Seeding failed:", error instanceof Error ? error.message : error);
    await mongoose.disconnect();
    process.exit(1);
  });
