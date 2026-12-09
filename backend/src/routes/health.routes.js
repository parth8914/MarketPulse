import { Router } from "express";
import mongoose from "mongoose";

const router = Router();

router.get("/", (req, res) => {
  const databaseConnected = mongoose.connection.readyState === 1;

  if (!databaseConnected) {
    return res.status(503).json({
      success: false,
      message: "MarketPulse API is running but the database is unavailable"
    });
  }

  return res.status(200).json({
    success: true,
    message: "MarketPulse API is running"
  });
});

export default router;
