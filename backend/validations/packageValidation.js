export const createPackageSchema = {
  name: {
    type: 'string',
    required: true,
    trim: true,
    minLength: 2,
    maxLength: 100,
  },
  description: {
    type: 'string',
    trim: true,
    maxLength: 2000,
    default: '',
  },
  price: {
    type: 'number',
    required: true,
    min: 0,
  },
  originalPrice: {
    type: 'number',
    min: 0,
  },
  durationMinutes: {
    type: 'number',
    required: true,
    integer: true,
    min: 15,
    max: 1440,
  },
  durationLabel: {
    type: 'string',
    trim: true,
    maxLength: 50,
    default: '',
  },
  variants: {
    type: 'array',
    maxItems: 20,
    itemSchema: {
      id: {
        type: 'string',
        required: true,
        trim: true,
        lowercase: true,
        pattern: /^[a-z0-9-]+$/,
        patternMessage: 'Use lowercase letters, numbers and dashes only',
        minLength: 1,
        maxLength: 60,
      },
      label: {
        type: 'string',
        required: true,
        trim: true,
        minLength: 1,
        maxLength: 120,
      },
      price: {
        type: 'number',
        required: true,
        min: 0,
      },
      originalPrice: {
        type: 'number',
        min: 0,
      },
      description: {
        type: 'string',
        trim: true,
        maxLength: 300,
        default: '',
      },
    },
    default: [],
  },
  minGuests: {
    type: 'number',
    integer: true,
    min: 1,
    max: 1000,
    default: 1,
  },
  maxGuests: {
    type: 'number',
    required: true,
    integer: true,
    min: 1,
    max: 1000,
  },
  features: {
    type: 'array',
    itemType: 'string',
    itemMaxLength: 200,
    filterEmptyItems: true,
    maxItems: 50,
    default: [],
  },
  isActive: {
    type: 'boolean',
    default: true,
  },
  image: {
    type: 'string',
    trim: true,
    maxLength: 2000,
    default: '',
  },
  imagePublicId: {
    type: 'string',
    trim: true,
    maxLength: 300,
    default: '',
  },
};

export const updatePackageSchema = {
  ...createPackageSchema,
};
