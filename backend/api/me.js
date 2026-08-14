import express from "express";
import db from "../db.js";
import auth from "../middleware/authorised.js";

import { globalRateLimiter } from "../middleware/rateLimiter.js";

const findMe = express.Router();

findMe.get("/me", globalRateLimiter, auth, async (req, res) => {
  try {
    const whiteListUserType = {
      patient: "patients",
      doctor: "doctors",
      admin: "admins",
    };
    const type = whiteListUserType[req.user?.userType]; //lookup by key name in whiteListUser object
    if (!type) {
      res.status(401).json({
        success: false,
        message: "not authorised",
      });
    }
    const data = await db.query(`SELECT * from ${type} where username = $1`, [
      req.user.username,
    ]);
    if (data.rowCount === 0) {
      return res.status(404).json({
        success: false,
        message: "user not found",
      });
    }
    // const accessToken = generateAccessToken({
    //   username: data.rows[0].username,
    // });
    return res.status(200).json({
      success: true,
      message: "User have valid credentials",
      // token: accessToken,
      user: {
        id: data.rows[0].id,
        loginType: req.user.userType,
        fName: data.rows[0].fname,
        lName: data.rows[0].lname,
        username: data.rows[0].username,
      },
    });
  } catch (error) {
    console.log("error from findMe route : ", error);
    return res.status(500).json({
      success: false,
      message: "failed due to an internal server error",
    });
  }
});

export default findMe;
