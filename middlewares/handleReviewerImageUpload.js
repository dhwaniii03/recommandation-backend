const upload = require("../middlewares/uploadMulter");
const multer = require("multer");

const handleReviewerImageUpload = (req, res, next) => {
  upload.single("reviewer_image")(req, res, function (err) {
    if (err instanceof multer.MulterError) {
      let customMessage = err.message;

      if (err.code === "LIMIT_FILE_SIZE") {
        customMessage = "File too large. Maximum allowed size is 1MB.";
      }

      return res.status(400).json({
        status: false,
        message: "File Upload Error",
        data: [
          {
            type: "field",
            value: "",
            msg: customMessage,
            path: "reviewer_image",
            location: "body",
          },
        ],
      });
    } else if (err) {
      return res.status(400).json({
        status: false,
        message: "File Upload Error",
        data: [
          {
            type: "field",
            value: "",
            msg: err.message || "Only image files are allowed!",
            path: "reviewer_image",
            location: "body",
          },
        ],
      });
    }

    next();
  });
};

module.exports = handleReviewerImageUpload;
