import { z } from "zod";

export const checkOtp = z.object({
  otp: z
    .string()
    .trim()
    .regex(/^[0-9]{6}$/, { message: "invalid otp" }),
});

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
        const maxDate = new Date(today);
        maxDate.setDate(today.getDate() + 60);

        // Date must be between today and next 60 days
        return appointmentDate >= today && appointmentDate <= maxDate;
      },
      {
        message: "you can book in today or future (max 60 days)",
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
    .int({ message: "Appointment time must be an integer" })
    .min(1, { message: "Invalid time ID" }),
});

// .extend method seen on yt on thapa yt
export const bookAppointmentForDepartmentValidate =
  bookAppointmentForServiceValidate.extend({
    doctorId: z.coerce
      .number()
      .int({ message: "Doctor ID must be an integer" })
      .min(1, { message: "Invalid doctor ID" }),
  });

export const verifyOtpForDoctorValidate = checkOtp.extend({
  appointmentId: z.coerce
    .number()
    .int()
    .min(1, { message: "invalid appointment id" }),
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

// ask claude for give me a escape html reusable code
const HTML_ENTITIES = {
  "&": "&amp;",
  "<": "&lt;",
  ">": "&gt;",
  '"': "&quot;",
  "'": "&#39;",
};
const HTML_ESCAPE_REGEX = /[&<>"']/g;
function escapeHtmlString(value) {
  return value.replace(HTML_ESCAPE_REGEX, (char) => HTML_ENTITIES[char]);
}
export const escapeHtml = (value) => {
  const ancestors = new WeakSet();

  function escape(current) {
    if (current == null) return "";
    if (typeof current === "string") {
      return escapeHtmlString(current);
    }
    if (
      typeof current === "number" ||
      typeof current === "boolean" ||
      typeof current === "bigint"
    ) {
      return String(current);
    }
    if (current instanceof Date) {
      return Number.isNaN(current.getTime()) ? "" : current.toISOString();
    }
    if (typeof current !== "object") {
      throw new TypeError("Unsupported value type");
    }
    if (ancestors.has(current)) {
      throw new TypeError("Circular reference detected");
    }
    ancestors.add(current);
    try {
      const prototype = Object.getPrototypeOf(current);
      if (prototype !== Object.prototype && prototype !== null) {
        throw new TypeError("Unsupported object type");
      }
      const result = Object.create(null);
      if (
        Object.getOwnPropertySymbols(current).some(
          (symbol) =>
            Object.getOwnPropertyDescriptor(current, symbol)?.enumerable,
        )
      ) {
        throw new TypeError("Symbol properties are not supported");
      }
      for (const key of Object.keys(current)) {
        const descriptor = Object.getOwnPropertyDescriptor(current, key);
        if (!descriptor || !("value" in descriptor)) {
          throw new TypeError("Object accessor properties are not supported");
        }
        result[key] = escape(descriptor.value);
      }
      return result;
    } finally {
      ancestors.delete(current);
    }
  }
  return escape(value);
};
