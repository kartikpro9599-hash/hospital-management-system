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
  loginLimiter,
  async (req, res) => {
    try {
      const dumpToken = req.cookies.dumpToken;
      if (!dumpToken) return res.error();
      const decode = verifyAccessToken(dumpToken);
      if (decode.tokenType !== "dump") return res.error(401);
      const otp = generateOTP();
      const otp_hash = hashOTP(otp, decode.userEmail);
      const client = await db.connect();
      try {
        await client.query("BEGIN");
        await client.query(
          `
          INSERT INTO email_verification_tokens (email, otp_hash) VALUES ($1, $2) ON CONFLICT (email) DO UPDATE SET otp_hash = EXCLUDED.otp_hash
          `,
          [decode.userEmail, otp_hash],
        );
        await emailVerificationAlertQueue.add("email_verification_otp", {
          userEmail: decode.userEmail,
          bodyMessage: { otp, userFullName: decode.userFullName },
        });
        await client.query("COMMIT");
        return res.success(
          201,
          `if email is existed and not varified otp sent to the email `,
        );
      } catch (error) {
        await client.query("ROLLBACK");
        throw error;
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
