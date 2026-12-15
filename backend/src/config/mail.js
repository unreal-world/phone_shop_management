const nodemailer = require('nodemailer');

const isPlaceholder = (val) =>
  !val ||
  !val.trim() ||
  val.includes('your_login') ||
  val.includes('your_smtp_key') ||
  val.includes('your_verified_email') ||
  val.includes('your_brevo_api_key');

const getMailConfig = () => {
  let host = (process.env.MAIL_HOST || 'smtp-relay.brevo.com').trim();
  const port = Number((process.env.MAIL_PORT || '587').trim()) || 587;
  const user = (process.env.MAIL_USERNAME || process.env.MAIL_USER || '').trim();
  const pass = (process.env.MAIL_PASSWORD || process.env.MAIL_PASS || '').trim();

  const rawBrevoKey = (process.env.BREVO_API_KEY || '').trim();
  const brevoApiKey = !isPlaceholder(rawBrevoKey)
    ? rawBrevoKey
    : pass.startsWith('xkeysib-')
      ? pass
      : '';

  // Tự động nhận diện Gmail App Password nếu MAIL_HOST vẫn đang để mặc định smtp-relay.brevo.com
  if (
    host === 'smtp-relay.brevo.com' &&
    user.toLowerCase().endsWith('@gmail.com') &&
    pass &&
    !pass.startsWith('xsmtpsib-') &&
    !pass.startsWith('xkeysib-')
  ) {
    host = 'smtp.gmail.com';
  }

  const rawFrom = (process.env.MAIL_FROM || '').trim();
  const from = !isPlaceholder(rawFrom)
    ? rawFrom
    : !isPlaceholder(user)
      ? user
      : 'unrealworld2002@gmail.com';

  return { host, port, user, pass, brevoApiKey, from };
};

const createTransporter = () => {
  const { host, port, user, pass } = getMailConfig();
  return nodemailer.createTransport({
    host,
    port,
    secure: port === 465,
    connectionTimeout: 10000,
    greetingTimeout: 10000,
    socketTimeout: 10000,
    tls: {
      rejectUnauthorized: false,
    },
    auth: {
      user,
      pass,
    },
  });
};

module.exports = {
  createTransporter,
  getMailConfig,
  getMailFrom: () => getMailConfig().from,
  isPlaceholder,
};
