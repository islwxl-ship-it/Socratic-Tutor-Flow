import { Router, type IRouter } from "express";
import healthRouter from "./health";
import conversationsRouter from "./conversations";
import profileRouter from "./profile";
import topicsRouter from "./topics";
import metaphorsRouter from "./metaphors";
import dashboardRouter from "./dashboard";

const router: IRouter = Router();

router.use(healthRouter);
router.use(conversationsRouter);
router.use(profileRouter);
router.use(topicsRouter);
router.use(metaphorsRouter);
router.use(dashboardRouter);

export default router;
