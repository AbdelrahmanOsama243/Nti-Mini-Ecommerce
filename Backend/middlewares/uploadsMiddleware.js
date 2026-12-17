const multer = require('multer');
const path = require('path');
const fs = require('fs');
const { randomUUID } = require('crypto');

const uploadsRoot = path.join(__dirname, '..', 'uploads');
const imageFolder = path.join(uploadsRoot, 'products', 'images');
const videoFolder = path.join(uploadsRoot, 'products', 'videos');

try {
  fs.mkdirSync(imageFolder, { recursive: true });
  fs.mkdirSync(videoFolder, { recursive: true });
} catch (error) {
  console.error('Error creating upload directories:', error.message);
}

const allowedFileTypes = {
  images: {
    'image/jpeg': ['.jpg', '.jpeg'],
    'image/png': ['.png'],
    'image/webp': ['.webp'],
  },
  videos: {
    'video/mp4': ['.mp4'],
    'video/webm': ['.webm'],
  },
};

const fileFilter = (req, file, cb) => {
  const extension = path.extname(file.originalname).toLowerCase();
  const extensions = allowedFileTypes[file.fieldname]?.[file.mimetype];

  if (!extensions) {
    const error = new Error(`Invalid field name: ${file.fieldname}`);
    error.statusCode = 400;
    return cb(error);
  }

  if (!extensions.includes(extension)) {
    const error = new Error(`Invalid file type for ${file.fieldname}. Allowed: ${extensions.join(', ')}`);
    error.statusCode = 400;
    return cb(error);
  }

  file.validatedExtension = extension;

  cb(null, true);
};

const storage = multer.diskStorage({
  destination: (req, file, cb) => {
    const folder = file.fieldname === 'images' ? imageFolder : videoFolder;
    cb(null, folder);
  },
  filename: (req, file, cb) => {
    const extension = file.validatedExtension || path.extname(file.originalname).toLowerCase();
    const fileName = `${randomUUID()}${extension}`;
    cb(null, fileName);
  },
});

const upload = multer({
  storage,
  fileFilter,
  limits: {
    fileSize: 20 * 1024 * 1024,
  },
});

const uploadProductMedia = upload.fields([
  { name: 'images' },
  { name: 'videos' },
]);

module.exports = { uploadProductMedia };
