import { Router } from "express";
import { loginLimiter } from "../../middleware/rateLimiter.js";
import db from "../../config/db.js";
import { checkOtp } from "../../utils/validations.js";
import {
  hashOTP,
  verifyAccessToken,
} from "../../utils/generateTokenAndVerify.js";

const completedVerificationForEmail = Router();

completedVerificationForEmail.patch(
  "/email/verify",
  loginLimiter(),
  async (req, res) => {
    try {
      const dumpToken = req.cookies.dumpToken;
      if (!dumpToken) return res.error();
      const decode = verifyAccessToken(dumpToken);
      if (decode.tokenType !== "dump") return res.error(401);
      const { data, error } = checkOtp.safeParse({ otp: req.body.otp });
      if (error) return res.error(422, error.issues[0].message);
      const hash = hashOTP(data.otp, decode.userEmail);
      const client = await db.connect();
      let isCommited = false;

      try {
        await client.query("BEGIN");
        const Otpcheck = await client.query(
          `
            -- $1 = email, $2 = otp_hash
            -- Step 1: token aur pending patient ko lock karo
            WITH pending_token AS MATERIALIZED (
                SELECT
                    t.email,
                    t.attempts,
                    t.expires_at,
                    p.id AS patient_id
                FROM email_verification_tokens t
                JOIN patients p ON p.email = t.email
                WHERE t.email = $1
                AND p.acc_status = 'pending'
                FOR UPDATE OF t, p
            ),

            -- Step 2: OTP check karo. Galat ho to attempts + 1.
            -- Update tabhi hoga jab OTP expire na hua ho aur attempts 5 se kam ho.
            attempt_result AS (
                UPDATE email_verification_tokens t
                SET
                    attempts = CASE 
                    WHEN t.otp_hash = $2 THEN t.attempts
                        ELSE t.attempts + 1
                    END,
                attempt_time = NOW()
                FROM pending_token pt
                WHERE t.email = pt.email
                AND t.expires_at > NOW()
                AND t.attempts < 5
                RETURNING
                    t.email,
                    t.attempts,
                    (t.otp_hash = $2) AS is_valid
            ),

            -- Step 3: OTP sahi tha to patient ko verified mark karo
            verified_patient AS (
                UPDATE patients p
                SET acc_status = 'verified'
                FROM attempt_result ar
                WHERE p.email = ar.email
                AND p.acc_status = 'pending'
                AND ar.is_valid
                RETURNING
                    p.email,
                    p.id AS patient_id
            )

            -- Step 4: final result aur fail ka reason
            SELECT
                pt.email,
                COALESCE(ar.is_valid, FALSE)   AS is_valid,
                (vp.patient_id IS NOT NULL)    AS is_verified,
                vp.patient_id,
                CASE
                    WHEN ar.email IS NOT NULL AND ar.is_valid THEN 'verified'
                    WHEN ar.email IS NOT NULL                 THEN 'wrong_otp'
                    WHEN pt.expires_at <= NOW()               THEN 'expired'
                    ELSE                                           'too_many_attempts'
                END AS status,
                GREATEST(5 - COALESCE(ar.attempts, pt.attempts), 0) AS attempts_left
            FROM pending_token pt
            LEFT JOIN attempt_result    ar ON ar.email = pt.email
            LEFT JOIN verified_patient  vp ON vp.email = pt.email;
                `,
          [decode.userEmail, hash],
        );
        if (Otpcheck.rows[0].status === "verified") {
          await client.query(
            `DELETE FROM email_verification_tokens WHERE email =$1`,
            [decode.userEmail],
          );
        }
        await client.query("COMMIT");
        isCommited = true;
        if (Otpcheck.rowCount === 0)
          return res.error(401, "invalid request or already verified");
        const row = Otpcheck.rows[0];
        switch (row.status) {
          case "verified":
            return res.clearCookie("dumpToken").success();
          case "wrong_otp":
            return res.error("wrong otp", {
              leftAttempts: row.attempts_left,
            });
          case "expired":
            return res.error("otp is expired");
          default:
            return res.error(
              429,
              "to many request please try again later or generate another otp",
            );
        }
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
        return res.error(401, "session is expired");
      }
      if (error.name === "JsonWebTokenError") {
        console.error(
          `error comes in complete email Verification malformed token : ${error.message}`,
        );
        return res.error(401);
      }
      console.error(
        "error comes from complete email verification route : ",
        error,
      );
      return res.serverError();
    }
  },
);

export default completedVerificationForEmail;
