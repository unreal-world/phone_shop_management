const { createTransporter, getMailFrom } = require('../config/mail');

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

  const mailUser = process.env.MAIL_USER;
  const mailPass = process.env.MAIL_PASS;
  const isConfigured =
    mailUser &&
    mailPass &&
    !mailUser.includes('your_login') &&
    !mailPass.includes('your_smtp_key');

  if (!isConfigured) {
    console.log(`[MAIL DEV] SMTP chưa cấu hình. Link đặt lại mật khẩu cho ${user.email}: ${resetUrl}`);
    return false;
  }

  try {
    const transporter = createTransporter();
    await transporter.sendMail({
      from: getMailFrom(),
      to: user.email,
      subject,
      html: htmlContent,
    });
    console.log(`[MAIL] Đã gửi email đặt lại mật khẩu đến: ${user.email}`);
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
