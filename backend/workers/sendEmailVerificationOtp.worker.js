import dotenv from "dotenv";
import { Worker } from "bullmq";
import IORedis from "ioredis";
import transporter from "../config/transporter.js";
import { emailVerificationOtp } from "../utils/template.js";

dotenv.config();
const workerConnection = new IORedis(process.env.REDIS_URL, {
  maxRetriesPerRequest: null,
});

workerConnection.on("error", (err) => {
  console.error("error comes from sendEmailverificationOtp Worker : ", err);
});

const sendEmailVerificationOtpWorker = new Worker(
  "email_verification_otp",
  async (jobDetails) => {
    try {
      const { userEmail, bodyMessage } = jobDetails.data;
      bodyMessage.email = userEmail;
      const getHtmlset = emailVerificationOtp(bodyMessage);
      const message = {
        from: `Hospital ${process.env.GOOGLE_EMAIL}`,
        to: userEmail,
        subject: `Your OTP for Email Verification`,
        text: `Your email verification OTP is ${bodyMessage.otp}. It is valid for 10 minutes. Please do not share it with anyone.`,
        html: getHtmlset,
      };
      await transporter.sendMail(message);
      return {
        success: true,
      };
    } catch (error) {
      console.error("unknown eror:", error.message);
      console.error("error code:", error.code);
      console.error("response:", error.response);
      throw error;
    }
  },
  { connection: workerConnection, concurrency: 5 },
);

sendEmailVerificationOtpWorker.on("failed", (job, err) => {
  console.error(
    "error comes from worker sendEmailVerificationOtp email sending failed : ",
    job?.id,
    err.message,
  );
});

sendEmailVerificationOtpWorker.on("error", (err) => {
  console.error(
    "error comes from worker sendEmailVerificationOtp unexpected error : ",
    err,
  );
});

export default sendEmailVerificationOtpWorker;
