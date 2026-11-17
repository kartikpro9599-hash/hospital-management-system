import express from "express";
import cors from "cors";
import cookieParser from "cookie-parser";
import apiRoutes from "./api/index.js";
import {
  responseMiddleware,
  globalErrorAndResponse,
} from "./middleware/successAndError.js";
import helmet from "helmet";

const app = express();

const allowedOrigins = ["http://localhost:5173"];
app.use(responseMiddleware);

app.use(
  cors({
    credentials: true,
    origin: (origin, callback) => {
      if (!origin || allowedOrigins.includes(origin)) {
        callback(null, true);
      } else {
        callback(new Error("Blocked by CORS"));
      }
    },
  }),
);

app.use(cookieParser());
if (process.env.IS_PRODUCTION === "production") {
  app.use(helmet());
} else {
  app.use(
    helmet({
      strictTransportSecurity: false,
    }),
  );
}

app.use(express.urlencoded({ extended: true }));
app.use(express.json({ limit: "16kb" }));
app.use("/api", apiRoutes);

app.use(globalErrorAndResponse);
export { app };
