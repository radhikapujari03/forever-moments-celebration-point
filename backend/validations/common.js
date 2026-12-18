export const nameField = (overrides = {}) => ({
  type: 'string',
  required: true,
  trim: true,
  minLength: 2,
  maxLength: 100,
  ...overrides,
});

export const emailField = (overrides = {}) => ({
  type: 'string',
  required: true,
  trim: true,
  lowercase: true,
  maxLength: 254,
  email: true,
  ...overrides,
});

export const phoneField = (overrides = {}) => ({
  type: 'string',
  required: true,
  trim: true,
  maxLength: 22,
  phone: true,
  ...overrides,
});

export const passwordField = (overrides = {}) => ({
  type: 'string',
  required: true,
  trim: false,
  minLength: 6,
  maxLength: 72,
  ...overrides,
});
