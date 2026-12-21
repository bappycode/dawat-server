import { Router } from "express";
import { authenticate } from "../../middlewares/authenticate.js";
import { authorize } from "../../middlewares/authorize.js";
import { sendResponse } from "../../utils/send-response.js";
import { getViewer } from "../bookings/get-viewer.js";
import { getOverview } from "./analytics.service.js";

export const analyticsRoutes = Router();

// One request gives a dashboard all its numbers. The service limits them to the person asking.
analyticsRoutes.get("/overview", authenticate, authorize("customer", "manager", "admin"), async (req, res) => {
  sendResponse(res, { message: "Overview", data: await getOverview(getViewer(req)) });
});
