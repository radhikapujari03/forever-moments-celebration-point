import { ALLOWED_MEDIA_FOLDERS } from '../services/mediaService.js';

export const uploadMediaSchema = {
  dataUrl: {
    type: 'string',
    required: true,
    trim: true,
    minLength: 20,
    maxLength: 8000000,
  },
  folder: {
    type: 'string',
    trim: true,
    lowercase: true,
    enum: ALLOWED_MEDIA_FOLDERS,
    default: 'gallery',
  },
};
