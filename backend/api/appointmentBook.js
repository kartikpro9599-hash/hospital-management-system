import { Router } from "express";
import { globalRateLimiter } from "../middleware/rateLimiter.js";
import auth, { allowRole } from "../middleware/authorised.js";
import db from "../config/db.js";
import {
  bookAppointmentForDepartmentValidate,
  bookAppointmentForServiceValidate,
  checkPhoneNumber,
  whiteListCategory,
} from "../utils/validations.js";

const appointmentBookRoute = Router();

appointmentBookRoute.post(
  "/appointment/:category",
  globalRateLimiter(100),
  auth,
  allowRole("patient", "admin"),
  async (req, res) => {
    // lets assuming that someone modify the request or modify post request from tool or postman
    const category = whiteListCategory(req.params?.category);

    if (!category || !req.body) return res.error("type or body is missing");

    const { data, error } =
      category === "department"
        ? bookAppointmentForDepartmentValidate.safeParse(req.body)
        : bookAppointmentForServiceValidate.safeParse(req.body);

    if (error) return res.error(422, error.issues[0].message);

    try {
      let patientDetails;
      if (req.user.userType === "admin") {
        const { data, error } = checkPhoneNumber.safeParse({
          phoneNo: req.body?.patientPhoneno,
        });

        if (error) return res.error(422, error.issues[0].message);

        patientDetails = await db.query(
          "SELECT id FROM patients WHERE phoneno = $1 LIMIT 1",
          [data.phoneNo],
        );
      }
      let patientIdForBooking =
        req.user.userType === "admin"
          ? patientDetails.rows[0]?.id
          : req.user?.userid;
      if (
        (req.user.userType === "admin" && patientDetails.rowCount === 0) ||
        !patientIdForBooking
      ) {
        return res.error(
          404,
          "patient detail not found or patient is not registered",
        );
      }
      const alreadyBooked = await db.query(
        `
          SELECT id FROM appointments 
          WHERE 
           patient_id = $1 AND
           dept_id = $2 AND 
           appointment_date = $3
          `,
        [
          patientIdForBooking,
          result.rows[0].department_id,
          data?.appointmentDate,
        ],
      );
      if (alreadyBooked.rowCount > 0) return res.error(409, "u have already booked that slot");

      const result = await db.query(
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
        WHERE dep.id = $1
            AND dep.type = $2
            AND ($3::int IS NULL OR d.id = $3)
            AND ts.id = $4
        ORDER BY d.id ASC
        LIMIT 1`,
        [
          data?.deptId,
          category,
          category === "department" ? data?.doctorId : null,
          data?.appointmentTime,
        ],
      );

      if (result.rowCount === 0) {
        return res.error(
          404,
          `requested id with particular ${category} not found`,
        );
      }

      let doctorIdForBooking = result.rows[0].id;
      if (!doctorIdForBooking) return res.error("doctor id  is required");

      const client = await db.connect();
      try {
        await client.query("BEGIN");
        const booked = await client.query(
          `INSERT INTO appointments (patient_id, doctor_id, dept_id, slot_id, appointment_date)
              VALUES ($1,$2,$3,$4,$5) RETURNING *
              `,
          [
            patientIdForBooking,
            doctorIdForBooking,
            result.rows[0].department_id,
            result.rows[0].slot_id,
            data?.appointmentDate,
          ],
        );
        await client.query("COMMIT");
        let bookingDetails = {
          bookedId: booked.rows[0].id,
          status: booked.rows[0].status,
          bookedDate: booked.rows[0].appointment_date,
          bookedDepartment: {
            deptId: booked.rows[0].department_id,
            deptName: result.rows[0].department_name,
            deptType: result.rows[0].department_type,
          },
          bookedSlot: {
            startingTime: result.rows[0].start_time,
            endingTime: result.rows[0].end_time,
          },
          bookedDoctor: {
            doctorId: booked.rows[0].doctor_id,
            doctorName: `${result.rows[0].fname} ${result.rows[0].lname}`,
            doctorExperience: result.rows[0].experience,
          },
        };
        return res.success(
          201,
          "your appointment created successfully",
          bookingDetails,
        );
      } catch (error) {
        await client.query("ROLLBACK");
        throw error;
      } finally {
        client.release();
      }
    } catch (error) {
      console.log(
        "error comes from appointment booking route :",
        error,
        error.code,
      );
      if (error.code == 23505) return res.error(409, "u have already booked that slot");
      return res.serverError();
    }
  },
);

export default appointmentBookRoute;
