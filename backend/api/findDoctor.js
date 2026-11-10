import { Router } from "express";
import { globalRateLimiter } from "../middleware/rateLimiter.js";
import auth, { allowRole } from "../middleware/authorised.js";
import { validateID, whiteListCategory } from "../utils/validations.js";
import db from "../config/db.js";

const findMyDoctorRoute = Router();
// for frontend for any userType its look like  /finddoctors/:department?deptId=123

findMyDoctorRoute.get(
  "/finddoctors/:category",
  globalRateLimiter(150),
  auth,
  allowRole("patient", "doctor", "admin"),
  async (req, res) => {
    /*patient cannot book self choosen doctor for service category if he modify the request for service still gets  department doctors list*/
    const category = whiteListCategory(req.params?.category);

    const deptId = validateID(req.query?.deptId);

    if (category === null || deptId === null)
      return res.error("please provide a valid dept id or category");

    if (req.user.userType === "patient" && category !== "department")
      return res.error(403, "soory u have not authority to do this");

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
            FROM departments AS dep
            LEFT JOIN doctors AS d
                ON d.department_id = dep.id
            WHERE dep.id= $1
            AND dep.type = $2;
            `,
        [deptId, category],
      );
      if (result.rowCount === 0) return res.error(404, "no doctor found");

      return res.success(
        200,
        `here is doctor list of ${category}`,
        result.rows,
      );
    } catch (error) {
      console.log("error comes from findDoctor", error);
      return res.serverError();
    }
  },
);

export default findMyDoctorRoute;
