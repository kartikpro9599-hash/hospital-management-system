import { Router } from "express";
import bcrypt from "bcrypt";
import db from "../../config/db.js";
import { createAccountValidator } from "../../../shared/validator.js";
import { loginLimiter } from "../../middleware/rateLimiter.js";
import { generateAccessToken } from "../../utils/generateTokenAndVerify.js";
import isWhitelisted from "../../../shared/whitelisting_email.domain.js";
import { cookieOptions } from "./cookie.js";

const createAccountRoute = Router();

createAccountRoute.post(
  "/auth/create-account",
  loginLimiter(),
  async (req, res) => {
    if (!req.body) return res.error();
    const { data, error } = createAccountValidator.safeParse(req.body);
    if (error || !isWhitelisted(data?.email)) {
      return res.error(
        422,
        error?.issues[0]?.message ??
          "email is invalid please use personal email providers like google, live, yahoo, etc",
      );
    }

    try {
      const result = await db.query(
        "SELECT username,email,phoneNo FROM patients where username = $1 OR email = $2 OR phoneNo= $3 ",
        [data.username, data.email, data.phoneNo],
      );
      if (result.rowCount > 0) {
        const existedAccount = result.rows[0];
        if (existedAccount.username === data.username) {
          return res.error(409, "username is already taken");
        }
        return res.error(409, "email or phoneNo is already exist");
      }

      const hash = await bcrypt.hash(data.password + process.env.PEPPER, 10);
      const client = await db.connect();
      let isCommited = false;

      try {
        await client.query("BEGIN");
        const patientEmail = await client.query(
          "INSERT INTO patients(fname,lname,username,age,gender,phoneNo,email,password) VALUES ($1,$2,$3,$4,$5,$6,$7,$8) RETURNING email",
          [
            data.fName,
            data.lName,
            data.username,
            data.age,
            data.gender,
            data.phoneNo,
            data.email,
            hash,
          ],
        );
        await client.query("COMMIT");
        isCommited = true;
        const dumpToken = generateAccessToken(
          {
            userType: "patient",
            userEmail: patientEmail.rows[0].email,
            userFullName: `${data.fName} ${data.lName}`,
            tokenType: "dump",
          },
          "10m",
        );

        let user = {
          loginType: "patient",
          isVerified: false,
        };
        return res
          .cookie("dumpToken", dumpToken, cookieOptions)
          .success(201, "Account Created Succesfully and not verified", user);
      } catch (error) {
        try {
          if (!isCommited) await client.query("ROLLBACK");
        } catch (rollbackError) {
          console.error("Rollback failed:", rollbackError);
        }
        throw error;
      } finally {
        client?.release();
      }
    } catch (error) {
      console.log("error comes from createAccount route :", error, error.code);
      if (error.code == 23505) {
        return res.error(409, "username, email, or phoneNo already exists");
      }
      return res.serverError(
        "Registration failed due to internal server error",
      );
    }
  },
);

export default createAccountRoute;
