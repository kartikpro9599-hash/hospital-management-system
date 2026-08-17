import { Router } from "express";
import auth, { allowRole } from "../middleware/authorised.js";
import { globalRateLimiter } from "../middleware/rateLimiter.js";
import db from "../db.js";
import { transferAppointmentValidate } from "../utils/validations.js";

const transferAppointmentRoute = Router();
/*purpose:-
 if patient or admin book wrong department for a disease doctor have rights to send him in suitable department
 */
transferAppointmentRoute.patch(
  "/transfer-appointment",
  globalRateLimiter,
  auth,
  allowRole("doctor"),
  async (req, res) => {
    const { data, error } = transferAppointmentValidate.safeParse(req.body);
    if (error) {
      console.log("values are missing or user done a browser manipulation");
      return res.status(400).json({
        success: false,
        message: error.issues[0].message,
      });
    }
    const client = await db.connect();
    try {
      const newOtp = String(Math.floor(Math.random() * 1000000)).padStart(
        6,
        "0",
      );
      const today = new Date();
      let dd = String(today.getDate()).padStart(2, "0");
      let mm = String(today.getMonth() + 1).padStart(2, "0");
      let yyyy = String(today.getFullYear());
      const currentDate = `${yyyy}-${mm}-${dd}`;
      await client.query("BEGIN");
      const result = await client.query(
        `
          UPDATE appointments
          SET
          doctor_id=$1,
          dept_id = $2,
          otp= $3,
          appointment_date=$4,
          status = 'transfered',
          created_at = CURRENT_TIMESTAMP,
          previous_appointment_doctorId = $5

              WHERE id = $6
            AND doctor_id =$7
            AND otp = $8
            AND status = 'booked'
            RETURNING id
        `,
        [
          data.newDoctorId,
          data.newDeptId,
          newOtp,
          currentDate,
          req.user.userid,
          data.appointmentId,
          req.user.userid,
          data.otp,
        ],
      );
      await client.query("COMMIT");
      if (result.rowCount === 0) {
        return res.status(404).json({
          success: false,
          message: "invalid otp",
        });
      }
      return res.status(200).json({
        success: true,
        message: `successfully transfered this patient to ${data.newDepartmentId}`,
        result: result.rows[0].id,
      });
    } catch (error) {
      await client.query("ROLLBACK");
      console.log(
        "error comes from transfer patient into another dept :",
        error,
      );
      return res.status(500).json({
        success: false,
        message: "server can't proccess ur request",
      });
    } finally {
      client.release();
    }
  },
);

export default transferAppointmentRoute;
