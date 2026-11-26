import { Router } from "express";

import findMe from "./me.js";
import loginRoute from "./auth/login.js";
import createAccountRoute from "./auth/createAccount.js";
import logoutRoute from "./logout.js";
import newTokensRoute from "./newTokens.js";
import appointmentBookRoute from "./appointmentBook.js";
import findAppointmentRoute from "./findAppointment.js";
import cancelAppointmentRoute from "./cancelAppointment.js";
import findMyDoctorRoute from "./findDoctor.js";
import findDepartmentRoute from "./findDepartment.js";
import transferAppointmentRoute from "./transferAppointment.js";
import usernameOrPasswordResetRoute from "./usernameOrPasswordReset.js";
import createNewPatientByAdminRoute from "./createNewPatient.js";
import checkUsernameRoute from "./checkUsername.js";
import completedAppointmentVerificationForDoctor from "./otpVerification/completedAppointmentVerificationForDoctor.js";
import generateAppointmentOtpRoute from "./otpGeneration/generateAppointmentOtp.js";
import generateEmailVerificationRoute from "./otpGeneration/generateEmailVerificationOtp.js";
import completedVerificationForEmail from "./otpVerification/completedVerificationForEmail.js";

const apiRoutes = Router();

apiRoutes.use(loginRoute);
apiRoutes.use(createAccountRoute);
apiRoutes.use(findMe);
apiRoutes.use(logoutRoute);
apiRoutes.use(newTokensRoute);
apiRoutes.use(appointmentBookRoute);
apiRoutes.use(findAppointmentRoute);
apiRoutes.use(completedAppointmentVerificationForDoctor);
apiRoutes.use(cancelAppointmentRoute);
apiRoutes.use(findMyDoctorRoute);
apiRoutes.use(findDepartmentRoute);
apiRoutes.use(transferAppointmentRoute);
apiRoutes.use(usernameOrPasswordResetRoute);
apiRoutes.use(createNewPatientByAdminRoute);
apiRoutes.use(checkUsernameRoute);
apiRoutes.use(generateAppointmentOtpRoute);
apiRoutes.use(generateEmailVerificationRoute);
apiRoutes.use(completedVerificationForEmail);


export default apiRoutes;
