import { z } from "zod";

const appointmentDate = z.object({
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
});

// appointment book by admin check phone no
export const checkPhoneNumber = z.object({
  phoneNo: z
    .string()
    .trim()
    .regex(/^[6-9][0-9]{9}$/, {
      message: "Invalid phone number",
    }),
});

export const bookAppointmentForServiceValidate = z.object({
  deptId: z.coerce
    .number()
    .int({ message: "Department ID must be an integer" })
    .min(1, { message: "Invalid department ID" }),

  appointmentDate: appointmentDate.shape.appointmentDate,
  appointmentTime: z.coerce
    .number()
    .int({ message: "Appointment ID must be an integer" })
    .min(1, { message: "Invalid appointment ID" }),
});

// .extend method seen on yt on thapa yt
export const bookAppointmentForDepartmentValidate =
  bookAppointmentForServiceValidate.extend({
    doctorId: z.coerce
      .number()
      .int({ message: "Doctor ID must be an integer" })
      .min(1, { message: "Invalid doctor ID" }),
  });

export const verifyOtpForDoctorValidate = z.object({
  appointmentId: z.coerce
    .number()
    .int()
    .min(1, { message: "invalid appointment id" }),
  otp: z.string().trim().regex(/^[0-9]{6}$/, { message: "invalid otp" }),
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
  newAppointmentDate,
  newAppointmentTime,
}
*/
export const transferAppointmentValidate = verifyOtpForDoctorValidate.extend({
  newDoctorId: bookAppointmentForDepartmentValidate.shape.doctorId,
  newDeptId: bookAppointmentForDepartmentValidate.shape.doctorId,
  newAppointmentDate: appointmentDate.shape.appointmentDate,
  newAppointmentTime: bookAppointmentForServiceValidate.shape.appointmentTime,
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

export const createAccountByAdminValidate = z.object({
  fName: z
    .string()
    .trim()
    .min(2, { message: "please enter the correct name" })
    .max(20, { message: "First name is too long" })
    .regex(/^[A-Za-z]+$/, { message: "Name can only contain letters" }),

  lName: z
    .string()
    .trim()
    .min(2, { message: "please enter the correct last name" })
    .max(20, { message: "last name is too long" })
    .regex(/^[A-Za-z]+$/, { message: "Name can only contain letters" }),

  age: z
    .number({ message: "enter the correct age" })
    .int({ message: "age must be a number" })
    .min(1, { message: "please enter the currect age" })
    .max(150, { message: "your are too old for registratiom" }), //i dont know what msg should i pass so i make this msg funny

  gender: z.enum(["male", "female", "transgender"], {
    message: "please choose your gender",
  }),

  phoneNo: checkPhoneNumber.shape.phoneNo,

  email: z.email({ message: "please enter the correct email" }),
});
