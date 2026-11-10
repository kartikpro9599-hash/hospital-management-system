import { Router } from "express";

import auth, { allowRole } from "../middleware/authorised.js";
import { globalRateLimiter } from "../middleware/rateLimiter.js";
import db from "../config/db.js";
import { validateID } from "../utils/validations.js";

const findAppointmentRoute = Router();

findAppointmentRoute.get(
  "/findmyappointments",
  globalRateLimiter(150),
  auth,
  allowRole("patient", "doctor", "admin"),
  async (req, res) => {
    const typeOfUser = req.user?.userType;
    if (!typeOfUser) return res.error();
    try {
      let bookings;
      switch (typeOfUser) {
        case "patient":
          bookings = await db.query(
            `
                SELECT
                a.id AS appointment_id,
                TO_CHAR(a.appointment_date, 'DD-MM-YYYY') AS appointment_date,
                a.status,

                d.id AS doctor_id,
                d.fname AS doctor_fname,
                d.lname AS doctor_lname,
                d.gender AS doctor_gender,                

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
                a.id AS appointmentid,
                TO_CHAR(a.appointment_date, 'DD-MM-YYYY') AS appointment_date,
                a.status,

                p.fname AS patient_fname,
                p.lname AS patient_lname,
                p.age AS patient_age,
                p.gender AS patient_gender,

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
          break;
        }
        case "admin": {
          /*
            if user is admun then he must send a query in params like appointment id
            by this admin can see view the details so he can verify at counter 
          */
          const appointmentId = validateID(req.query?.appointmentId); // because appointment id is in int
          if (appointmentId === null) return res.error("please provide valid appointment id");
          bookings = await db.query(
            `SELECT
                a.id AS appointment_id,
                TO_CHAR(a.appointment_date, 'DD-MM-YYYY') AS appointment_date,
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
      if (bookings.rowCount === 0) return res.error(404, 'not found');
      return res.success("details found", bookings.rows);
    } catch (error) {
      console.error("error comes from findAppointments :", error);
      return res.serverError();
    }
  },
);

export default findAppointmentRoute;
