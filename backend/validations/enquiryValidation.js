import { ENQUIRY_STATUSES } from '../models/Enquiry.js';
import { emailField, nameField, phoneField } from './common.js';

export const createEnquirySchema = {
  customerName: nameField(),
  phone: phoneField(),
  email: emailField({ required: false }),
  subject: {
    type: 'string',
    trim: true,
    maxLength: 150,
    default: 'Celebration Enquiry',
  },
  message: {
    type: 'string',
    required: true,
    trim: true,
    minLength: 5,
    maxLength: 5000,
  },
};

export const updateEnquirySchema = {
  status: {
    type: 'string',
    enum: ENQUIRY_STATUSES,
  },
  adminNotes: {
    type: 'string',
    trim: true,
    maxLength: 2000,
  },
};

export const updateEnquiryStatusSchema = {
  status: {
    type: 'string',
    required: true,
    enum: ENQUIRY_STATUSES,
  },
  adminNotes: {
    type: 'string',
    trim: true,
    maxLength: 2000,
  },
};
