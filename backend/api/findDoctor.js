import { Router } from "express";
import { globalRateLimiter } from "../middleware/rateLimiter.js";
import auth, { allowRole } from "../middleware/authorised.js";
import { validateID, whiteListCategory } from "../utils/validations.js";
import db from "../db.js";

const findMyDoctorRoute = Router();
// for frontend for any userType its look like  /finddoctors/:department?deptId=123

findMyDoctorRoute.get(
  "/finddoctors/:category",
  globalRateLimiter,
  auth,
  allowRole("patient", "doctor", "admin"),
  async (req, res) => {
    /*patient cannot book self choosen doctor for service category if he modify the request for service still gets  department doctors list*/
    const category = whiteListCategory(req.params?.category);

    const deptId = validateID(req.query?.deptId);

    if (category === null || deptId === null) {
      return res.status(400).json({
        success: false,
        message: "please provide a valid dept id or category",
      });
    }
    if (req.user.userType === "patient" && category !== "department") {
      return res.status(403).json({
        success: false,
        message: "soory u have not authority to do this",
      });
    }

    try {
      const result = await db.query(
        `
            SELECT 
            dep.id AS department_id,
            dep.name AS department_name,
            dep.type,

            d.id,
            d.fname,
            d.lname,
            d.experience

            FROM departments as dep
            INNER JOIN doctors as d
                ON department_id = $1
            WHERE dep.type = $2
            `,
        [deptId, category],
      );
      if (result.rowCount === 0) {
        return res.status(404).json({
          success: false,
          message: "no doctor found",
        });
      }
      return res.status(200).json({
        success: true,
        message: `here is doctor list of ${category}`,
        list: result.rows,
      });
    } catch (error) {
      console.log("error comes from findDoctor", error);
      return res.status(500).json({
        success: false,
        message: "something went wrong",
      });
    }
  },
);

export default findMyDoctorRoute;
