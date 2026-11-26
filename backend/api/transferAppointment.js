import { Router } from "express";
import auth, { allowRole } from "../middleware/authorised.js";
import { globalRateLimiter } from "../middleware/rateLimiter.js";
import db from "../config/db.js";
import { transferAppointmentValidate } from "../utils/validations.js";

const transferAppointmentRoute = Router();
/*purpose:-
 if patient or admin book wrong department for a disease doctor have rights to send him in suitable department
 */
transferAppointmentRoute.patch(
  "/transfer-appointment",
  globalRateLimiter(40),
  auth,
  allowRole("doctor"),
  async (req, res) => {
    const { data, error } = transferAppointmentValidate.safeParse(req.body);
    if (error) return res.error(422, error.issues[0].message);
    const client = await db.connect();
        let isCommited = false;

        try {
          await client.query("BEGIN");

          const checkingForCorrectOtp = await client.query(
            `
        UPDATE appointment_otps o
          SET attempts = CASE
            WHEN o.otp = $2 THEN o.attempts
            ELSE o.attempts + 1
          END,
          attempt_time = NOW()
          FROM appointments a
          WHERE o.appointment_id = $1
            AND a.id = o.appointment_id
            AND a.status = 'booked'
            AND a.doctor_id = $3
            AND o.expires_at > NOW()
            AND o.attempts < 5
          RETURNING
              a.patient_id,
              o.attempts,
              (o.otp = $2) AS is_valid;
        `,
            [data.appointmentId, data.otp, req.user.userid],
          );
          if (
            checkingForCorrectOtp.rowCount === 0 ||
            !checkingForCorrectOtp.rows[0].is_valid
          ) {
            await client.query("COMMIT");
            isCommited = true;
            return res.error(404, "invalid credentials");
          }

          const checkForDetails = await db.query(
            `SELECT 
            d.id,
            d.fname,
            d.lname,
            d.experience,
            dep.id AS department_id,
            dep.name AS department_name,
            dep.type AS department_type,
            ts.id AS slot_id,
            ts.start_time,
            ts.end_time

          FROM doctors d
          JOIN departments dep
            ON d.department_id = dep.id
          CROSS JOIN time_slots ts
            WHERE d.id = $1
              AND d.department_id = $2
              AND dep.type = 'department'
              AND ts.id = $3; `,
            [data.newDoctorId, data.newDeptId, data.newAppointmentTime],
          );
          if (checkForDetails.rowCount === 0)
            return res.error(404, "Given details not found");

          const newAppointment = await client.query(
            `
        INSERT INTO appointments (patient_id, doctor_id, dept_id, slot_id, appointment_date,previous_appointment_id)
              VALUES ($1,$2,$3,$4,$5,$6) RETURNING *
        `,
            [
              checkingForCorrectOtp.rows[0].patient_id,
              checkForDetails.rows[0].id,
              checkForDetails.rows[0].department_id,
              checkForDetails.rows[0].slot_id,
              data.newAppointmentDate,
              data.appointmentId,
            ],
          );
          const result = await client.query(
            `
        UPDATE appointments SET status = 'transfered'
        WHERE id = $1
        AND doctor_id =$2
        AND status = 'booked'
        RETURNING id
        `,
            [data.appointmentId, req.user.userid],
          );
          if (result.rowCount === 0 || newAppointment.rowCount === 0) {
            await client.query("ROLLBACK");
            return res.error(404, "invalid otp");
          }
          await client.query(
            `DELETE FROM appointment_otps WHERE appointment_id = $1`,
            [data.appointmentId],
          );
          await client.query("COMMIT");
          isCommited = true;
          let bookingDetails = {
            transferedId: result.rows[0].id,
            bookedId: newAppointment.rows[0].id,
            status: newAppointment.rows[0].status,
            bookedDate: newAppointment.rows[0].appointment_date,
            bookedDepartment: {
              deptId: newAppointment.rows[0].dept_id,
              deptName: checkForDetails.rows[0].department_name,
              deptType: checkForDetails.rows[0].department_type,
            },
            bookedSlot: {
              startingTime: checkForDetails.rows[0].start_time,
              endingTime: checkForDetails.rows[0].end_time,
            },
            bookedDoctor: {
              doctorId: newAppointment.rows[0].doctor_id,
              doctorName: `${checkForDetails.rows[0].fname} ${checkForDetails.rows[0].lname}`,
              doctorExperience: checkForDetails.rows[0].experience,
            },
          };

          return res.success(
            201,
            `successfully transfered this patient to ${checkForNewDoctorsDetails.rows[0].department_name}`,
            bookingDetails,
          );
        } catch (error) {
          try {
            if (!isCommited) await client.query("ROLLBACK");
          } catch (rollbackError) {
            console.error("Rollback failed:", rollbackError);
          }
          if (error.code === "23505") {
            return res.error(
              409,
              "this patient is already have booking for the requested doctor for the requested date",
            );
          }
          console.error(
            "error comes from transfer patient into another dept :",
            error,
          );
          return res.serverError();
        } finally {
          client?.release();
        }
  },
);

export default transferAppointmentRoute;
