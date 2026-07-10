const fs = require("fs");
const path = require("path");
const User = require("../models/User");
const apiResponse = require("../helpers/apiResponse");
const he = require("he");
require("dotenv").config();

const deleteFile = async (filePath) => {
  if (!filePath) return;
  try {
    const normalizedPath = filePath.replace(/^\//, "");
    const absolutePath = path.join(__dirname, "..", normalizedPath);
    if (fs.existsSync(absolutePath)) {
      fs.unlinkSync(absolutePath);
    }
  } catch (err) {
    console.warn("⚠️ Could not delete file:", err.message);
  }
};

exports.updateProfile = async (req, res) => {
  try {
    const user = req.user;

    const updateData = {};

    const cleanText = (text) => {
      const decoded = he.decode(text.trim());
      return decoded.replace(/^["']|["']$/g, "");
    };

    const getPublicPath = (filePath) => {
      if (process.env.UPLOAD_DESTINATION === "local") {
        const normalizedPath = filePath.replace(/\\/g, "/");
        const index = normalizedPath.indexOf("uploads/");
        if (index !== -1) {
          return "/" + normalizedPath.substring(index);
        } else {
          console.warn("Uploads folder not found in path:", filePath);
          return "/uploads/default-placeholder.png";
        }
      }
      return filePath;
    };

    // if (req.body?.first_name) {
    //   updateData.first_name = cleanText(req.body.first_name);
    // }

    // if (req.body?.last_name) {
    //   updateData.last_name = cleanText(req.body.last_name);
    // }

    if ("first_name" in req.body) {
      updateData.first_name = cleanText(req.body.first_name);
    }

    if ("last_name" in req.body) {
      updateData.last_name = cleanText(req.body.last_name);
    }

    if (req.body?.user_name) {
      updateData.user_name = cleanText(req.body.user_name);
    }

    if (req.body?.card_shape) {
      updateData.card_shape = cleanText(req.body.card_shape);
    }

    if (req.body?.card_color) {
      updateData.card_color = cleanText(req.body.card_color);
    }

    if (req.files?.profile_image?.length > 0) {
      updateData.profile_image = getPublicPath(req.files.profile_image[0].path);
    }

    if (req.files?.background_image?.length > 0) {
      updateData.background_image = getPublicPath(
        req.files.background_image[0].path
      );
    }

    if (Object.keys(updateData).length === 0) {
      return apiResponse.validationErrorWithData(
        res,
        "At least one field is required to update profile",
        []
      );
    }

    let userData = await User.findById(user.id);
    if (!userData) {
      return apiResponse.notFoundResponse(res, "User not found", 404);
    }
    if (!userData.email_verified || !userData.phone_verified) {
      return apiResponse.errorResponse(
        res,
        "Verify email & phone before updating profile",
        403
      );
    }

    const updatedUser = await User.findByIdAndUpdate(user.id, updateData, {
      new: true,
    });

    const safeUserData = {
      email: updatedUser.email,
      user_name: updatedUser.user_name,
      first_name: updatedUser.first_name,
      last_name: updatedUser.last_name,
      profile_image: updatedUser.profile_image,
      background_image: updatedUser.background_image,
      card_shape: updatedUser.card_shape,
      card_color: updatedUser.card_color,
    };

    return apiResponse.successResponseWithData(
      res,
      "Profile updated successfully",
      safeUserData
    );
  } catch (error) {
    return apiResponse.errorResponse(res, "Something went wrong", 500);
  }
};

exports.removeProfileImage = async (req, res) => {
  try {
    const user = await User.findById(req.user.id);
    if (!user) return apiResponse.notFoundResponse(res, "User not found");

    if (user.profile_image) {
      await deleteFile(user.profile_image);
      user.profile_image = "";
      await user.save();
    }

    return apiResponse.successResponseWithData(
      res,
      "Profile image removed successfully",
      {
        email: user.email,
        user_name: user.user_name,
        profile_image: user.profile_image,
        background_image: user.background_image,
        card_shape: user.card_shape,
        card_color: user.card_color,
      }
    );
  } catch (err) {
    console.error("removeProfileImage error:", err);
    return apiResponse.errorResponse(res, "Internal Server Error");
  }
};

exports.removeBackgroundImage = async (req, res) => {
  try {
    const user = await User.findById(req.user.id);
    if (!user) return apiResponse.notFoundResponse(res, "User not found");

    if (user.background_image) {
      await deleteFile(user.background_image);
      user.background_image = "";
      await user.save();
    }

    return apiResponse.successResponseWithData(
      res,
      "Background image removed successfully",
      {
        email: user.email,
        user_name: user.user_name,
        profile_image: user.profile_image,
        background_image: user.background_image,
        card_shape: user.card_shape,
        card_color: user.card_color,
      }
    );
  } catch (err) {
    console.error("removeBackgroundImage error:", err);
    return apiResponse.errorResponse(res, "Internal Server Error");
  }
};
