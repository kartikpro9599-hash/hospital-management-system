import { Router } from "express";
import { globalRateLimiter } from "../middleware/rateLimiter.js";
import auth, { allowRole } from "../middleware/authorised.js";
import { verifyOtpForDoctorValidate } from "../utils/validations.js";
import db from "../db.js";

const verifyOtpRoute = Router();

verifyOtpRoute.patch(
  "/verify",
  globalRateLimiter,
  auth,
  allowRole("doctor"),
  async (req, res) => {
    if (!req.body) {
      return res.status(400).json({
        success: false,
        message: "plese proved details",
      });
    }
    const { data, error } = verifyOtpForDoctorValidate.safeParse(req.body);
    if (error) {
      console.log("values are missing or user done a browser manipulation");
      return res.status(400).json({
        success: false,
        message: error.issues[0].message,
      });
    }
    try {
      const result = await db.query(
        `UPDATE appointments
            SET status = 'completed',
            otp ='000000'
            WHERE id = $1
            AND doctor_id =$2
            AND otp = $3
            AND status = 'booked'
            RETURNING id
            `,
        [data.appointmentId, req.user.userid, data.otp],
      );
      if (result.rowCount === 0) {
        return res.status(404).json({
          success: false,
          message: "invalid otp",
        });
      }
      // sending back id for delete it from frontend
      return res.status(200).json({
        success: true,
        message: "appointment successfully completed",
        completedDetails: result.rows[0].id,
      });
    } catch (error) {
      console.log("error comes from verifyOtp", error);

      return res.status(500).json({
        success: false,
        message: "internal server error",
      });
    }
  },
);

export default verifyOtpRoute;
