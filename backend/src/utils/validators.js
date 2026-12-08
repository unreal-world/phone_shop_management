const mongoose = require('mongoose');

const EMAIL_REGEX = /^[a-zA-Z0-9._%+-]+@[a-zA-Z0-9.-]+\.[a-zA-Z]{2,}$/;

const isNonEmpty = (value) => {
  return typeof value === 'string' && value.trim().length > 0;
};

const isValidEmail = (email) => {
  return typeof email === 'string' && EMAIL_REGEX.test(email.trim());
};

const isNonNegativeNumber = (value) => {
  const num = Number(value);
  return value !== '' && value !== null && value !== undefined && Number.isFinite(num) && num >= 0;
};

const isPositiveInt = (value) => {
  const num = Number(value);
  return Number.isInteger(num) && num >= 1;
};

const isValidObjectId = (id) => {
  return mongoose.Types.ObjectId.isValid(id);
};

module.exports = {
  isNonEmpty,
  isValidEmail,
  isNonNegativeNumber,
  isPositiveInt,
  isValidObjectId,
};
