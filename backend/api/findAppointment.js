import { Router } from "express";

import auth, { allowRole } from "../middleware/authorised.js";
import { globalRateLimiter } from "../middleware/rateLimiter.js";
import db from "../db.js";
import { validateID } from "../utils/validations.js";

const findAppointmentRoute = Router();

findAppointmentRoute.get(
  "/findmyappointments",
  globalRateLimiter,
  auth,
  allowRole("patient", "doctor", "admin"),
  async (req, res) => {
    const typeOfUser = req.user?.userType;
    if (!typeOfUser) {
      return res.status(401).json({
        success: false,
        message: "your are not allowed to view this",
      });
    }
    try {
      let bookings;
      switch (typeOfUser) {
        case "patient":
          bookings = await db.query(
            `
                SELECT
                a.id AS appointment_id,
                a.appointment_date,
                a.otp,
                a.status,

                d.fname AS doctor_fname,
                d.lname AS doctor_lname,
                d.experience,

                dept.name AS department_name,

                ts.start_time,
                ts.end_time

            FROM appointments a

            JOIN doctors d
                ON a.doctor_id = d.id

            JOIN departments dept
                ON a.dept_id = dept.id

            JOIN time_slots ts
                ON a.slot_id = ts.id

            WHERE a.patient_id = $1

            ORDER BY a.appointment_date DESC;`,
            [req.user?.userid],
          );
          break;
        case "doctor": {
          const today = new Date();
          let dd = String(today.getDate()).padStart(2, "0");
          let mm = String(today.getMonth() + 1).padStart(2, "0");
          let yyyy = String(today.getFullYear());
          const currentDate = `${yyyy}-${mm}-${dd}`;
          bookings = await db.query(
            `SELECT
                a.id AS appointment_id,
                a.appointment_date,
                a.status,

                p.fname AS patient_fname,
                p.lname AS patient_lname,
                p.username AS patient_username,

                ts.start_time,
                ts.end_time

            FROM appointments a

            JOIN patients p
                ON a.patient_id = p.id

            JOIN time_slots ts
                ON a.slot_id = ts.id

            WHERE a.doctor_id = $1
            AND a.appointment_date = $2
            AND a.status IN ('booked', 'transfered')

            ORDER BY ts.start_time;`,
            [req.user.userid, currentDate],
          );
          console.log(currentDate);
          break;
        }
        case "admin": {
          /*
            if user is admun then he must send a query in params like appointment id
            by this admin can see view the details so he can verify at counter 
          */
          const appointmentId = validateID(req.query?.appointmentId); // because appointment id is in int
          if (appointmentId === null) {
            return res.status(400).json({
              success: false,
              message: "please provide valid appointment id",
            });
          }
          bookings = await db.query(
            `SELECT
                a.id AS appointment_id,
                a.appointment_date,
                a.status,
                a.created_at,

                p.id AS patient_id,
                p.fname AS patient_fname,
                p.lname AS patient_lname,
                p.phoneno AS patient_phoneno,

                d.id AS doctor_id,
                d.fname AS doctor_fname,
                d.lname AS doctor_lname,

                dept.id AS department_id,
                dept.name AS department_name,

                ts.start_time,
                ts.end_time

            FROM appointments a

            JOIN patients p
                ON a.patient_id = p.id

            JOIN doctors d
                ON a.doctor_id = d.id

            JOIN departments dept
                ON a.dept_id = dept.id

            JOIN time_slots ts
                ON a.slot_id = ts.id

            WHERE a.id = $1;`,
            [appointmentId],
          );
          break;
        }
        default:
          break;
      }
      /*success should be true here because we logically perform the query per usertype but not found anything
      so success if true but did not find anything*/
      if (bookings.rowCount === 0) {
        return res.status(404).json({
          success: true,
          message: "not found",
        });
      }
      return res.status(200).json({
        success: true,
        message: "details found",
        bookingDetails: bookings.rows,
      });
    } catch (error) {
      console.log("error comes from findAppointments :", error);
      return res.status(500).json({
        success: false,
        message: "server can't find any appointment",
      });
    }
  },
);

export default findAppointmentRoute;
