/* i got some pain every time i have to write http response from full 
so i decide to centralised it to do not write it again and again to find this i got this on google 
*/

export const responseMiddleware = (req, res, next) => {
  const sendResponse = (httpStatusCode, message, data, success) => {
    return res.status(httpStatusCode).json({
      success,
      message,
      ...(data !== undefined && { data }),
    });
  };

  res.success = (httpStatusCode = 200, message = "Successfully done", data) => {
    if (typeof httpStatusCode === "string") {
      data = message;
      message = httpStatusCode;
      httpStatusCode = 200;
    }

    return sendResponse(httpStatusCode, message, data, true);
  };

  res.error = (httpStatusCode = 400, message = "Invalid request", data) => {
    if (typeof httpStatusCode === "string") {
      data = message;
      message = httpStatusCode;
      httpStatusCode = 400;
    }

    return sendResponse(httpStatusCode, message, data, false);
  };

  res.serverError = (httpStatusCode = 500, message = "Internal server error", data) => {
    if (typeof httpStatusCode === "string") {
      data = message;
      message = httpStatusCode;
      httpStatusCode = 500;
    }

    return sendResponse(httpStatusCode, message, data, false);
  };

  next();
};
