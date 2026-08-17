import { Router } from "express";
import { globalRateLimiter } from "../middleware/rateLimiter.js";
import auth, { allowRole } from "../middleware/authorised.js";
import { whiteListCategory } from "../utils/validations.js";
import db from "../db.js";

const findDepartmentRoute = Router();

findDepartmentRoute.get(
  "/finddepartment/:category",
  globalRateLimiter,
  auth,
  allowRole("patient", "doctor", "admin"),
  async (req, res) => {
    const category = whiteListCategory(req.params?.category);
    if (category === null) {
      return res.status(400).json({
        success: false,
        message: "please provide a valid category",
      });
    }
    try {
      const result = await db.query(
        "SELECT * FROM departments WHERE type =$1",
        [category],
      );
      if (result.rowCount === 0) {
        return res.status(404).json({
          success: false,
          message: "request is valid but not find any department",
        });
      }
      return res.status(200).json({
        success: true,
        message: `here is the list of ${category}`,
        list: result.rows,
      });
    } catch (error) {
      console.log("eror comes from finddepartment :", error);
      return res.status(500).json({
        success: false,
        message: "there is an error occurs during finding the departments",
      });
    }
  },
);

export default findDepartmentRoute;
