import { z } from "zod";

export const bookAppointmentForServiceValidate = z
  .object({
    deptName: z
      .string()
      .trim()
      .min(2, { message: "Department is not found (mi)" })
      .max(100, "Department not fount (max)"),
    // ask gpt to give regex for 00:'00' format because table mm is zero
    startingTime: z
      .string()
      .regex(/^([01]\d|2[0-3]):00$/, { message: "did not match slot time" }),

    endingTime: z
      .string()
      .regex(/^([01]\d|2[0-3]):00$/, "Ending time must be in HH:00 format"),

    //ask gpt to make regex for date dd-mm-yyyy
    appointmentDate: z
      .string()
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
      .int("Doctor ID must be an integer")
      .min(1, "Invalid doctor ID"),
  });
