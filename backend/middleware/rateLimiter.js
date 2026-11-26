import rateLimit from "express-rate-limit";

export const globalRateLimiter = (rateLimitReq = 100) =>
  rateLimit({
    windowMs: 60 * 60 * 1000,
    limit: rateLimitReq,
    standardHeaders: "draft-8",
    legacyHeaders: false,
    ipv6Subnet: 56,
    message: {
      success: false,
      message: "You have requested too many times please try again later",
    },
    statusCode: 429,
  });

// during testing i see i got early message from this login limiter then i forgot to add this as a function for creating new instance for every route
export const loginLimiter = (rateLimitReq = 5) =>
  rateLimit({
    windowMs: 10 * 60 * 1000,
    limit: rateLimitReq,
    standardHeaders: "draft-8",
    legacyHeaders: false,
    ipv6Subnet: 56,
    message: {
      success: false,
      message: "You have exceed the limit",
    },
    statusCode: 429,
  });
