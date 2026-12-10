import { Router } from "express";
import { container } from "tsyringe";
import { AuthController } from "../Controller/AuthController";

const router = Router();
const controller = container.resolve(AuthController);

router.post("/login", controller.login);
router.post("/refresh", controller.refresh);
router.post("/logout", controller.logout);

export default router;
