import { Router } from "express";
import bcrypt from "bcrypt";
import { loginLimiter } from "../middleware/rateLimiter.js";

import db from "../config/db.js";
import { hashOTP } from "../utils/generateTokenAndVerify.js";
import { usernameOrPasswordResetValidator } from "../../shared/validator.js";
import isWhitelisted from "../../shared/whitelisting_email.domain.js";

const usernameOrPasswordResetRoute = Router();

usernameOrPasswordResetRoute.patch(
  "/username-or-password/reset",
  loginLimiter(),
  async (req, res) => {
    const { data, error } = usernameOrPasswordResetValidator.safeParse(
      req.body,
    );
    if (error || !isWhitelisted(data?.email)) {
      return res.error(422, error?.issues[0]?.message ?? "invalid email");
    }
    const client = await db.connect();
    let isCommited = false;

    try {
      const pepper = process.env.PEPPER;

      const hashedPassword = await bcrypt.hash(data.password + pepper, 10);
      // username is optional and zod has already validate it
      let username = data?.username ?? null;

      const hashedOtp = hashOTP(data.otp, data.email);
      await client.query("BEGIN");
      const result = await client.query(
        `
        WITH updated_password AS (
        UPDATE password_reset_otps o
        SET
        attempts = CASE
        WHEN o.otp = $2
        AND ( $4::TEXT IS NULL
            OR NOT EXISTS (
            SELECT 1
            FROM patients existing
            WHERE existing.username = $4
            AND existing.email <> o.email_id
            ))
            THEN o.attempts
            ELSE o.attempts + 1
            END,
            attempt_time = NOW()
            FROM patients p
            WHERE o.email_id = $1
            AND p.email = o.email_id
            AND o.expires_at > NOW()
            AND o.attempts < 5
            RETURNING
            o.email_id,
            o.attempts,
            (o.otp = $2) AS is_valid,
            (
              $4::TEXT IS NULL
              OR NOT EXISTS (
                SELECT 1
                FROM patients existing
                WHERE existing.username = $4
                AND existing.email <> o.email_id
                )) AS username_available
                ),
                
                completed_email AS (
                  UPDATE patients p
                  SET
                  password = $3,
                  username = COALESCE($4, p.username)
                  FROM updated_password o
                  WHERE p.email = o.email_id
                  AND o.is_valid = TRUE
                  AND o.username_available = TRUE
                  RETURNING p.email, p.id
                  )
                  
                  SELECT
                  o.email_id,
                  o.attempts,
                  o.is_valid,
                  o.username_available,
                  p.email AS completed_email,
                  p.id AS patient_id
                  FROM updated_password o
                  LEFT JOIN completed_email p
                  ON p.email = o.email_id;
                  `,
        [data.email, hashedOtp, hashedPassword, username],
      );

      if (!result.rows[0]?.is_valid || result.rowCount === 0) {
        await client.query("COMMIT");
        isCommited = true;
        return res.error("invalid otp");
      }
      if (!result.rows[0].username_available) {
        await client.query("COMMIT");
        isCommited = true;

        return res.error("username is already existed");
      }
      if (!result.rows[0]?.completed_email) {
        await client.query("ROLLBACK");
        return res.error(409, "password update failed");
      }
      await client.query(
        `DELETE FROM password_reset_otps WHERE email_id = $1`,
        [data.email],
      );
      await client.query(
        `DELETE FROM refreshtokens WHERE userid =$1 AND usertype='patient'`,
        [result.rows[0]?.patient_id],
      );
      await client.query("COMMIT");
      isCommited = true;

      return res.success("password changed successfully");
    } catch (error) {
      try {
        if (!isCommited) await client.query("ROLLBACK");
      } catch (rollbackError) {
        console.error("Rollback failed:", rollbackError);
      }
      console.log("error comes from passwordreset", error);
      if (error.code == 23505) return res.error("username is already existed");

      return res.serverError();
    } finally {
      client?.release();
    }
  },
);

export default usernameOrPasswordResetRoute;
