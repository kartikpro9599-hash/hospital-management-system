import db from "../config/db.js";
import {
  verifyAccessToken,
  verifyRefreshToken,
} from "../utils/generateTokenAndVerify.js";

async function auth(req, res, next) {
  const refreshToken = req.cookies.token;
  if (!refreshToken) {
    return res.status(401).json({
      success: false,
      message: "token not found",
    });
  }
  try {
    if (req.body?.token) {
      const accessTokenValidation = req.body.token;

      const verifyAccess = verifyAccessToken(accessTokenValidation);
      //currently my frontend does not send access token
      if (verifyAccess) {
        req.user = verifyAccess;
        return next();
      }
    }
    const decode = verifyRefreshToken(refreshToken);
    if (!decode) return res.error(401, "token is invalid");

    const result = await db.query(
      "SELECT * from refreshtokens where userid = $1 AND usertype = $2",
      [decode.userid, decode.userType],
    );
    // console.log(result);
    if (result.rowCount === 0 || result.rows[0].token !== refreshToken) {
      return res
        .clearCookie("token", {
          httpOnly: cookieOptions.httpOnly,
          secure: cookieOptions.secure,
          path: cookieOptions.path,
          sameSite: cookieOptions.sameSite,
        })
        .error(401, "you have been logout someone login in other device");
    }
    req.user = decode;
    next();
  } catch (error) {
    console.log("error comes from authorization", error);
    return res.error(401, "invalid token or token is expired");
  }
}

export default auth;

export const allowRole = (...role) => {
  return (req, res, next) => {
    if (!role.includes(req.user.userType)) {
      return res.error(403, "u do not have this permission for this");
    }
    next();
  };
};
