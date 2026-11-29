import { Router } from "express";
import { container } from "tsyringe";
import { MuscleController } from "../../../Controller/MuscleController";

const router = Router();
const controller = container.resolve(MuscleController);

router.get("/", controller.findAll);
router.get("/:id", controller.findById);
router.post("/", controller.create);
router.put("/:id", controller.update);
router.delete("/:id", controller.delete);

export default router;
