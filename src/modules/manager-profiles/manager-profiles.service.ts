import { AppError } from "../../utils/app-error.js";
import { ManagerProfile } from "./manager-profile.model.js";
import type { SaveProfileBody } from "./manager-profiles.validation.js";

// The optional boxes of the form. If one is empty we remove it from the saved profile.
const optionalFields = ["description", "phone", "address", "image"] as const;

type ProfileDocument = {
  _id: unknown;
  businessName: string;
  description?: string;
  phone?: string;
  address?: string;
  image?: string;
};

// Only the fields the manager can see and edit (no user id, no timestamps)
const toProfile = (profile: ProfileDocument) => ({
  id: String(profile._id),
  businessName: profile.businessName,
  description: profile.description,
  phone: profile.phone,
  address: profile.address,
  image: profile.image,
});

export const getMyProfile = async (userId: string) => {
  const profile = await ManagerProfile.findOne({ user: userId }).lean();

  if (!profile) {
    throw new AppError("Profile not found", 404);
  }

  return toProfile(profile);
};

// Creates the profile the first time and updates it after that (upsert).
// The form always sends every box, so an empty box means "remove it".
export const saveMyProfile = async (userId: string, input: SaveProfileBody) => {
  const changes: Record<string, string> = { businessName: input.businessName };
  const removals: Record<string, 1> = {};

  for (const field of optionalFields) {
    const value = input[field];
    if (value === undefined) {
      removals[field] = 1;
    } else {
      changes[field] = value;
    }
  }

  // The owner comes from the token (userId), never from the request body
  const profile = await ManagerProfile.findOneAndUpdate(
    { user: userId },
    { $set: changes, $unset: removals },
    { upsert: true, returnDocument: "after", runValidators: true, lean: true },
  );

  // With upsert the profile always exists now. This check is only here to satisfy the types.
  if (!profile) {
    throw new AppError("Could not save the profile", 500);
  }

  return toProfile(profile);
};
