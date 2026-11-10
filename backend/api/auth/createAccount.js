import { Router } from "express";

import bcrypt from "bcrypt";
import db from "../../config/db.js";

import { createAccountValidator } from "../../../shared/validator.js";
import { loginLimiter } from "../../middleware/rateLimiter.js";
import {
  generateRefreshToken,
  generateAccessToken,
} from "../../utils/generateTokenAndVerify.js";

import isWhitelisted from "../../../shared/whitelisting_email.domain.js";
import { cookieOptions } from "./cookie.js";

const createAccountRoute = Router();
const pepper = process.env.PEPPER;

createAccountRoute.post(
  "/auth/create-account",
  loginLimiter,
  async (req, res) => {
    // i see that when i testing the api when i send blank body its gives zod error message like object is undefined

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

      const hash = await bcrypt.hash(data.password + pepper, 10);
      const client = await db.connect();
      try {
        await client.query("BEGIN");
        const patientId = await client.query(
          "INSERT INTO patients(fName,lName,username,age,gender,phoneNo,email,password) VALUES ($1,$2,$3,$4,$5,$6,$7,$8) RETURNING id",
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
        console.log("account created");
        console.log(patientId.rows[0].id);

        const refreshToken = generateRefreshToken({
          userid: patientId.rows[0].id,
          userType: "patient",
          username: data.username,
        });
        await client.query(
          "INSERT INTO refreshtokens(userid, usertype, token) VALUES ($1,'patient',$2)",
          [patientId.rows[0].id, refreshToken],
        );

        await client.query("COMMIT");

        // const accessToken = generateAccessToken(
        //   { username: data.username }
        // );

        let user = {
          // token: accessToken,
          loginType: "patient",
          fName: data.fName,
          lName: data.lName,
          username: data.username,
        };
        return res
          .cookie("token", refreshToken, cookieOptions)
          .success(201, "Account Created Succesfully", user);
      } catch (error) {
        try {
          await client.query("ROLLBACK");
        } catch (rollbackError) {
          console.error("Rollback failed:", rollbackError);
        }
        throw error;
      } finally {
        client.release();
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
