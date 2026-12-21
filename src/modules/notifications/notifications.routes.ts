import { Router } from "express";
import { authenticate, getAuthUser } from "../../middlewares/authenticate.js";
import { AppError } from "../../utils/app-error.js";
import { isObjectId } from "../../utils/object-id.js";
import { sendResponse } from "../../utils/send-response.js";
import { Notification } from "./notification.model.js";

export const notificationsRoutes = Router();

// Signed in only, and every query below is limited to the person's own notifications
notificationsRoutes.use(authenticate);

// The ten newest, and how many are still unread
notificationsRoutes.get("/", async (req, res) => {
  const user = getAuthUser(req).id;
  const [items, unread] = await Promise.all([
    Notification.find({ user }).sort({ createdAt: -1, _id: -1 }).limit(10).lean(),
    Notification.countDocuments({ user, isRead: false }),
  ]);

  sendResponse(res, {
    message: "Notifications",
    data: items.map(({ _id, type, title, message, link, isRead, createdAt }) => ({
      id: String(_id),
      type,
      title,
      message,
      link,
      isRead,
      createdAt,
    })),
    meta: { unread },
  });
});

notificationsRoutes.patch("/read-all", async (req, res) => {
  await Notification.updateMany({ user: getAuthUser(req).id, isRead: false }, { $set: { isRead: true } });
  sendResponse(res, { message: "All marked as read" });
});

notificationsRoutes.patch("/:id/read", async (req, res) => {
  const id = String(req.params.id);
  // Someone else's notification and a made-up id give the same 404
  const found = isObjectId(id)
    ? await Notification.updateOne({ _id: id, user: getAuthUser(req).id }, { $set: { isRead: true } })
    : null;

  if (!found?.matchedCount) {
    throw new AppError("Notification not found", 404);
  }
  sendResponse(res, { message: "Marked as read" });
});
