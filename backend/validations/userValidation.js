import { ROLES } from '../models/User.js';
import { emailField, nameField, passwordField, phoneField } from './common.js';

export const createUserSchema = {
  fullName: nameField(),
  email: emailField(),
  phone: phoneField({ required: false }),
  password: passwordField(),
  role: {
    type: 'string',
    enum: ROLES,
    default: 'customer',
  },
};

export const updateUserSchema = {
  fullName: nameField(),
  email: emailField(),
  phone: phoneField({ required: false }),
  password: passwordField({ required: false }),
  role: {
    type: 'string',
    enum: ROLES,
  },
};
