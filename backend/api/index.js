import express from "express";

import findMe from "./me.js";
import loginRoute from "./auth/login.js";
import createAccountRoute from "./auth/createAccount.js";
import logoutRoute from "./logout.js";
import newTokensRoute from "./newTokens.js";
import appointmentBookRoute from "./appointmentBook.js";
import findAppointmentRoute from "./findAppointment.js";

const apiRoutes = express.Router();

apiRoutes.use(loginRoute);
apiRoutes.use(createAccountRoute);
apiRoutes.use(findMe);
apiRoutes.use(logoutRoute);
apiRoutes.use(newTokensRoute);
apiRoutes.use(appointmentBookRoute);
apiRoutes.use(findAppointmentRoute);

export default apiRoutes;
