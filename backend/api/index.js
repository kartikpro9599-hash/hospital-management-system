import { Router } from "express";

import findMe from "./me.js";
import loginRoute from "./auth/login.js";
import createAccountRoute from "./auth/createAccount.js";
import logoutRoute from "./logout.js";
import newTokensRoute from "./newTokens.js";
import appointmentBookRoute from "./appointmentBook.js";
import findAppointmentRoute from "./findAppointment.js";
import verifyOtpRoute from "./verifyOtp.js";
import cancelAppointmentRoute from "./cancelAppointment.js";
import findMyDoctorRoute from "./findDoctor.js";
import findDepartmentRoute from "./findDepartment.js";
import transferAppointmentRoute from "./transferAppointment.js";

const apiRoutes = Router();

apiRoutes.use(loginRoute);
apiRoutes.use(createAccountRoute);
apiRoutes.use(findMe);
apiRoutes.use(logoutRoute);
apiRoutes.use(newTokensRoute);
apiRoutes.use(appointmentBookRoute);
apiRoutes.use(findAppointmentRoute);
apiRoutes.use(verifyOtpRoute);
apiRoutes.use(cancelAppointmentRoute);
apiRoutes.use(findMyDoctorRoute);
apiRoutes.use(findDepartmentRoute);
apiRoutes.use(transferAppointmentRoute);

export default apiRoutes;
