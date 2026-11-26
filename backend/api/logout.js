import { Router } from "express";
import auth from "../middleware/authorised.js";
import db from "../config/db.js";
import { cookieOptions } from "./auth/cookie.js";

const logoutRoute = Router();

logoutRoute.get("/logout", auth, async (req, res) => {
  try {
    const client = await db.connect();
    let isCommited = false;
    try {
      await client.query("BEGIN");
      const data = await client.query(
        "DELETE from refreshtokens where userid = $1 AND usertype = $2",
        [req.user.userid, req.user.userType],
      );
      if (data.rowCount === 0) {
        /* its a fallback request means user is already logout because someone just login in there id
          but he is currently logged in because he did not send any api request for 401 msg so if by a chance a user just click on logout then we should clear the cookie on that particular request
        */
        return res
          .clearCookie("token", {
            httpOnly: cookieOptions.httpOnly,
            secure: cookieOptions.secure,
            path: cookieOptions.path,
            sameSite: cookieOptions.sameSite,
          })
          .success("user logout successfully");
      }
      await client.query("COMMIT");
      isCommited = true;
      return res
        .clearCookie("token", {
          httpOnly: cookieOptions.httpOnly,
          secure: cookieOptions.secure,
          path: cookieOptions.path,
          sameSite: cookieOptions.sameSite,
        })
        .success("user logout successfully");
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
    console.error('error comes from logout route',error);
   return res.serverError();
  }
});

export default logoutRoute;
