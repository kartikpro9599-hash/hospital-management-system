import { Queue } from "bullmq";
import redis from "../config/db.redis.js";

export const emailVerificationAlertQueue = new Queue("email_verification_otp", {
  connection: redis,
  defaultJobOptions: {
    attempts: 2,
    backoff: {
      type: "exponential",
      delay: 2000,
    },
    removeOnComplete: true,
    removeOnFail: true,
  },
});

export const appointmentAlertQueue = new Queue("appointment_creation_alert", {
  connection: redis,
  defaultJobOptions: {
    attempts: 2,
    backoff: {
      type: "exponential",
      delay: 2000,
    },
    removeOnComplete: true,
    removeOnFail: true,
  },
});
appointmentAlertQueue.on("error", (err) => {
  console.error("error comes in queue.js appointmentAlert : ", err);
});

export const appointmentOtpQueue = new Queue("appointment_otp", {
  connection: redis,
  defaultJobOptions: {
    attempts: 3,
    backoff: {
      type: "exponential",
      delay: 2000,
    },
    //dont want to persist job after complete or failed because i use cloud 30mb cache only dont want to full that
    removeOnComplete: true,
    removeOnFail: true,
  },
});
appointmentOtpQueue.on("error", (err) => {
  console.log("error comes in queue.js appointmentOtp : ", err);
});
