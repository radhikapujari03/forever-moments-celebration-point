import { patterns } from '../middleware/validate.js';

export const availabilityCheckSchema = {
  date: {
    type: 'date',
    required: true,
  },
  startTime: {
    type: 'string',
    required: true,
    trim: true,
    pattern: patterns.time24h,
    patternMessage: 'Must use HH:MM (24-hour) format',
  },
  endTime: {
    type: 'string',
    trim: true,
    pattern: patterns.time24h,
    patternMessage: 'Must use HH:MM (24-hour) format',
  },
  packageId: {
    type: 'objectId',
  },
  numberOfGuests: {
    type: 'number',
    integer: true,
    min: 1,
    max: 1000,
  },
};
