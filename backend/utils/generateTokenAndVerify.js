import jwt from "jsonwebtoken";
import crypto, { randomInt } from "node:crypto";

const JWT_SIGN_ACCESS = process.env.JWTSIGN_ACCESS;
const JWT_SIGN_REFRESH = process.env.JWTSIGN_REFRESH;

const generateRefreshToken = (data) => {
  try {
    return jwt.sign(data, JWT_SIGN_REFRESH, {
      expiresIn: "1h",
    });
  } catch (error) {
    throw new Error(`refresh token generation failed : ${error}`);
  }
};

const generateAccessToken = (data) => {
  try {
    return jwt.sign(data, JWT_SIGN_ACCESS, { expiresIn: "15m" });
  } catch (error) {
    throw new Error(`access token generation failed : ${error}`);
  }
};

const verifyRefreshToken = (token) => {
  try {
    return jwt.verify(token, JWT_SIGN_REFRESH);
  } catch (error) {
    throw new Error(`refresh token verification failed : ${error}`);
  }
};

const verifyAccessToken = (token) => {
  try {
    return jwt.verify(token, JWT_SIGN_ACCESS);
  } catch (error) {
    throw new Error(`accesss token verification failed : ${error}`);
  }
};
const generateOTP = () => {
  return randomInt(0, 1000000).toString().padStart(6, "0");
};

const hashOTP = (otp, otherDetails) => {
  return crypto
    .createHmac("sha256", process.env.OTP_SECRET)
    .update(`${otherDetails}:${otp}`)
    .digest("hex");
};

const generatePassword = () => {
  return crypto.randomBytes(32).toString("hex");
};

const generateUserName = () => {
  return crypto.randomBytes(30).toString("hex").slice(0, 59);
};

export {
  generateRefreshToken,
  generateAccessToken,
  verifyRefreshToken,
  verifyAccessToken,
  generateOTP,
  hashOTP,
  generatePassword,
  generateUserName,
};
