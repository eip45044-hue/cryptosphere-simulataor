import { Router, type IRouter } from "express";
import healthRouter from "./health";
import authRouter from "./auth";
import marketRouter from "./market";
import portfolioRouter from "./portfolio";
import tradesRouter from "./trades";
import transactionsRouter from "./transactions";
import userRouter from "./user";
import leaderboardRouter from "./leaderboard";
import adminRouter from "./admin";
import futuresRouter from "./futures";

const router: IRouter = Router();

router.use(healthRouter);
router.use(authRouter);
router.use(marketRouter);
router.use(portfolioRouter);
router.use(tradesRouter);
router.use(transactionsRouter);
router.use(userRouter);
router.use(leaderboardRouter);
router.use(adminRouter);
router.use(futuresRouter);

export default router;
