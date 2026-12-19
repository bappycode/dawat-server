import { AppError } from "../../utils/app-error.js";
import { User } from "./user.model.js";

// The user's own details, with only the fields that are safe to send to the browser
export const getProfile = async (userId: string) => {
  const user = await User.findById(userId).select("name email role status phone image").lean();

  if (!user) {
    throw new AppError("User not found", 404);
  }

  return {
    id: String(user._id),
    name: user.name,
    email: user.email,
    role: user.role,
    status: user.status,
    phone: user.phone,
    image: user.image,
  };
};
