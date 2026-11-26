import { Router } from "express";
import auth, { allowRole } from "../middleware/authorised.js";
import { globalRateLimiter } from "../middleware/rateLimiter.js";
import { createAccountByAdminValidate } from "../utils/validations.js";
import isWhitelisted from "../../shared/whitelisting_email.domain.js";
import db from "../config/db.js";
import {
  generatePassword,
  generateUserName,
} from "../utils/generateTokenAndVerify.js";

const createNewPatientByAdminRoute = Router();

createNewPatientByAdminRoute.post(
  "/create-new-patient",
  globalRateLimiter(40),
  auth,
  allowRole("admin"),
  async (req, res) => {
    const { data, error } = createAccountByAdminValidate.safeParse(req.body);
    if (error || !isWhitelisted(data?.email)) {
      return res.error(
        422,
        error?.issues[0]?.message ??
          "email is invalid please use personal email providers like google, live, yahoo, etc",
      );
    }
    const client = await db.connect();
    let isCommited = false;
    try {
      const existedPatient = await db.query(
        "SELECT 1 FROM patients where email = $1 OR phoneNo= $2 LIMIT 1 ",
        [data.email, data.phoneNo],
      );
      if (existedPatient.rowCount > 0)
        return res.error(409, "email or phoneNo is already exist");
      let username = generateUserName();
      while (true) {
        const existedUsername = await db.query(
          `SELECT 1 FROM patients WHERE username = $1 LIMIT 1`,
          [username],
        );
        if (existedUsername.rowCount === 0) break;
        username = generateUserName();
      }

      const password = generatePassword();
      await client.query("BEGIN");
      const patientDetails = await client.query(
        `
        INSERT INTO
        patients(fName,lName,username,age,gender,phoneNo,email,password)
        VALUES ($1,$2,$3,$4,$5,$6,$7,$8)
        RETURNING
        id, fname, lname, username, age ,gender, email, phoneNo`,
        [
          data.fName,
          data.lName,
          username,
          data.age,
          data.gender,
          data.phoneNo,
          data.email,
          password,
        ],
      );
      if (patientDetails.rowCount === 0) {
        await client.query("ROLLBACK");
        return res.serverError("something went wrong cant create a patient");
      }
      await client.query("COMMIT");
      isCommited = true;
      return res.success(
        201,
        "successfully created a patient",
        patientDetails.rows[0],
      );
    } catch (error) {
      console.error(
        "there is an error route name is createNewPatientByAdminRoute ",
        error,
      );
      try {
        if (!isCommited) await client.query("ROLLBACK");
      } catch (rollbackError) {
        console.error(
          "there is an error during rollback route name is createNewPatientByAdminRoute ",
          rollbackError,
        );
      }
      if (error.code == 23505)
        return res.error(409, "username, email, or phoneNo already exists");
      return res.serverError();
    } finally {
      client?.release();
    }
  },
);

export default createNewPatientByAdminRoute;
