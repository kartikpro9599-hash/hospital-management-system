import { Router } from "express";
import db from "../config/db.js";
import { globalRateLimiter } from "../middleware/rateLimiter.js";
import {
  generateAccessToken,
  generateRefreshToken,
} from "../utils/generateTokenAndVerify.js";
import auth from "../middleware/authorised.js";
import { cookieOptions } from "./auth/cookie.js";

const newTokensRoute = Router();

newTokensRoute.get("/newtokens", globalRateLimiter, auth, async (req, res) => {
  try {
    const newRefreshToken = generateRefreshToken({
      userid: req.user.userid,
      userType: req.user.userType,
      userFullName: req.user.userFullName,
      userEmail: req.user.userEmail,
    });

    const client = await db.connect();
    let isCommited = false;
    try {
      await client.query("BEGIN");
      await client.query(
        "INSERT INTO refreshtokens (userid, usertype, token) VALUES ($1, $2, $3) ON CONFLICT (userid, usertype) DO UPDATE SET token = EXCLUDED.token",
        [req.user.userid, req.user.userType, newRefreshToken],
      );
      await client.query("COMMIT");
      isCommited = true;
      // const accessToken = generateAccessToken({ username: data[0].username });

      let user = {
        loginType: req.user.userType,
      };
      return res
        .cookie("token", newRefreshToken, cookieOptions)
        .success("successfully generate new token", user);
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
    console.log("error comes from newtoken js : ", error);
    return res.serverError();
  }
});

export default newTokensRoute;
