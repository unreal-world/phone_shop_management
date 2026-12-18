const { v2: cloudinary } = require('cloudinary');

const isPlaceholder = (val) =>
  !val ||
  !val.trim() ||
  val.includes('your_cloud_name') ||
  val.includes('your_api_key') ||
  val.includes('your_api_secret');

const getCloudinaryCredentials = () => ({
  cloud_name: (process.env.CLOUDINARY_CLOUD_NAME || '').trim(),
  api_key: (process.env.CLOUDINARY_API_KEY || '').trim(),
  api_secret: (process.env.CLOUDINARY_API_SECRET || '').trim(),
});

const isCloudinaryConfigured = () => {
  const { cloud_name, api_key, api_secret } = getCloudinaryCredentials();
  return !isPlaceholder(cloud_name) && !isPlaceholder(api_key) && !isPlaceholder(api_secret);
};

const configureCloudinary = () => {
  const creds = getCloudinaryCredentials();
  cloudinary.config({
    cloud_name: creds.cloud_name,
    api_key: creds.api_key,
    api_secret: creds.api_secret,
    secure: true,
  });
};

const uploadImageBuffer = (file) => {
  configureCloudinary();

  return new Promise((resolve, reject) => {
    const stream = cloudinary.uploader.upload_stream(
      {
        folder: 'phonestore/products',
        resource_type: 'image',
      },
      (error, result) => {
        if (error) {
          return reject(error);
        }
        return resolve(result.secure_url);
      }
    );

    stream.end(file.buffer);
  });
};

const extractPublicIdFromUrl = (imageUrl) => {
  if (!imageUrl || !imageUrl.includes('res.cloudinary.com')) return null;
  const match = imageUrl.match(/\/upload\/(?:v\d+\/)?(.+)\.[a-zA-Z0-9]+(?:\?.*)?$/);
  return match ? match[1] : null;
};

const deleteCloudinaryImageByUrl = async (imageUrl) => {
  if (!isCloudinaryConfigured()) return;
  const publicId = extractPublicIdFromUrl(imageUrl);
  if (!publicId) return;

  try {
    configureCloudinary();
    await cloudinary.uploader.destroy(publicId, { resource_type: 'image' });
  } catch (err) {
    console.error('[CLOUDINARY] Không thể xóa ảnh cũ:', err.message);
  }
};

module.exports = {
  isCloudinaryConfigured,
  uploadImageBuffer,
  deleteCloudinaryImageByUrl,
};
