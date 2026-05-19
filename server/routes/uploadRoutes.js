import path from "path";
import express from "express";
import multer from "multer";

const router = express.Router();

const storage = multer.diskStorage({
  destination: (req, file, cb) => {
    cb(null, "uploads/");
  },

  filename: (req, file, cb) => {
    const extname = path.extname(file.originalname);
    cb(null, `${file.fieldname}-${Date.now()}${extname}`);
  },
});

const fileFilter = (req, file, cb) => {
  const filetypes = /jpe?g|png|webp/;
  const mimetypes = /image\/jpe?g|image\/png|image\/webp/;

  const extname = path.extname(file.originalname).toLowerCase();
  const mimetype = file.mimetype;

  if (filetypes.test(extname) && mimetypes.test(mimetype)) {
    cb(null, true);
  } else {
    cb(new Error("Images only"), false);
  }
};

const upload = multer({
  storage,
  fileFilter,
  limits: {
    fileSize: 5 * 1024 * 1024, // 5MB limit
    files: 5 // Maximum 5 files
  }
});

// Single image upload
const uploadSingleImage = upload.single("image");

// Multiple images upload
const uploadMultipleImages = upload.array("images", 5);

// Single image upload route
router.post("/single", (req, res) => {
  uploadSingleImage(req, res, (err) => {
    if (err) {
      if (err instanceof multer.MulterError) {
        if (err.code === 'LIMIT_FILE_SIZE') {
          return res.status(400).json({ message: "File size should be less than 5MB" });
        }
        return res.status(400).json({ message: err.message });
      }
      return res.status(400).json({ message: err.message });
    }
    
    if (req.file) {
      res.status(200).json({
        message: "Image uploaded successfully",
        image: {
          url: `/${req.file.path}`,
          isMain: false
        }
      });
    } else {
      res.status(400).json({ message: "No image file provided" });
    }
  });
});

// Multiple images upload route
router.post("/multiple", (req, res) => {
  uploadMultipleImages(req, res, (err) => {
    if (err) {
      if (err instanceof multer.MulterError) {
        if (err.code === 'LIMIT_FILE_SIZE') {
          return res.status(400).json({ message: "File size should be less than 5MB" });
        }
        if (err.code === 'LIMIT_FILE_COUNT') {
          return res.status(400).json({ message: "Maximum 5 images allowed" });
        }
        return res.status(400).json({ message: err.message });
      }
      return res.status(400).json({ message: err.message });
    }

    if (req.files && req.files.length > 0) {
      const images = req.files.map((file, index) => ({
        url: `/${file.path}`,
        isMain: index === 0, // First image is main by default
        alt: file.originalname
      }));

      res.status(200).json({
        message: "Images uploaded successfully",
        images
      });
    } else {
      res.status(400).json({ message: "No images provided" });
    }
  });
});

export default router;
