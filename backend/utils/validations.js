import { trim, z } from "zod";

export const bookAppointmentForServiceValidate = z
  .object({
    deptName: z
      .string()
      .trim()
      .min(1, { message: "Department is not found (mi)" }),
    // ask gpt to give regex for 00:'00' format because table mm is zero
    startingTime: z
      .string()
      .trim()
      .regex(/^([01]\d|2[0-3]):00$/, { message: "did not match slot time" }),

    endingTime: z
      .string()
      .trim()
      .regex(/^([01]\d|2[0-3]):00$/, "Ending time must be in HH:00 format"),

    //ask gpt to make regex for date dd-mm-yyyy
    appointmentDate: z
      .string()
      .trim()
      .regex(
        /^(0[1-9]|[12]\d|3[01])-(0[1-9]|1[0-2])-\d{4}$/,
        "Date must be in DD-MM-YYYY format",
      )
      .refine(
        (date) => {
          // this refine method is to check and validate the getting date is coorected or not if not then error
          const [day, month, year] = date.split("-").map(Number);

          const appointmentDate = new Date(year, month - 1, day);

          // Check that the date actually exists
          if (
            appointmentDate.getFullYear() !== year ||
            appointmentDate.getMonth() !== month - 1 ||
            appointmentDate.getDate() !== day
          ) {
            return false;
          }

          // Today at midnight
          const today = new Date();
          today.setHours(0, 0, 0, 0);

          return appointmentDate >= today;
        },
        {
          message: "you can book in today or future how can u come in past",
        },
      ),
  })
  .refine(
    ({ startingTime, endingTime }) => {
      const [startHour] = startingTime.split(":").map(Number);
      const [endHour] = endingTime.split(":").map(Number);

      return endHour - startHour === 1;
    },
    {
      message: "appointment is only available for 1 hours only",
      path: ["endingTime"],
    },
  );
// .extend method seen on yt on thapa yt
export const bookAppointmentForDepartmentValidate =
  bookAppointmentForServiceValidate.extend({
    doctorId: z
      .number()
      .int({ message: "Doctor ID must be an integer" })
      .min(1, { message: "Invalid doctor ID" }),
  });

export const verifyOtpForDoctorValidate = z.object({
  appointmentId: z.number().int().min(1, { message: "invalid appointment id" }),
  otp: z
    .string()
    .trim()
    .regex(/^[0-9]{6}$/, { message: "invalid appointment otp" }),
});

//.shape method is available in documentation of zode or .pick method to pick or shape existing schema
export const cancelAppointmentValidate = z.object({
  appointmentId: verifyOtpForDoctorValidate.shape.appointmentId,
  doctorId: bookAppointmentForDepartmentValidate.shape.doctorId,
});

/* example for schema remember
transferAppointmentValidate = {
  appointmentId,
  otp,
  newDeptId,
  newDoctorId,
}
*/
export const transferAppointmentValidate = verifyOtpForDoctorValidate.extend({
  newDoctorId: bookAppointmentForDepartmentValidate.shape.doctorId,
  newDeptId: bookAppointmentForDepartmentValidate.shape.doctorId,
});

export const validateID = (id) => {
  const validId = Number(id);
  return Number.isInteger(validId) && validId > 0 ? validId : null;
};

/*nullish coalescing operator   = ?? 
  first time seen in yt shorts
*/
export const whiteListCategory = (category) => {
  const list = {
    service: "service",
    department: "department",
  };
  return list[category] ?? null;
};
