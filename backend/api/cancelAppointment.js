import { Router } from "express";
import { globalRateLimiter } from "../middleware/rateLimiter.js";
import auth, { allowRole } from "../middleware/authorised.js";
import db from "../db.js";
import { cancelAppointmentValidate, validateID } from "../utils/validations";

const cancelAppointmentRoute = Router();
// for frontend if user is admin then its look like  /cancel-appointment?patientId=123
cancelAppointmentRoute.patch(
  "/cancel-appointment",
  globalRateLimiter,
  auth,
  allowRole("patient", "admin"),
  async (req, res) => {
    const { data, error } = cancelAppointmentValidate.safeParse(req.body);
    if (error) {
      console.log("values are missing or user done a browser manipulation");
      return res.status(400).json({
        success: false,
        message: error.issues[0].message,
      });
    }
    const user = req.user.userType;
    const patientId = validateID(
      user === "patient" ? req.user.userid : req.query?.patientId,
    );
    if (patientId === null) {
      return res.status(400).json({
        success: false,
        message: "please provide valid patient id",
      });
    }

    const client = await db.connect();
    try {
      await client.query("BEGIN");

      const result = await client.query(
        `
            UPDATE appointments
            SET status = 'cancelled'
            WHERE id = $1
            AND patient_id =$2
            AND doctor_id = $3
            AND status = 'booked'
            RETURNING id
            `,
        [data.appointmentId, patientId, data.doctorId],
      );
      await client.query("COMMIT");
      if (result.rowCount === 0) {
        return res.status(404).json({
          success: false,
          message: "details not found",
        });
      }

      return res.status(200).json({
        success: true,
        message: "appointment successfully cancelled",
        completedDetails: result.rows[0].id,
      });
    } catch (error) {
      console.log("error comes from cancelappointment route :", error);
      await client.query("ROLLBACK");
      return res.status(500).json({
        success: false,
        message: "internal server error cant proceed ur request",
      });
    } finally {
      client.release();
    }
  },
);
export default cancelAppointmentRoute;
