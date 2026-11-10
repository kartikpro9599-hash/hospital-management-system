import { Router } from "express";
import db from "../config/db.js";
import auth from "../middleware/authorised.js";

import { globalRateLimiter } from "../middleware/rateLimiter.js";

const findMe = Router();

findMe.get("/me", globalRateLimiter(60), auth, async (req, res) => {
  try {
    const whiteListUserType = {
      patient: "patients",
      doctor: "doctors",
      admin: "admins",
    };
    const type = whiteListUserType[req.user?.userType]; //lookup by key name in whiteListUser object
    if (!type) return res.error();

    const data = await db.query(`SELECT * from ${type} where username = $1`, [
      req.user.username,
    ]);
    if (data.rowCount === 0) return res.error(404, "user not found");

    // const accessToken = generateAccessToken({
    //   username: data.rows[0].username,
    // });
    let user = {
      // token: accessToken,
      userid: data.rows[0].id,
      loginType: req.user.userType,
      fName: data.rows[0].fname,
      lName: data.rows[0].lname,
      username: data.rows[0].username,
    };
    return res.success("User have valid credentials", user);
  } catch (error) {
    console.log("error from findMe route : ", error);
    return res.serverError();
  }
});

export default findMe;
