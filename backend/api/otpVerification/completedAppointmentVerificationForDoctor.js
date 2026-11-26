import { Router } from "express";
import { globalRateLimiter } from "../../middleware/rateLimiter.js";
import auth, { allowRole } from "../../middleware/authorised.js";
import { verifyOtpForDoctorValidate } from "../../utils/validations.js";
import db from "../../config/db.js";

const completedAppointmentVerificationForDoctor = Router();

completedAppointmentVerificationForDoctor.patch(
  "/verify",
  globalRateLimiter(200),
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
    if (error) return res.error(422, error.issues[0]?.message);

    let client;
    let isCommited = false;

    try {
      client = await db.connect();
      await client.query("BEGIN");
      const result = await client.query(
        `
        WITH locked_appointment AS MATERIALIZED (
        SELECT id, doctor_id, status FROM appointments WHERE id = $1 FOR UPDATE
        ),
        updated_otp AS (
            UPDATE appointment_otps o
            SET
                attempts = CASE
                    WHEN o.otp = $2 THEN o.attempts
                    ELSE o.attempts + 1
                END,
                attempt_time = NOW()
            FROM locked_appointment la
            WHERE o.appointment_id = la.id
                AND la.status = 'booked'
                AND la.doctor_id = $3
                AND o.expires_at > NOW()
                AND o.attempts < 5
        RETURNING o.appointment_id, o.attempts, (o.otp = $2) AS is_valid ),
        completed_appointment AS (
            UPDATE appointments a SET status = 'completed'
            FROM updated_otp o
            WHERE a.id = o.appointment_id
                AND a.status = 'booked'
                AND o.is_valid = TRUE
            RETURNING a.id
        )
        SELECT o.appointment_id, o.attempts, o.is_valid, ca.id AS completed_id
        FROM updated_otp o

        LEFT JOIN completed_appointment ca
          ON ca.id = o.appointment_id;`,
        [data.appointmentId, data.otp, req.user.userid],
      );
      if (result.rowCount === 0 || !result.rows[0].is_valid) {
        await client.query("COMMIT");
        isCommited = true;
        return res.error("invalid otp");
      }
      if (!result.rows[0].completed_id) {
        await client.query("ROLLBACK");
        return res.error(409, "appointment already completed");
      }
      await client.query(
        `DELETE FROM appointment_otps WHERE appointment_id = $1`,
        [data.appointmentId],
      );
      await client.query("COMMIT");
      isCommited = true;

      return res.success(
        200,
        "appointment successfully completed",
        result.rows[0].completed_id,
      );
    } catch (error) {
      try {
        if (!isCommited) await client.query("ROLLBACK");
      } catch (rollbackError) {
        console.error("Rollback failed:", rollbackError);
      }
      console.log("error comes from verifyOtp", error);

      return res.serverError();
    } finally {
      client?.release();
    }
  },
);

export default completedAppointmentVerificationForDoctor;
