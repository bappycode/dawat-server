import { Router } from "express";
import { authenticate } from "../../middlewares/authenticate.js";
import { authorize } from "../../middlewares/authorize.js";
import { validate } from "../../middlewares/validate.js";
import { getPaymentById, getPayments, postCheckout, postConfirm } from "./payments.controller.js";
import { checkoutBodySchema, confirmBodySchema, listPaymentsQuerySchema } from "./payments.validation.js";

export const paymentsRoutes = Router();

// Every payment route needs a signed-in user. Only customers pay; customers and managers read their own history,
// the admin reads all of it.
paymentsRoutes.use(authenticate);

paymentsRoutes.post("/checkout", authorize("customer"), validate("body", checkoutBodySchema), postCheckout);
paymentsRoutes.post("/confirm", authorize("customer"), validate("body", confirmBodySchema), postConfirm);
paymentsRoutes.get("/", authorize("customer", "manager", "admin"), validate("query", listPaymentsQuerySchema), getPayments);
paymentsRoutes.get("/:id", authorize("admin", "manager"), getPaymentById);
