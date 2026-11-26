import { Router } from "express";
import { loginLimiter } from "../../middleware/rateLimiter.js";
import auth, { allowRole } from "../../middleware/authorised.js";
import { validateID } from "../../utils/validations.js";
import db from "../../config/db.js";
import { generateOTP } from "../../utils/generateTokenAndVerify.js";
import { appointmentOtpQueue } from "../../Queue/queue.js";

const generateAppointmentOtpRoute = Router();

generateAppointmentOtpRoute.post(
  "/appointment-otp",
  loginLimiter(),
  auth,
  allowRole("patient", "admin"),
  async (req, res) => {
    try {
      const appointmentId = validateID(req.body?.appointmentId);
      if (appointmentId === null) return res.error();
      const client = await db.connect();
      let isCommited = false;

      try {
        const otp = generateOTP();
        await client.query("BEGIN");
        const result = await client.query(
          `
          WITH appointment AS MATERIALIZED (
          SELECT id, patient_id, appointment_date, status FROM appointments
          WHERE id = $1
          FOR UPDATE
          ),
          decision AS MATERIALIZED (
          SELECT appointment.id, appointment.patient_id,
              CASE
                WHEN appointment.id IS NULL THEN
                      CASE
                          WHEN $3 = 'admin' THEN 'NOT_FOUND'
                          ELSE 'NOT_ALLOWED'
                      END

                  WHEN $3 = 'patient'
                      AND appointment.patient_id <> $2 THEN
                      'NOT_ALLOWED'

                  WHEN appointment.status <> 'booked' THEN
                      'INVALID_STATUS'

                  WHEN appointment.appointment_date <> CURRENT_DATE THEN
                      'NOT_TODAY'

                  ELSE 'OK'
              END AS result
          FROM (SELECT 1) AS seed
          LEFT JOIN appointment ON TRUE
      ),

      otp_write AS (
          INSERT INTO appointment_otps (appointment_id, otp, expires_at)
          SELECT decision.id, $4, NOW() + INTERVAL '10 minutes' FROM decision
          WHERE decision.result = 'OK'

          ON CONFLICT (appointment_id)
          DO UPDATE SET
              otp = EXCLUDED.otp,
              expires_at = EXCLUDED.expires_at,
              regenerate_count =
                  appointment_otps.regenerate_count + 1,
              attempts = 0,
              attempt_time = NOW()
          WHERE appointment_otps.regenerate_count < 5
          RETURNING appointment_id, otp, expires_at
      )

      SELECT
          CASE
              WHEN decision.result = 'OK'
                  AND otp_write.appointment_id IS NULL
              THEN 'REGEN_LIMIT'

              ELSE decision.result
          END AS result,

          otp_write.appointment_id,
          otp_write.otp,
          otp_write.expires_at

      FROM decision
      LEFT JOIN otp_write
          ON otp_write.appointment_id = decision.id;
          `,
          [appointmentId, req.user.userid, req.user.userType, otp],
        );
        //result,appointment_id,otp,expires_at
        await client.query("COMMIT");
        isCommited = true;
        const rows = result.rows[0];

        if (rows.result !== "OK") {
          const errorMapResponse = {
            NOT_FOUND: { message: "appointment not found", code: 404 },
            NOT_ALLOWED: { message: "Not allowed", code: 403 },
            INVALID_STATUS: {
              message: "given appointment status is not booked ",
              code: 400,
            },
            NOT_TODAY: {
              message: "cannot generate the otp before the appointment date",
              code: 422,
            },
            REGEN_LIMIT: {
              message: "OTP generation Limit reached",
              code: 429,
            },
          };
          const findResponse = errorMapResponse[rows.result];
          if (!findResponse) return res.serverError();
          return res.error(findResponse.code, findResponse.message);
        }
        if (req.user.userType === "patient") {
          await appointmentOtpQueue.add("appointment_otp", {
            userEmail: req.user.userEmail,
            bodyMessage: {
              otp: rows.otp,
              userFullName: req.user.userFullName,
              appointment_id: rows.appointment_id,
            },
          });
          return res.success(201, "otp generated successfully", {
            appointmentId: rows.appointment_id,
          });
        }
        return res.success(201, "otp generated successfully", {
          appointmentId: rows.appointment_id,
          otp: rows.otp,
          expiresAt: rows.expires_at,
        });
      } catch (error) {
        try {
          if (!isCommited) await client.query("ROLLBACK");
        } catch (rollbackError) {
          console.error("there is an errror during rollback : ", rollbackError);
        }
        throw error;
      } finally {
        client?.release();
      }
    } catch (error) {
      console.error("error comes from otpRegistration route : ", error);
      return res.serverError();
    }
  },
);

export default generateAppointmentOtpRoute;
