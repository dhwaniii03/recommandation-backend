const multer = require("multer");
const { CloudinaryStorage } = require("multer-storage-cloudinary");
const cloudinary = require("../utils/cloudinary");
const path = require("path");
const fs = require("fs");
const allowedTypes = ["image/jpeg", "image/png", "image/jpg", "image/webp"];

let storage;
if (process.env.UPLOAD_DESTINATION === "cloudinary") {
  storage = new CloudinaryStorage({
    cloudinary: cloudinary,
    params: async (req, file) => ({
      folder: "user_profiles",
      format: "png",
      public_id: `${Date.now()}-${file.originalname}`,
    }),
  });
} else {
  const uploadPath = path.join(__dirname, "../uploads/user_profiles");
  if (!fs.existsSync(uploadPath)) {
    fs.mkdirSync(uploadPath, { recursive: true });
  }

  storage = multer.diskStorage({
    destination: function (req, file, cb) {
      cb(null, uploadPath);
    },
    filename: function (req, file, cb) {
      const uniqueName = `${Date.now()}-${file.originalname}`;
      cb(null, uniqueName);
    },
  });
}

// const fileFilter = (req, file, cb) => {
//   if (allowedTypes.includes(file.mimetype)) {
//     cb(null, true);
//   } else {
//     cb(
//       new Error("Only image files (jpg, jpeg, png, webp) are allowed!"),
//       false
//     );
//   }
// };

const fileFilter = (req, file, cb) => {
  if (file.mimetype.startsWith("image/")) {
    cb(null, true);
  } else {
    cb(new Error("Only image files are allowed!"), false);
  }
};

const upload = multer({
  storage: storage,
  fileFilter: fileFilter,
  limits: { fileSize: 1 * 1024 * 1024 },
});

module.exports = upload;
