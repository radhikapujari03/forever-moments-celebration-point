import { ADD_ON_PRICING_TYPES } from '../models/AddOn.js';

const keyField = {
  type: 'string',
  trim: true,
  lowercase: true,
  pattern: /^[a-z0-9-]+$/,
  patternMessage: 'Use lowercase letters, numbers and dashes only',
  minLength: 2,
  maxLength: 60,
};

export const createAddOnSchema = {
  key: { ...keyField, required: true },
  name: {
    type: 'string',
    required: true,
    trim: true,
    minLength: 2,
    maxLength: 120,
  },
  description: {
    type: 'string',
    trim: true,
    maxLength: 500,
    default: '',
  },
  price: {
    type: 'number',
    min: 0,
    default: 0,
  },
  pricingType: {
    type: 'string',
    enum: ADD_ON_PRICING_TYPES,
    default: 'fixed',
  },
  includedPackageNames: {
    type: 'array',
    itemType: 'string',
    itemMaxLength: 100,
    filterEmptyItems: true,
    maxItems: 20,
    default: [],
  },
  isActive: {
    type: 'boolean',
    default: true,
  },
  sortOrder: {
    type: 'number',
    integer: true,
    min: 0,
    max: 10000,
    default: 0,
  },
};

export const updateAddOnSchema = { ...createAddOnSchema };
