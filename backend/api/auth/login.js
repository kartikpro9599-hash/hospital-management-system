import { Router } from "express";
import bcrypt from "bcrypt";
import db from "../../config/db.js";

import { loginAccountValidator } from "../../../shared/validator.js";
import { loginLimiter } from "../../middleware/rateLimiter.js";
import {
  generateRefreshToken,
  generateAccessToken,
} from "../../utils/generateTokenAndVerify.js";
import { cookieOptions } from "./cookie.js";

const loginRoute = Router();
const pepper = process.env.PEPPER;

loginRoute.post("/auth/login", loginLimiter, async (req, res) => {
  // i see that when i testing the api when i send blank body its gives zod error message like object is undefined

  if (!req.body) return res.error();

  const { data, error } = loginAccountValidator.safeParse(req.body);

  if (error) return res.error(422, error.issues[0]?.message);

  const client = await db.connect();
  try {
    const whiteListUserType = {
      patient: "patients",
      doctor: "doctors",
      admin: "admins",
    };

    const type = whiteListUserType[data.loginType]; //lookup by key name in whiteListUser object
    if (!type) return res.error("Broken link or invalid User Login type");

    const result = await client.query(
      `SELECT id, fName, lName, email,password FROM ${type} where username = $1`,
      [data.username],
    );
    if (!result.rowCount)
      return res.error(401, "Username or Password is incorrect");

    const hashPassword = result.rows[0].password;
    const isMatch = await bcrypt.compare(data.password + pepper, hashPassword);

    if (!isMatch) return res.error(401, "Username or Password is incorrect");

    // refresh token making
    const refreshToken = generateRefreshToken({
      userid: result.rows[0].id,
      userType: data.loginType,
      username: data.username,
      userEmail: result.rows[0].email,
    });

    // refresh token store check whether same user is already login or not if yes then remove it and change new token
    await client.query("BEGIN");
    await client.query(
      "INSERT INTO refreshtokens (userid, usertype, token) VALUES ($1, $2, $3) ON CONFLICT (userid, usertype) DO UPDATE SET token = EXCLUDED.token",
      [result.rows[0].id, data.loginType, refreshToken],
    );
    await client.query("COMMIT");

    // access token making
    // const accessToken = generateAccessToken(
    //   {
    // userType: data.loginType,
    // userid : result.rows[0].id,
    // username: data.username,  }
    // );

    let user = {
      // token: accessToken,
      loginType: data.loginType,
      fName: result.rows[0].fname,
      lName: result.rows[0].lname,
      username: data.username,
    };
    return res
      .cookie("token", refreshToken, cookieOptions)
      .success(200, "login successful", user);
  } catch (error) {
    try {
      await client.query("ROLLBACK");
    } catch (rollbackError) {
      console.error("Rollback failed:", rollbackError);
    }
    console.log("error from login pipeline : ", error);
    return res.serverError("Login faild due to internal server error");
  } finally {
    client?.release();
  }
});

export default loginRoute;
