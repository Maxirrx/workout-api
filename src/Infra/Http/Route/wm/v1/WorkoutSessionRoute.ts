import { Router } from "express";
import { container } from "tsyringe";
import { WorkoutSessionController } from "../../../Controller/WorkoutSessionController";

const router = Router();
const controller = container.resolve(WorkoutSessionController);

router.get("/", controller.findAll);
router.get("/:id", controller.findById);
router.post("/", controller.create);
router.put("/:id", controller.update);
router.delete("/:id", controller.delete);

export default router;
