export const createGallerySchema = {
  imageUrl: {
    type: 'string',
    required: true,
    trim: true,
    minLength: 1,
    maxLength: 2000,
  },
  cloudinaryPublicId: {
    type: 'string',
    trim: true,
    maxLength: 300,
    default: '',
  },
  title: {
    type: 'string',
    required: true,
    trim: true,
    minLength: 1,
    maxLength: 120,
  },
  category: {
    type: 'string',
    required: true,
    trim: true,
    minLength: 1,
    maxLength: 60,
  },
  description: {
    type: 'string',
    trim: true,
    maxLength: 1000,
    default: '',
  },
  isActive: {
    type: 'boolean',
    default: true,
  },
};

export const updateGallerySchema = {
  ...createGallerySchema,
};

export const uploadGalleryImageSchema = {
  dataUrl: {
    type: 'string',
    required: true,
    trim: true,
    minLength: 20,
    maxLength: 8000000,
  },
};
