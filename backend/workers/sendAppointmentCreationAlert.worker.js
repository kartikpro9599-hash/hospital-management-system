import dotenv from "dotenv";
import { Worker } from "bullmq";
import IORedis from "ioredis";
import transporter from "../config/transporter.js";
import { appointmentAlert } from "../utils/template.js";

dotenv.config();
const workerConnection = new IORedis(process.env.REDIS_URL, {
  maxRetriesPerRequest: null,
});

workerConnection.on("error", (err) => {
  console.error("error comes from appointmentCreationAlert Worker : ", err);
});

const sendAppointmentCreationAlertWorker = new Worker(
  "appointment_creation_alert",
  async (jobDetails) => {
    try {
      //console.log(jobDetails);
      const { userEmail, bodyMessage } = jobDetails.data;
      const getHtmlset = appointmentAlert(bodyMessage);
      const message = {
        from: `Hospital ${process.env.GOOGLE_EMAIL}`,
        to: userEmail,
        subject: `Appointment Confirmed - ${bodyMessage.bookedId}`,
        text: `APPOINTMENT CREATIONS`,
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

sendAppointmentCreationAlertWorker.on("failed", (job, err) => {
  console.error(
    "error comes from worker sendAppointmentAlert email sending failed : ",
    job?.id,
    err.message,
  );
});

sendAppointmentCreationAlertWorker.on("error", (err) => {
  console.error(
    "error comes from worker sendAppointmentAlert unexpected error : ",
    err,
  );
});

export default sendAppointmentCreationAlertWorker;
