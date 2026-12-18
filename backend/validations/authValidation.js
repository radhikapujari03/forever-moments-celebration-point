import { emailField, nameField, passwordField, phoneField } from './common.js';

export const registerSchema = {
  fullName: nameField(),
  email: emailField(),
  phone: phoneField(),
  password: passwordField(),
};

export const loginSchema = {
  email: emailField(),
  password: passwordField({ minLength: 1 }),
};

export const updateProfileSchema = {
  fullName: nameField(),
  email: emailField(),
  phone: phoneField({ required: false }),
};

export const changePasswordSchema = {
  currentPassword: passwordField({ minLength: 1 }),
  newPassword: passwordField(),
};
