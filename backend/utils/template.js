import { escapeHtml } from "./validations.js";

/*i ask chatgpt for make a template using my data for email confirmartion html code */
export const appointmentAlert = (data) => {
  const bodyMessage = escapeHtml(data);
  const {
    bookedId,
    status,
    bookedDate,
    bookedDepartment,
    bookedSlot,
    bookedDoctor,
  } = bodyMessage;

  return `
    <!DOCTYPE html>
    <html>
    <head>
      <meta charset="UTF-8" />
      <meta name="viewport" content="width=device-width, initial-scale=1.0" />
      <title>Appointment Confirmation</title>
    </head>

    <body style="margin:0; padding:20px; background-color:#f4f6f9; font-family:Arial,sans-serif;">

      <div style="max-width:600px; margin:0 auto; background:#ffffff; border-radius:10px; overflow:hidden;">

        <div style="background:#2563eb; padding:25px; text-align:center; color:#ffffff;">
          <h2 style="margin:0;">Appointment Confirmed!</h2>
          <p style="margin:10px 0 0;">
            Your appointment has been successfully created.
          </p>
        </div>

        <div style="padding:30px; color:#333333;">

          <p>Dear <strong>${bodyMessage.userFullName || "Patient"}</strong>,</p>

          <p>
            Your appointment has been successfully booked.
            Below are your appointment details:
          </p>

          <h3 style="color:#2563eb; border-bottom:1px solid #eeeeee; padding-bottom:10px;">
            Appointment Details
          </h3>

          <table style="width:100%; border-collapse:collapse;">

            <tr>
              <td style="padding:10px; background:#f8fafc;">Appointment ID</td>
              <td style="padding:10px;"><strong>${bookedId || "N/A"}</strong></td>
            </tr>

            <tr>
              <td style="padding:10px; background:#f8fafc;">Appointment Date</td>
              <td style="padding:10px;">${bookedDate || "N/A"}</td>
            </tr>

            <tr>
              <td style="padding:10px; background:#f8fafc;">Starting Time</td>
              <td style="padding:10px;">${bookedSlot?.startingTime || "N/A"}</td>
            </tr>

            <tr>
              <td style="padding:10px; background:#f8fafc;">Ending Time</td>
              <td style="padding:10px;">${bookedSlot?.endingTime || "N/A"}</td>
            </tr>

            <tr>
              <td style="padding:10px; background:#f8fafc;">Department</td>
              <td style="padding:10px;">${bookedDepartment?.deptName || "N/A"}</td>
            </tr>

            <tr>
              <td style="padding:10px; background:#f8fafc;">Department Type</td>
              <td style="padding:10px;">${bookedDepartment?.deptType || "N/A"}</td>
            </tr>

            <tr>
              <td style="padding:10px; background:#f8fafc;">Doctor Name</td>
              <td style="padding:10px;"><strong>${bookedDoctor?.doctorName || "N/A"}</strong></td>
            </tr>

            <tr>
              <td style="padding:10px; background:#f8fafc;">Doctor ID</td>
              <td style="padding:10px;">${bookedDoctor?.doctorId || "N/A"}</td>
            </tr>

            <tr>
              <td style="padding:10px; background:#f8fafc;">Doctor Experience</td>
              <td style="padding:10px;">${bookedDoctor?.doctorExperience ?? "N/A"} years</td>
            </tr>

          </table>

          <p style="margin-top:20px;">
            <strong>Status:</strong>
            <span style="color:#16a34a; font-weight:bold;">
              ${status || "Confirmed"}
            </span>
          </p>

          <p>
            Please ensure you arrive on time for your scheduled appointment.
            If you need to reschedule or cancel your appointment,
            please contact our support team.
          </p>

          <p>Thank you for choosing <strong>${bodyMessage.companyName || "Our Hospital"}</strong>.</p>

          <p style="margin-top:25px;">
            Best Regards,<br />
            <strong>Our Hospital</strong>
          </p>

        </div>

        <div style="background:#f1f5f9; padding:15px; text-align:center; color:#64748b; font-size:12px;">
          This is an automated email notification. Please do not reply directly.
        </div>

      </div>

    </body>
    </html>
  `;
};

export const appointmentOtpAlert = (data) => {
  const bodyMessage = escapeHtml(data);
  const { appointment_id, otp } = bodyMessage;
  return `
<!DOCTYPE html>
<html>
<head>
  <meta charset="UTF-8" />
  <meta name="viewport" content="width=device-width, initial-scale=1.0" />
  <title>Appointment OTP Verification</title>
</head>

<body style="margin:0; padding:20px; background-color:#f4f6f9; font-family:Arial,sans-serif;">

  <div style="max-width:600px; margin:0 auto; background:#ffffff; border-radius:10px; overflow:hidden;">

    <div style="background:#2563eb; padding:25px; text-align:center; color:#ffffff;">
      <h2 style="margin:0;">Appointment OTP Verification</h2>
      <p style="margin:10px 0 0;">
        Your OTP has been generated successfully.
      </p>
    </div>

    <div style="padding:30px; color:#333333;">

      <p>Dear <strong>${bodyMessage.userFullName || "Patient"}</strong>,</p>

      <p>
        Please use the following OTP to verify your appointment.
      </p>

      <h3 style="color:#2563eb; border-bottom:1px solid #eeeeee; padding-bottom:10px;">
        Appointment Details
      </h3>

      <table style="width:100%; border-collapse:collapse;">

        <tr>
          <td style="padding:10px; background:#f8fafc;">Appointment ID</td>
          <td style="padding:10px;">
            <strong>${appointment_id || "N/A"}</strong>
          </td>
        </tr>

        <tr>
          <td style="padding:10px; background:#f8fafc;">Your OTP</td>
          <td style="padding:10px;">
            <strong style="color:#2563eb; font-size:24px; letter-spacing:4px;">
              ${otp || "N/A"}
            </strong>
          </td>
        </tr>

      </table>

      <p style="margin-top:20px;">
        <strong>Validity:</strong>
        <span style="color:#16a34a; font-weight:bold;">
          10 Minutes
        </span>
      </p>

      <p>
        Please do not share this OTP with anyone.
        This OTP is valid for 10 minutes only.
      </p>

      <p>
        Thank you for choosing
        <strong>${bodyMessage.companyName || "Our Hospital"}</strong>.
      </p>

      <p style="margin-top:25px;">
        Best Regards,<br />
        <strong>Our Hospital</strong>
      </p>

    </div>

    <div style="background:#f1f5f9; padding:15px; text-align:center; color:#64748b; font-size:12px;">
      This is an automated email notification. Please do not reply directly.
    </div>

  </div>

</body>
</html>
`;
};

export const emailVerificationOtp = (data) => {
  const bodyMessage = escapeHtml(data);
  return `
  
<!DOCTYPE html>
<html>
<head>
  <meta charset="UTF-8" />
  <meta name="viewport" content="width=device-width, initial-scale=1.0" />
  <title>Email Verification OTP</title>
</head>

<body style="margin:0; padding:20px; background-color:#f4f6f9; font-family:Arial,sans-serif;">

  <div style="max-width:600px; margin:0 auto; background:#ffffff; border-radius:10px; overflow:hidden;">

    <!-- Header -->
    <div style="background:#2563eb; padding:25px; text-align:center; color:#ffffff;">
      <h2 style="margin:0;">Email Verification</h2>
      <p style="margin:10px 0 0;">
        Your registration OTP has been generated successfully.
      </p>
    </div>

    <!-- Email Body -->
    <div style="padding:30px; color:#333333;">

      <p>Dear <strong>${bodyMessage.userFullName || "User"}</strong>,</p>

      <p>
        Thank you for registering with us!
        Please use the following OTP to verify your email address
        and complete your registration.
      </p>

      <h3 style="color:#2563eb; border-bottom:1px solid #eeeeee; padding-bottom:10px;">
        Verification Details
      </h3>

      <table style="width:100%; border-collapse:collapse;">

        <tr>
          <td style="padding:10px; background:#f8fafc;">
            Email Address
          </td>
          <td style="padding:10px;">
            <strong>${bodyMessage.email || "N/A"}</strong>
          </td>
        </tr>
        <tr>
          <td style="padding:10px; background:#f8fafc;">
            Verification OTP
          </td>
          <td style="padding:10px;">
            <strong style="color:#2563eb; font-size:24px; letter-spacing:4px;">
              ${bodyMessage.otp || "N/A"}
            </strong>
          </td>
        </tr>
      </table>
      <p style="margin-top:20px;">
        <strong>Validity:</strong>
        <span style="color:#16a34a; font-weight:bold;">
          10 Minutes
        </span>
      </p>
      <p>
        Please do not share this OTP with anyone.
        This OTP is valid for 10 minutes only.
      </p>
      <p>
        If you did not request this verification,
        please ignore this email.
      </p>
      <p>
        Thank you for choosing
        <strong>Our Hospital</strong>.
      </p>
      <p style="margin-top:25px;">
        Best Regards,<br />
        <strong>Our Hospital Team</strong>
      </p>
    </div>
    <div style="background:#f1f5f9; padding:15px; text-align:center; color:#64748b; font-size:12px;">
      This is an automated email notification. Please do not reply directly.
    </div>
  </div>
</body>
</html>
`;
};
