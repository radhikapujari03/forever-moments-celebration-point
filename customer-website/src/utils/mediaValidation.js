export const MAX_IMAGE_SIZE_BYTES = 5 * 1024 * 1024;
export const ALLOWED_IMAGE_TYPES = ['image/jpeg', 'image/png', 'image/webp'];

export function validateImageFile(file) {
  if (!file) return 'Please choose an image file.';
  if (!ALLOWED_IMAGE_TYPES.includes(file.type)) {
    return 'Unsupported file type. Please select a JPEG, PNG, or WebP image.';
  }
  if (file.size <= 0 || file.size > MAX_IMAGE_SIZE_BYTES) {
    return 'Image file size must be under 5 MB.';
  }
  return '';
}

export function readImageFileAsDataUrl(file) {
  const error = validateImageFile(file);
  if (error) {
    return Promise.reject(new Error(error));
  }

  return new Promise((resolve, reject) => {
    const reader = new FileReader();
    reader.onload = () => resolve(reader.result);
    reader.onerror = () => reject(new Error('Could not read the selected image file.'));
    reader.readAsDataURL(file);
  });
}
