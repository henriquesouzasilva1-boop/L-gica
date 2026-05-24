import { Router, type IRouter } from "express";
import healthRouter from "./health";
import authRouter from "./auth";
import usersRouter from "./users";
import remessasRouter from "./remessas";
import dashboardRouter from "./dashboard";
import reportsRouter from "./reports";
import manifestosRouter from "./manifestos";

const router: IRouter = Router();

router.use(healthRouter);
router.use(authRouter);
router.use(usersRouter);
router.use(remessasRouter);
router.use(dashboardRouter);
router.use(reportsRouter);
router.use(manifestosRouter);

export default router;
