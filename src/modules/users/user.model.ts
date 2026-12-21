import { model, Schema } from "mongoose";

export type Role = "customer" | "manager" | "admin";
export type UserStatus = "active" | "suspended";

type UserFields = {
  name: string;
  email: string;
  role?: Role;
  status?: UserStatus;
  phone?: string;
  image?: string;
  createdAt?: Date; // written by Better Auth
};

// The users are created and owned by Better Auth (in the web app).
// This model only lets the API READ them (and, later, change role and status).
const userSchema = new Schema<UserFields>(
  {
    name: String,
    email: String,
    role: String,
    status: String,
    phone: String,
    image: String,
    createdAt: Date,
  },
  {
    collection: "user", // the collection Better Auth uses. Not "users"!
    strict: false, // Better Auth adds other fields too (emailVerified, image ...). Keep them.
    versionKey: false,
    autoIndex: false, // never let Mongoose create indexes on Better Auth's data
    autoCreate: false, // never let Mongoose create the collection either
  },
);

export const User = model<UserFields>("User", userSchema);
