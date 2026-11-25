import { Router, type IRouter } from "express";
import healthRouter from "./health";
import familyPlanRouter from "./family-plan";

const router: IRouter = Router();

router.use(healthRouter);
router.use(familyPlanRouter);

export default router;
