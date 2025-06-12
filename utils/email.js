const nodemailer = require('nodemailer');

const transporter = nodemailer.createTransport({
  service: "Gmail",
  host: process.env.EMAIL_HOST,
    port: process.env.EMAIL_PORT,
  secure: true,

  auth: {
    user: process.env.EMAIL_USER,
    pass: process.env.EMAIL_PASS,
  },
});


const htmlEmailTemplate = (otp, name = "User") => `
<!DOCTYPE html>
<html lang="en" style="margin:0;padding:0;">
<head>
  <meta charset="UTF-8" />
  <meta name="viewport" content="width=device-width, initial-scale=1.0"/>
  <title>Kafui's Collection Verification</title>
</head>
<body style="margin:0;padding:0;background:#f7f9fb;font-family:'Segoe UI',sans-serif;">
  <table align="center" width="100%" cellpadding="0" cellspacing="0" style="max-width:600px;background:#ffffff;border-radius:8px;overflow:hidden;box-shadow:0 2px 5px rgba(0,0,0,0.1);">
    <tr style="background:#1c1c1c;">
      <td align="center" style="padding:30px;">
        <img src="https://images.unsplash.com/photo-1558769132-cb1aea458c5e?w=600&auto=format&fit=crop&q=60&ixlib=rb-4.1.0&ixid=M3wxMjA3fDB8MHxzZWFyY2h8NHx8ZmFzaGlvbiUyMGNvbGxlY3Rpb258ZW58MHx8MHx8fDA%3D" alt="Kafui's Collection" style="height:60px;" />
      </td>
    </tr>
    <tr>
      <td style="padding:30px;">
        <h2 style="color:#222;">Hello ${name},</h2>
        <p style="font-size:16px; color:#444;">
          Welcome to <strong>Kafui's Collection</strong>! Use the OTP code below to verify your account:
        </p>
        <div style="font-size:28px;font-weight:bold;text-align:center;letter-spacing:4px;padding:20px 0;color:#1c1c1c;">
          ${otp}
        </div>
        <p style="font-size:14px; color:#888;">
          This OTP expires in 10 minutes. If you didn’t request this, please ignore this email.
        </p>
        <p style="font-size:14px; color:#555;">
          Need help? Chat with us on WhatsApp:<br/>
          <strong>+233 53 955 2416</strong>
        </p>
        <div style="text-align:center; padding:10px 0;">
          <a href="https://www.tiktok.com/@kafui_collection_gh" style="margin:0 8px;">
            <img src="https://cdn-icons-png.flaticon.com/24/3046/3046121.png" alt="TikTok" style="vertical-align:middle;" />
          </a>
          <a href="https://www.instagram.com/kafuis_collection_gh/" style="margin:0 8px;">
            <img src="https://cdn-icons-png.flaticon.com/24/2111/2111463.png" alt="Instagram" style="vertical-align:middle;" />
          </a>
          <a href="https://wa.me/233539552416" style="margin:0 8px;">
            <img src="https://cdn-icons-png.flaticon.com/24/733/733585.png" alt="WhatsApp" style="vertical-align:middle;" />
          </a>
        </div>
      </td>
    </tr>
    <tr style="background:#f1f1f1;">
      <td style="text-align:center;padding:20px;font-size:12px;color:#777;">
        &copy; ${new Date().getFullYear()} Kafui's Collection – All rights reserved<br/>
        Accra, Ghana
      </td>
    </tr>
  </table>
</body>
</html>
`;


const sendOTP = async (email, otp, name) => {
  try {
    await transporter.sendMail({
      from: `"Kafui's Collection" <${process.env.EMAIL_USER}>`,
      to: email,
      subject: "Your Kafui's Collection OTP Code",
      html: htmlEmailTemplate(otp, name),
    });
    console.log(`✅ OTP sent to ${email}`);
  } catch (error) {
    console.error(`❌ Error sending OTP to ${email}:`, error);
  }
};

module.exports = { sendOTP };
