import { Router, type IRouter } from "express";
import healthRouter from "./health.js";
import productsRouter from "./products.js";
import salesRouter from "./sales.js";
import bcvRouter from "./bcv.js";
import dashboardRouter from "./dashboard.js";

const router: IRouter = Router();

router.use(healthRouter);
router.use(productsRouter);
router.use(salesRouter);
router.use(bcvRouter);
router.use(dashboardRouter);

export default router;
