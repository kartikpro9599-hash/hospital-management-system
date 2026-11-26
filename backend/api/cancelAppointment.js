import { Router } from "express";
import { globalRateLimiter } from "../middleware/rateLimiter.js";
import auth, { allowRole } from "../middleware/authorised.js";
import db from "../config/db.js";
import { cancelAppointmentValidate, validateID } from "../utils/validations.js";

const cancelAppointmentRoute = Router();
// for frontend if user is admin then its look like  /cancel-appointment?patientId=123
cancelAppointmentRoute.patch(
  "/cancel-appointment",
  globalRateLimiter(50),
  auth,
  allowRole("patient", "admin"),
  async (req, res) => {
    const { data, error } = cancelAppointmentValidate.safeParse(req.body);
    if (error) return res.error(422, error.issues[0]?.message);

    const user = req.user.userType;
    const patientId = validateID(
      user === "patient" ? req.user.userid : req.query?.patientId,
    );
    
    if (patientId === null) return res.error("please provide valid patient id");

    const client = await db.connect();
    let isCommited = false;
    try {
      await client.query("BEGIN");

      const result = await client.query(
        `
            UPDATE appointments
            SET status = 'cancelled'
            WHERE id = $1
            AND patient_id =$2
            AND doctor_id = $3
            AND status IN ('booked', 'transfered')
            RETURNING id
            `,
        [data.appointmentId, patientId, data.doctorId],
      );
      await client.query("COMMIT");
      isCommited = true;
      if (result.rowCount === 0) return res.error(404, "details not found");
      return res.success(
        "appointment successfully cancelled",
        result.rows[0].id,
      );
    } catch (error) {
      console.log("error comes from cancelappointment route :", error);
      try {
        if (!isCommited) await client.query("ROLLBACK");
      } catch (error) {
        console.error("Rollback failed:", rollbackError);
      }
      return res.serverError();
    } finally {
      client?.release();
    }
  },
);
export default cancelAppointmentRoute;
