const { createTransporter, getMailConfig, isPlaceholder } = require('../config/mail');

const sendEmailViaBrevoApi = async ({ apiKey, fromEmail, toEmail, subject, htmlContent }) => {
  try {
    console.log(
      `[MAIL] Đang gửi email qua Brevo HTTPS REST API (Port 443) đến: ${toEmail} qua ${fromEmail}`
    );
    const response = await fetch('https://api.brevo.com/v3/smtp/email', {
      method: 'POST',
      headers: {
        accept: 'application/json',
        'api-key': apiKey,
        'content-type': 'application/json',
      },
      body: JSON.stringify({
        sender: {
          name: 'Phone Store',
          email: fromEmail,
        },
        to: [{ email: toEmail }],
        subject,
        htmlContent,
      }),
      signal: AbortSignal.timeout(15000),
    });

    const responseBody = await response.text();
    if (response.status === 200 || response.status === 201) {
      console.log(
        `[MAIL] Đã gửi email thành công qua Brevo REST API đến: ${toEmail} (Response: ${responseBody})`
      );
      return true;
    }

    console.error(`[MAIL] Brevo API trả về status ${response.status}: ${responseBody}`);
    return false;
  } catch (error) {
    console.error(`[MAIL] Lỗi gửi email qua Brevo HTTPS API:`, error.message);
    return false;
  }
};

const sendResetPasswordEmail = async (user, token) => {
  const clientUrl = (process.env.CLIENT_URL || 'http://localhost:5173').trim().replace(/\/+$/, '');
  const resetUrl = `${clientUrl}/reset-password?token=${token}`;
  const subject = '[Phone Store] Đặt lại mật khẩu';
  const htmlContent = `<div style="font-family: Arial, sans-serif; line-height: 1.6; color: #333;">
    <h2 style="color: #007bff;">Phone Store - Yêu cầu đặt lại mật khẩu</h2>
    <p>Xin chào <b>${user.fullName || user.username}</b>,</p>
    <p>Chúng tôi nhận được yêu cầu đặt lại mật khẩu cho tài khoản của bạn.</p>
    <p>Vui lòng nhấn vào nút bên dưới để đặt lại mật khẩu (liên kết có hiệu lực trong <b>15 phút</b>):</p>
    <p style="margin: 20px 0;">
      <a href="${resetUrl}" style="display: inline-block; padding: 12px 24px; font-size: 15px; color: #ffffff; background-color: #007bff; text-decoration: none; border-radius: 6px; font-weight: bold;">Đặt lại mật khẩu</a>
    </p>
    <p>Hoặc bạn có thể sao chép liên kết sau vào trình duyệt:</p>
    <p><a href="${resetUrl}" style="color: #007bff;">${resetUrl}</a></p>
    <hr style="border: none; border-top: 1px solid #eee; margin: 20px 0;">
    <p style="font-size: 13px; color: #777;">Nếu bạn không gửi yêu cầu này, vui lòng bỏ qua email.</p>
    <p>Trân trọng,<br><b>Phone Store Team</b></p>
  </div>`;

  const { user: mailUser, pass: mailPass, brevoApiKey, from: fromEmail } = getMailConfig();

  if (!isPlaceholder(brevoApiKey)) {
    const sentViaApi = await sendEmailViaBrevoApi({
      apiKey: brevoApiKey,
      fromEmail,
      toEmail: user.email,
      subject,
      htmlContent,
    });
    if (sentViaApi) {
      return true;
    }
  }

  const isSmtpConfigured = !isPlaceholder(mailUser) && !isPlaceholder(mailPass);
  if (!isSmtpConfigured) {
    console.log(`[MAIL DEV] SMTP/Brevo chưa cấu hình. Link đặt lại mật khẩu cho ${user.email}: ${resetUrl}`);
    return false;
  }

  try {
    const transporter = createTransporter();
    await transporter.sendMail({
      from: fromEmail,
      to: user.email,
      subject,
      html: htmlContent,
    });
    console.log(`[MAIL] Đã gửi email đặt lại mật khẩu (SMTP) đến: ${user.email}`);
    return true;
  } catch (error) {
    console.error(`[MAIL ERROR] Lỗi gửi email đến ${user.email}:`, error.message);
    console.log(`[MAIL FALLBACK] Link đặt lại mật khẩu: ${resetUrl}`);
    return false;
  }
};

module.exports = {
  sendResetPasswordEmail,
};
