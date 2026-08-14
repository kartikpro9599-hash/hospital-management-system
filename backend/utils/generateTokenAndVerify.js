import jwt from "jsonwebtoken";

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

export {
  generateRefreshToken,
  generateAccessToken,
  verifyRefreshToken,
  verifyAccessToken,
};
