
const CLOUDINARY_URL =
  'https://api.cloudinary.com/v1_1/fhhwadav/image/upload';

const UPLOAD_PRESET = 'drivelog_vehicles';

interface CloudinaryUploadResponse {
  secure_url?: string;
}

export const avatarService = {
  async uploadAvatar(file: File): Promise<string> {
    const allowedTypes = [
      'image/jpeg',
      'image/png',
      'image/webp',
    ];

    if (!allowedTypes.includes(file.type)) {
      throw new Error('Дозволені формати фото: JPG, PNG, WebP.');
    }

    if (file.size > 5 * 1024 * 1024) {
      throw new Error('Максимальний розмір фото — 5 МБ.');
    }

    const formData = new FormData();
    formData.append('file', file);
    formData.append('upload_preset', UPLOAD_PRESET);

    const response = await fetch(CLOUDINARY_URL, {
      method: 'POST',
      body: formData,
    });

    if (!response.ok) {
      throw new Error('Не вдалося завантажити фотографію.');
    }

    const data: CloudinaryUploadResponse = await response.json();

    if (
      typeof data.secure_url !== 'string' ||
      !data.secure_url.startsWith('https://res.cloudinary.com/')
    ) {
      throw new Error('Cloudinary повернув некоректне посилання.');
    }

    return data.secure_url;
  },
};
