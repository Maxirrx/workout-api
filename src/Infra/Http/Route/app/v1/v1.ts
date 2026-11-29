import { Router } from "express";
import muscleRouter from "./MuscleRoute";
import workoutSessionRouter from "./WorkoutSessionRoute";

const router = Router();

router.use("/muscles", muscleRouter);
router.use("/workout-sessions", workoutSessionRouter);

export default router;
