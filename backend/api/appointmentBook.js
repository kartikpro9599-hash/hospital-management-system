import { Router } from "express";
import { globalRateLimiter } from "../middleware/rateLimiter.js";
import auth, { allowRole } from "../middleware/authorised.js";
import db from "../db.js";
import {
  bookAppointmentForDepartmentValidate,
  bookAppointmentForServiceValidate,
  whiteListCategory,
} from "../utils/validations.js";

const appointmentBookRoute = Router();

appointmentBookRoute.post(
  "/appointment/:category",
  globalRateLimiter,
  auth,
  allowRole("patient", "admin"),
  async (req, res) => {
    // lets assuming that someone modify the request or modify post request from tool or postman
    const category = whiteListCategory(req.params?.category);
    if (!category || !req.body) {
      return res.status(400).json({
        success: false,
        message: "type or body is missing",
      });
    }
    const { data, error } =
      category === "department"
        ? bookAppointmentForDepartmentValidate.safeParse(req.body)
        : bookAppointmentForServiceValidate.safeParse(req.body);
    if (error) {
      console.log("values are missing or user done a browser manipulation");
      return res.status(400).json({
        success: false,
        message: error.issues[0].message,
      });
    }

    try {
      let patientDetails;
      if (req.user.userType === "admin") {
        patientDetails = await db.query(
          "SELECT * FROM patients WHERE phoneno = $1 OR email = $2 OR username = $3",
          [
            req.body?.patientPhoneno,
            req.body?.patientEmail,
            req.body?.patientUserName,
          ],
        );
        if (patientDetails.rowCount === 0) {
          return res.status(404).json({
            success: false,
            message: "patient detail not found or patient is not registered",
          });
        }
      }
      // Search for postgress optional filter if provieded then do filter if not provided then do not filter
      const result = await db.query(
        `SELECT d.id, d.fname, d.lname, d.experience,
        dep.id AS department_id,
        dep.name AS department_name,
        dep.type AS department_type
        FROM doctors d
        JOIN departments dep
        ON d.department_id = dep.id WHERE dep.name =$1
        AND dep.type = $2
        AND ($3::int IS NULL OR d.id = $3)`,
        [
          data.deptName,
          category,
          category === "department" ? data?.doctorId : null,
        ],
      );

      if (result.rowCount === 0) {
        return res.status(404).json({
          success: false,
          message: `requested ${req.body.deptName} with particular ${category} not found`,
        });
      }
      let patientIdForBooking =
        req.user.userType === "admin"
          ? patientDetails.rows[0].id
          : req.user?.userid;

      /*
      checking that user have body in request type of and booking for department then he must send a body with
      doctor's id if he is not sending doctor id then it seems like he requested for service fallback default
      for row 1 or index 0 so we will get the id of that particular doctor
      */
      let doctorIdForBooking = result.rows[0].id;
      if (!patientIdForBooking || !doctorIdForBooking) {
        return res.status(400).json({
          success: false,
          message: "patient or doctor id  is required",
        });
      }
      const slotId = await db.query(
        "SELECT * FROM time_slots WHERE start_time=$1 AND end_time =$2",
        [data?.startingTime, data?.endingTime],
      );
      if (slotId.rowCount === 0) {
        return res.status(404).json({
          success: false,
          message: "given slot is not available for booking",
        });
      }

      /* during testing i see there is bug in generating random no. i see that is generate 5 digit no. sometimes
       how maybe 0.1 *100000 and math.floor doing 5 digit for reminding purpose i have to fix that also*/
      const client = await db.connect();
      try {
        const alreadyBooked = await client.query(
          `
          SELECT id FROM appointments 
          WHERE 
           patient_id = $1 AND
           doctor_id = $2 AND 
           dept_id = $3 AND 
           appointment_date = $4
          `,
          [
            patientIdForBooking,
            doctorIdForBooking,
            result.rows[0].department_id,
            data.appointmentDate,
          ],
        );
        if (alreadyBooked.rowCount > 0) {
          return res.status(409).json({
            success: false,
            message: "u have already booked that slot",
          });
        }
        const otp = String(Math.floor(Math.random() * 1000000)).padStart(
          6,
          "0",
        );
        console.log(otp);

        await client.query("BEGIN");
        const booked = await client.query(
          `INSERT INTO appointments (patient_id, doctor_id, dept_id, slot_id, appointment_date, otp)
              VALUES ($1,$2,$3,$4,$5,$6) RETURNING *
              `,
          [
            patientIdForBooking,
            doctorIdForBooking,
            result.rows[0].department_id,
            slotId.rows[0].id,
            data?.appointmentDate,
            otp,
          ],
        );
        await client.query("COMMIT");
        return res.status(201).json({
          success: true,
          message: "your appointment created successfully",
          bookingDetails: {
            bookedId: booked.rows[0].id,
            status: booked.rows[0].status,
            bookedDate: booked.rows[0].appointment_date,
            bookedDepartment: {
              deptId: booked.rows[0].dept_id,
              deptName: result.rows[0].department_name,
              deptType: result.rows[0].department_type,
            },
            bookedSlot: {
              startingTime: slotId.rows[0].start_time,
              endingTime: slotId.rows[0].end_time,
            },
            bookedDoctor: {
              doctorId: booked.rows[0].doctor_id,
              doctorName: `${result.rows[0].fname} ${result.rows[0].lname}`,
              doctorExperience: result.rows[0].experience,
            },
          },
        });
      } catch (error) {
        await client.query("ROLLBACK");
        throw error;
      } finally {
        client.release();
      }

      // checking if booking category is department so we have to book requested doctor which user wants to book
    } catch (error) {
      console.log(
        "error comes from appointment booking route :",
        error,
        error.code,
      );
      if (error.code == 23505) {
        return res.status(409).json({
          success: false,
          message: "u have already booked that slot",
        });
      }
      return res.status(500).json({
        success: false,
        message: "internal server error",
      });
    }
  },
);

export default appointmentBookRoute;
