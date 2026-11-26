import { Router } from "express";
import { loginLimiter } from "../../middleware/rateLimiter.js";
import {
  generateOTP,
  hashOTP,
  verifyAccessToken,
} from "../../utils/generateTokenAndVerify.js";
import db from "../../config/db.js";
import { emailVerificationAlertQueue } from "../../Queue/queue.js";

const generateEmailVerificationRoute = Router();

generateEmailVerificationRoute.post(
  "/auth/generate-otp",
  loginLimiter(),
  async (req, res) => {
    try {
      const dumpToken = req.cookies.dumpToken;
      if (!dumpToken) return res.error();
      const decode = verifyAccessToken(dumpToken);
      if (decode.tokenType !== "dump") return res.error(401);
      const otp = generateOTP();
      const otp_hash = hashOTP(otp, decode.userEmail);
      const client = await db.connect();
      let isCommited = false;

      try {
        await client.query("BEGIN");
        const result = await client.query(
          `
          INSERT INTO email_verification_tokens (email, otp_hash)
          VALUES ($1, $2)
          ON CONFLICT (email) DO UPDATE SET
          otp_hash = EXCLUDED.otp_hash,
          regenerate_count = CASE
          WHEN email_verification_tokens.attempt_time::date < CURRENT_DATE
            THEN 0     
          ELSE email_verification_tokens.regenerate_count + 1
          END,
          attempt_time = NOW(),
          expires_at   = NOW() + INTERVAL '10 minutes',
          attempts = 0
          WHERE email_verification_tokens.attempt_time::date < CURRENT_DATE
          OR email_verification_tokens.regenerate_count < 5
          RETURNING regenerate_count;
          `,
          [decode.userEmail, otp_hash],
        );
        if (result.rowCount === 0) {
          await client.query("COMMIT");
          isCommited = true;
          return res.error(
            429,
            "Otp regenration limit reached, please try again tommorow",
          );
        }
        await emailVerificationAlertQueue.add("email_verification_otp", {
          userEmail: decode.userEmail,
          bodyMessage: { otp, userFullName: decode.userFullName },
        });
        await client.query("COMMIT");
        isCommited = true;
        return res.success(
          201,
          `if email is existed and not varified otp sent to the email `,
        );
      } catch (dberror) {
        if (!isCommited) await client.query("ROLLBACK");
        throw dberror;
      } finally {
        client?.release();
      }
    } catch (error) {
      if (error.code === "23503") {
        console.error(
          "error comes in generatEmailverificationOtp email not found in patient : ",
          error,
        );
        return res.error(401);
      }
      if (error.name === "TokenExpiredError") {
        return res.error(401, "otp is expired");
      }
      if (error.name === "JsonWebTokenError") {
        console.error(
          `error comes in generate email Verification malformed token : ${error.message}`,
        );
        return res.error(401);
      }
      console.error(
        "error comes from generate email verification route : ",
        error,
      );
      return res.serverError();
    }
  },
);

export default generateEmailVerificationRoute;
