import { Router } from "express";
import { globalRateLimiter } from "../middleware/rateLimiter.js";
import { checkUsernameValidator } from "../../shared/validator.js";
import db from "../config/db.js";

const checkUsernameRoute = Router();

checkUsernameRoute.get(
  "/search/:username",
  globalRateLimiter(50),
  async (req, res) => {
    try {
      const { data, error } = checkUsernameValidator.safeParse({
        username: req.params.username,
      });/* i did not use this '?' for intentional error this routes need username so if someone did not send it always send an error by if (error) block or catch block*/
      if (error) return res.error(422, error.issues[0]?.message);
      const result = await db.query(
        `SELECT username FROM patients WHERE username = $1 LIMIT 1`,
        [data.username],
      );
      if (result.rowCount !== 0) return res.error(409, "username is not available");
      return res.success(`${data.username} is available`)
    } catch (error) {
      console.error("error comes from checkusernameRoute : ", error);
      return res.serverError();
    }
  },
);

export default checkUsernameRoute;
