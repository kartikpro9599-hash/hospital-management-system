import dotenv from "dotenv";
import { Worker } from "bullmq";
import IORedis from "ioredis";
import transporter from "../config/transporter.js";
import { appointmentOtpAlert } from "../utils/template.js";

dotenv.config();
const workerConnection = new IORedis(process.env.REDIS_URL, {
  maxRetriesPerRequest: null,
});

workerConnection.on("error", (err) => {
  console.error("error comes from sendAppointmentOtp.js : ", err);
});

const sendAppointmentOtpWorker = new Worker(
  "appointment_otp",
  async (jobDetails) => {
    try {
      const { userEmail, bodyMessage } = jobDetails.data;
      const getHtmlset = appointmentOtpAlert(bodyMessage);
      const message = {
        from: `Hospital ${process.env.GOOGLE_EMAIL}`,
        to: userEmail,
        subject: `Appointment OTP for - ${bodyMessage.appointment_id}`,
        text: `APPOINTMENT OTP`,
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

sendAppointmentOtpWorker.on("failed", (job, err) => {
  console.error(
    "error comes from worker sendAppointmentOtp email sending failed : ",
    job?.id,
    err.message,
  );
});

sendAppointmentOtpWorker.on("error", (err) => {
  console.error(
    "error comes from worker sendAppointmentOtp unexpected error : ",
    err,
  );
});

export default sendAppointmentOtpWorker;
