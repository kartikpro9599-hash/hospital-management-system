import express from "express";
import db from "../db.js";
import { globalRateLimiter } from "../middleware/rateLimiter.js";
import {
  generateAccessToken,
  generateRefreshToken,
  verifyRefreshToken,
} from "../utils/generateTokenAndVerify.js";

const newTokensRoute = express.Router();

newTokensRoute.get("/newtokens", globalRateLimiter, async (req, res) => {
  const refreshToken = req.cookies.token;
  if (!refreshToken) {
    return res.status(401).json({
      success: false,
      message: "token not found",
    });
  }

  try {
    const decode = verifyRefreshToken(refreshToken);

    if (!decode) {
      return res
        .clearCookie("token", { httpOnly: true, sameSite: "lax" })
        .status(401)
        .json({
          success: false,
          message: "token is invalid",
        });
    }

    const result = await db.query(
      "SELECT * from refreshtokens where userid = $1 AND usertype = $2",
      [decode.userid, decode.userType],
    );

    if (result.rowCount === 0 || result.rows[0].token !== refreshToken) {
      return res
        .clearCookie("token", { httpOnly: true, sameSite: "lax" })
        .status(401)
        .json({
          success: false,
          message: "you have been logout someone login in other device",
        });
    }

    const newRefreshToken = generateRefreshToken({
      userid: result.rows[0].id,
      userType: data.loginType,
      username: data.username,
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
