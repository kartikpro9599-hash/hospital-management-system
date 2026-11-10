import { Router } from "express";
import { globalRateLimiter } from "../middleware/rateLimiter.js";
import auth, { allowRole } from "../middleware/authorised.js";
import { whiteListCategory } from "../utils/validations.js";
import db from "../config/db.js";

const findDepartmentRoute = Router();

findDepartmentRoute.get(
  "/finddepartment/:category",
  globalRateLimiter(150),
  auth,
  allowRole("patient", "doctor", "admin"),
  async (req, res) => {
    const category = whiteListCategory(req.params?.category);
    if (category === null) return res.error();
    try {
      const result = await db.query(
        "SELECT * FROM departments WHERE type =$1",
        [category],
      );
      if (result.rowCount === 0) return res.error(404, "request is valid but not find any department");
      return res
        .success(`here is the list of ${category}`, result.rows);
    } catch (error) {
      console.error("eror comes from finddepartment :", error);
      return res
        .serverError("there is an error occurs during finding the departments")
    }
  },
);

export default findDepartmentRoute;
