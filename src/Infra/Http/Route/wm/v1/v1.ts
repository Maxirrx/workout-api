import muscleRouter from "./MuscleRoute";
import workoutSessionRouter from "./WorkoutSessionRoute";

import { Router } from "express";
import userRouter from "./UserRoute";
import exerciceRouter from "./ExerciceRoute"
import workoutTemplateRouter from "./WorkoutTemplateRoute"

import performanceRouter from "./PerformanceRoute";

const router = Router();

router.use("/users", userRouter);
router.use("/exercices", exerciceRouter);
router.use("/workout-templates", workoutTemplateRouter);
router.use("/performances", performanceRouter);
router.use("/muscles", muscleRouter);
router.use("/workout-sessions", workoutSessionRouter);

export default router;
