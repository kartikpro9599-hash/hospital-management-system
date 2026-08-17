import { Router } from "express";
import db from "../db.js";
import { globalRateLimiter } from "../middleware/rateLimiter.js";
import {
  generateAccessToken,
  generateRefreshToken,
} from "../utils/generateTokenAndVerify.js";
import auth from "../middleware/authorised.js";

const newTokensRoute = Router();

newTokensRoute.get("/newtokens", globalRateLimiter, auth, async (req, res) => {
  try {
    const newRefreshToken = generateRefreshToken({
      userid: req.user.userid,
      userType: req.user.userType,
      username: req.user.username,
    });

    const client = await db.connect();
    try {
      await client.query("BEGIN");
      await client.query(
        "INSERT INTO refreshtokens (userid, usertype, token) VALUES ($1, $2, $3) ON CONFLICT (userid, usertype) DO UPDATE SET token = EXCLUDED.token",
        [result.rows[0].id, data.loginType, newRefreshToken],
      );
      await client.query("COMMIT");

      const accessToken = generateAccessToken({ username: data.username });

      return res
        .cookie("token", refreshToken, {
          httpOnly: true,
          sameSite: "lax",
          maxAge: 60 * 1000 * 60,
        })
        .status(200)
        .json({
          success: true,
          message: "login successful",
          token: accessToken,
          user: {
            loginType: decode.userType,
            fName: result.rows[0].fname,
            lName: result.rows[0].lname,
            username: data.username,
          },
        });
    } catch (error) {
      await db.query("ROLLBACK");
      throw error;
    } finally {
      client.release();
    }
  } catch (error) {
    console.log("error comes from newtoken js : ", error);
    return res.status(500).json({
      success: false,
      message: "internal server error",
    });
  }
});

export default newTokensRoute;
