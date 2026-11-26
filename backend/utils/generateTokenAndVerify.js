import jwt from "jsonwebtoken";
import crypto, { randomBytes, randomInt } from "node:crypto";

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

const generateAccessToken = (data, expiry = "15m") => {
  try {
    return jwt.sign(data, JWT_SIGN_ACCESS, {
      expiresIn: expiry,
    });
  } catch (error) {
    throw new Error(`access token generation failed : ${error}`);
  }
};

const verifyRefreshToken = (token) => {
  try {
    const decode = jwt.verify(token, JWT_SIGN_REFRESH);
    return decode;
  } catch (error) {
    throw error;
  }
};

const verifyAccessToken = (token) => {
  try {
    const decode = jwt.verify(token, JWT_SIGN_ACCESS);
    return decode;
  } catch (error) {
    throw error;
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
  return randomBytes(32).toString("hex");
};

const generateUserName = () => {
  return randomBytes(30).toString("hex").slice(0, 59);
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
