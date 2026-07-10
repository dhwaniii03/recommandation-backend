const apiResponse = require("../helpers/apiResponse");
const Note = require("../models/Note");
const { validationResult } = require("express-validator");
const User = require("../models/User");
const { default: mongoose } = require("mongoose");
const fs = require("fs");

// -----------------Backend code for reviewer login and OTP verification-----------------
// exports.sendReviewerOtp = async (req, res) => {
//   try {
//     const errors = validationResult(req);
//     if (!errors.isEmpty()) {
//       return apiResponse.validationErrorWithData(
//         res,
//         "Validation Error",
//         errors.array()
//       );
//     }

//     const { type, email, phone } = req.body;
//     const contact = type === "reviewer_email_login" ? email : phone;
//     const reviewer_type = type === "reviewer_email_login" ? "email" : "phone";

//     let reviewer = await Reviewer.findOne({ [reviewer_type]: contact });
//     if (!reviewer) {
//       reviewer = await Reviewer.create({ [reviewer_type]: contact });
//     }

//     const otpCode = Math.floor(1000 + Math.random() * 9000).toString();
//     const hashedOtp = await bcrypt.hash(otpCode, 10);

//     await Otp.create({
//       userId: reviewer._id,
//       otp: hashedOtp,
//       type,
//       expiresAt: new Date(Date.now() + 2 * 60 * 1000),
//     });

//     if (type === "reviewer_email_login") {
//       sendOtpOnEmail(email, otpCode, "Reviewer Login OTP");
//     } else {
//       sendOtpSms(phone, otpCode);
//     }

//     return apiResponse.successResponse(res, "OTP sent successfully");
//   } catch (err) {
//     return apiResponse.errorResponse(res, "Internal Server Error");
//   }
// };

// exports.verifyReviewerOtp = async (req, res) => {
//   try {
//     const errors = validationResult(req);
//     if (!errors.isEmpty()) {
//       return apiResponse.validationErrorWithData(
//         res,
//         "Validation Error",
//         errors.array()
//       );
//     }

//     const { type, email, phone, otp } = req.body;
//     const contact = type === "reviewer_email_login" ? email : phone;
//     const reviewer_type = type === "reviewer_email_login" ? "email" : "phone";
//     const reviewer = await Reviewer.findOne({ [reviewer_type]: contact });
//     if (!reviewer) {
//       return apiResponse.notFoundResponse(
//         res,
//         `${reviewer_type} not registered`
//       );
//     }

//     const otpRecord = await Otp.findOne({
//       userId: reviewer._id,
//       type,
//       expiresAt: { $gt: Date.now() },
//     }).sort({ createdAt: -1 });

//     if (!otpRecord) {
//       return apiResponse.errorResponse(res, "OTP expired or not found");
//     }

//     const isMatch = await bcrypt.compare(otp, otpRecord.otp);
//     if (!isMatch) {
//       return apiResponse.errorResponse(res, "Invalid OTP");
//     }

//     await Otp.deleteMany({ userId: reviewer._id, type });

//     const token = jwt.sign({ id: reviewer._id }, process.env.JWT_SECRET, {
//       expiresIn: "1d",
//     });

//     return apiResponse.successResponseWithData(res, "OTP verified", {
//       token,
//       reviewer: {
//         id: reviewer._id,
//         email: reviewer.email,
//         phone: reviewer.phone,
//       },
//     });
//   } catch (err) {
//     console.error("error", err);
//     return apiResponse.errorResponse(res, "Internal Server Error");
//   }
// };

// exports.resendReviewerOtp = async (req, res) => {
//   try {
//     const errors = validationResult(req);
//     if (!errors.isEmpty()) {
//       return apiResponse.validationErrorWithData(
//         res,
//         "Validation Error",
//         errors.array()
//       );
//     }

//     const { type, email, phone } = req.body;
//     const contact = type === "reviewer_email_login" ? email : phone;
//     const reviewer_type =
//       type === "reviewer_email_login"
//         ? "email"
//         : type === "reviewer_phone_login"
//         ? "phone"
//         : "User";
//     const reviewer = await Reviewer.findOne({ [reviewer_type]: contact });
//     if (!reviewer) {
//       return apiResponse.notFoundResponse(
//         res,
//         `${reviewer_type} not registered`
//       );
//     }

//     const existingOtp = await Otp.findOne({
//       userId: reviewer._id,
//       type,
//       expiresAt: { $gt: Date.now() },
//     });

//     if (existingOtp) {
//       return apiResponse.successResponse(
//         res,
//         "OTP already sent, please wait before requesting again."
//       );
//     }

//     await Otp.deleteMany({ userId: reviewer._id, type });

//     const otpCode = Math.floor(1000 + Math.random() * 9000).toString();
//     const hashedOtp = await bcrypt.hash(otpCode, 10);

//     await Otp.create({
//       userId: reviewer._id,
//       otp: hashedOtp,
//       type,
//       expiresAt: new Date(Date.now() + 2 * 60 * 1000),
//     });

//     if (type === "reviewer_email_login") {
//       sendOtpOnEmail(email, otpCode, "Reviewer Login OTP");
//     } else {
//       sendOtpSms(phone, otpCode);
//     }

//     return apiResponse.successResponse(res, "OTP resent successfully");
//   } catch (err) {
//     console.error(err);
//     return apiResponse.errorResponse(res, "Internal Server Error");
//   }
// };
// -----------------Backend code for reviewer login and OTP verification-----------------

// -----------------Now Use User Auth API for Reviewer Auth-----------------
// exports.sendReviewerOtp = async (req, res) => {
//   try {
//     const errors = validationResult(req);
//     if (!errors.isEmpty()) {
//       return apiResponse.validationErrorWithData(
//         res,
//         "Validation Error",
//         errors.array()
//       );
//     }

//     const { type, email, phone } = req.body;
//     const TEST_MODE = process.env.TEST_MODE === "true";
//     const TEST_PHONE_NUMBER = process.env.TEST_PHONE_NUMBER;

//     const contact = type === "reviewer_email_login" ? email : phone;
//     const reviewer_type = type === "reviewer_email_login" ? "email" : "phone";

//     let reviewer = await Reviewer.findOne({ [reviewer_type]: contact });
//     if (!reviewer) {
//       if (reviewer_type === "phone") {
//         if (!phone.startsWith("+")) {
//           return apiResponse.validationErrorWithData(res, "Validation Error", [
//             {
//               field: "phone",
//               message: "Phone number must include country code",
//             },
//           ]);
//         }
//       }
//       reviewer = await Reviewer.create({ [reviewer_type]: contact });
//     }

//     if (type === "reviewer_email_login") {
//       const otpCode = Math.floor(100000 + Math.random() * 900000).toString();
//       const hashedOtp = await bcrypt.hash(otpCode, 10);

//       await Otp.create({
//         userId: reviewer._id,
//         otp: hashedOtp,
//         type,
//         expiresAt: new Date(Date.now() + 2 * 60 * 1000),
//       });

//       sendOtpOnEmail(email, otpCode, "Reviewer Login OTP", "reviewer-login");
//     } else {
//       if (!phone.startsWith("+")) {
//         return apiResponse.validationErrorWithData(res, "Validation Error", [
//           {
//             field: "phone",
//             message: "Phone number must include country code",
//           },
//         ]);
//       }

//       if (!TEST_MODE || phone !== TEST_PHONE_NUMBER) {
//         await client.verify.v2
//           .services(process.env.TWILIO_VERIFY_SERVICE_SID)
//           .verifications.create({ to: phone, channel: "sms" });
//       }
//     }

//     return apiResponse.successResponse(res, "OTP sent successfully");
//   } catch (err) {
//     console.error("Reviewer OTP send error:", err);
//     return apiResponse.errorResponse(res, "Internal Server Error");
//   }
// };

// exports.verifyReviewerOtp = async (req, res) => {
//   try {
//     const errors = validationResult(req);
//     if (!errors.isEmpty()) {
//       return apiResponse.validationErrorWithData(
//         res,
//         "Validation Error",
//         errors.array()
//       );
//     }

//     const { type, email, phone, otp } = req.body;
//     const TEST_MODE = process.env.TEST_MODE === "true";
//     const TEST_PHONE_NUMBER = process.env.TEST_PHONE_NUMBER;

//     const contact = type === "reviewer_email_login" ? email : phone;
//     const reviewer_type = type === "reviewer_email_login" ? "email" : "phone";

//     const reviewer = await Reviewer.findOne({ [reviewer_type]: contact });
//     if (!reviewer) {
//       return apiResponse.notFoundResponse(
//         res,
//         `${reviewer_type} not registered`
//       );
//     }

//     if (type === "reviewer_email_login") {
//       const otpRecord = await Otp.findOne({
//         userId: reviewer._id,
//         type,
//         expiresAt: { $gt: Date.now() },
//       }).sort({ createdAt: -1 });

//       if (!otpRecord) {
//         return apiResponse.errorResponse(res, "OTP expired or not found");
//       }

//       const isMatch = await bcrypt.compare(otp, otpRecord.otp);
//       if (!isMatch) {
//         return apiResponse.errorResponse(res, "Invalid OTP");
//       }

//       await Otp.deleteMany({ userId: reviewer._id, type });
//     } else {
//       if (!phone.startsWith("+")) {
//         return apiResponse.validationErrorWithData(res, "Validation Error", [
//           {
//             field: "phone",
//             message: "Phone number must include country code",
//           },
//         ]);
//       }

//       if (TEST_MODE && phone === TEST_PHONE_NUMBER) {
//         if (otp !== "123456") {
//           return apiResponse.errorResponse(res, "Invalid test OTP");
//         }
//       } else {
//         const verifyCheck = await client.verify.v2
//           .services(process.env.TWILIO_VERIFY_SERVICE_SID)
//           .verificationChecks.create({ to: phone, code: otp });

//         if (verifyCheck.status !== "approved") {
//           return apiResponse.errorResponse(res, "Invalid OTP");
//         }
//       }
//     }

//     const token = jwt.sign({ id: reviewer._id }, process.env.JWT_SECRET, {
//       expiresIn: "1d",
//     });

//     return apiResponse.successResponseWithData(res, "OTP verified", {
//       token,
//       reviewer: {
//         id: reviewer._id,
//         email: reviewer.email,
//         phone: reviewer.phone,
//       },
//     });
//   } catch (err) {
//     console.error("Reviewer OTP verification error:", err);
//     return apiResponse.errorResponse(res, "Internal Server Error");
//   }
// };

// exports.resendReviewerOtp = async (req, res) => {
//   try {
//     const errors = validationResult(req);
//     if (!errors.isEmpty()) {
//       return apiResponse.validationErrorWithData(
//         res,
//         "Validation Error",
//         errors.array()
//       );
//     }

//     const { type, email, phone } = req.body;
//     const TEST_MODE = process.env.TEST_MODE === "true";
//     const TEST_PHONE_NUMBER = process.env.TEST_PHONE_NUMBER;

//     const contact = type === "reviewer_email_login" ? email : phone;
//     const reviewer_type =
//       type === "reviewer_email_login"
//         ? "email"
//         : type === "reviewer_phone_login"
//         ? "phone"
//         : "User";

//     const reviewer = await Reviewer.findOne({ [reviewer_type]: contact });
//     if (!reviewer) {
//       return apiResponse.notFoundResponse(
//         res,
//         `${reviewer_type} not registered`
//       );
//     }

//     if (type === "reviewer_email_login") {
//       const existingOtp = await Otp.findOne({
//         userId: reviewer._id,
//         type,
//         expiresAt: { $gt: Date.now() },
//       });

//       if (existingOtp) {
//         return apiResponse.successResponse(
//           res,
//           "OTP already sent, please wait before requesting again."
//         );
//       }

//       await Otp.deleteMany({ userId: reviewer._id, type });

//       const otpCode = Math.floor(100000 + Math.random() * 900000).toString();
//       const hashedOtp = await bcrypt.hash(otpCode, 10);

//       await Otp.create({
//         userId: reviewer._id,
//         otp: hashedOtp,
//         type,
//         expiresAt: new Date(Date.now() + 2 * 60 * 1000),
//       });

//       sendOtpOnEmail(email, otpCode, "Reviewer Login OTP", "reviewer-login");
//     } else {
//       if (!phone.startsWith("+")) {
//         return apiResponse.validationErrorWithData(res, "Validation Error", [
//           {
//             field: "phone",
//             message: "Phone number must include country code",
//           },
//         ]);
//       }

//       if (!TEST_MODE || phone !== TEST_PHONE_NUMBER) {
//         await client.verify.v2
//           .services(process.env.TWILIO_VERIFY_SERVICE_SID)
//           .verifications.create({ to: phone, channel: "sms" });
//       }
//     }

//     return apiResponse.successResponse(res, "OTP resent successfully");
//   } catch (err) {
//     console.error("Resend Reviewer OTP error:", err);
//     return apiResponse.errorResponse(res, "Internal Server Error");
//   }
// };

// exports.addRecommendation = async (req, res) => {
//   try {
//     const errors = validationResult(req);
//     if (!errors.isEmpty()) {
//       return apiResponse.validationErrorWithData(
//         res,
//         "Validation Error",
//         errors.array()
//       );
//     }

//     const { title, content, user_id } = req.body;

//     await Note.create({
//       user_id,
//       title,
//       content,
//       reviewer_id: req.user.id,
//       approve: false,
//     });

//     return apiResponse.successResponse(
//       res,
//       "Recommendation added successfully"
//     );
//   } catch (error) {
//     return apiResponse.errorResponse(res, "Internal Server Error");
//   }
// };

// exports.addRecommendation = async (req, res) => {
//   let reviewerImagePath = "";

//   try {
//     const errors = validationResult(req);
//     if (!errors.isEmpty()) {
//       if (req.file) {
//         fs.unlink(req.file.path, (err) => {
//           if (err) console.error("Error deleting unused image:", err);
//         });
//       }

//       return apiResponse.validationErrorWithData(
//         res,
//         "Validation Error",
//         errors.array()
//       );
//     }

//     if (!req.file) {
//       return apiResponse.validationErrorWithData(res, "Validation Error", [
//         { msg: "Reviewer image is required", param: "reviewer_image" },
//       ]);
//     }

//     const { title, content, user_id, reviewer_name } = req.body;
//     const encodedUserId = user_id;

//     if (!encodedUserId) {
//       if (req.file) fs.unlink(req.file.path, () => {});
//       return apiResponse.validationErrorWithData(res, "User ID is required");
//     }

//     let decodedUserId;
//     try {
//       decodedUserId = Buffer.from(encodedUserId, "base64").toString("utf8");
//     } catch (err) {
//       if (req.file) fs.unlink(req.file.path, () => {});
//       return apiResponse.validationErrorWithData(
//         res,
//         "Invalid encoded user ID"
//       );
//     }

//     if (!mongoose.Types.ObjectId.isValid(decodedUserId)) {
//       if (req.file) fs.unlink(req.file.path, () => {});
//       return apiResponse.validationErrorWithData(res, "Invalid user ID");
//     }

//     const reviewer_id = req.user.id;
//     reviewerImagePath = req.file ? req.file.path : "";

//     await Reviewer.findByIdAndUpdate(
//       reviewer_id,
//       {
//         reviewer_name: reviewer_name || "",
//         reviewer_image: reviewerImagePath,
//       },
//       { new: true, upsert: true }
//     );

//     await Note.create({
//       user_id: decodedUserId,
//       title,
//       content,
//       reviewer_id,
//       approve: false,
//     });

//     return apiResponse.successResponse(
//       res,
//       "Recommendation added successfully"
//     );
//   } catch (error) {
//     if (req.file) {
//       fs.unlink(req.file.path, (err) => {
//         if (err) console.error("Error deleting image on server error:", err);
//       });
//     }

//     return apiResponse.errorResponse(res, "Internal Server Error");
//   }
// };
// -----------------Now Use User Auth API for Reviewer Auth-----------------

exports.addRecommendation = async (req, res) => {
  try {
    const errors = validationResult(req);
    if (!errors.isEmpty()) {
      if (req.file) {
        fs.unlink(req.file.path, (err) => {
          if (err) console.error("Error deleting unused image:", err);
        });
      }
      return apiResponse.validationErrorWithData(
        res,
        "Validation Error",
        errors.array()
      );
    }

    // if (!req.file) {
    //   return apiResponse.validationErrorWithData(res, "Validation Error", [
    //     { msg: "Reviewer image is required", param: "reviewer_image" },
    //   ]);
    // }

    const { title, content, user_id, reviewer_name, relation } = req.body;

    if (!user_id) {
      if (req.file) fs.unlink(req.file.path, () => {});
      return apiResponse.validationErrorWithData(res, "User ID is required");
    }

    let decodedUserId;
    try {
      decodedUserId = Buffer.from(user_id, "base64").toString("utf8");
    } catch (err) {
      if (req.file) fs.unlink(req.file.path, () => {});
      return apiResponse.validationErrorWithData(
        res,
        "Invalid encoded user ID"
      );
    }

    if (!mongoose.Types.ObjectId.isValid(decodedUserId)) {
      if (req.file) fs.unlink(req.file.path, () => {});
      return apiResponse.validationErrorWithData(res, "Invalid user ID");
    }

    const reviewer = await User.findById(req.user.id);
    if (!reviewer) {
      if (req.file) fs.unlink(req.file.path, () => {});
      return apiResponse.notFoundResponse(res, "Reviewer (user) not found");
    }

    reviewer.user_name = reviewer_name || reviewer.user_name;
    if (req.file) {
      reviewer.profile_image = req.file
        ? req.file.path
        : reviewer.profile_image;
    }

    await reviewer.save();

    await Note.create({
      user_id: decodedUserId,
      title,
      content,
      reviewer_id: reviewer._id,
      approve: false,
      relation,
    });

    return apiResponse.successResponse(
      res,
      "Recommendation added successfully"
    );
  } catch (error) {
    if (req.file) {
      fs.unlink(req.file.path, (err) => {
        if (err) console.error("Error deleting image on server error:", err);
      });
    }
    console.error("Error in addRecommendation:", error);
    if (error.code === 11000 && error?.keyPattern?.user_name) {
      return apiResponse.validationErrorWithData(
        res,
        "Reviewer name already exists",
        [
          {
            field: "reviewer_name",
            msg: "Reviewer name already exists. Please choose a different name.",
          },
        ]
      );
    }
    return apiResponse.errorResponse(res, "Internal Server Error");
  }
};

exports.deleteRecommendation = async (req, res) => {
  try {
    const note = await Note.findOne({
      _id: req.params.id,
      // reviewer_id: req.user.id,
    });

    if (!note) {
      return apiResponse.notFoundResponse(res, "Recommendation not found");
    }

    await Note.findOneAndDelete({
      _id: req.params.id,
      // reviewer_id: req.user.id,
    });
    return apiResponse.successResponse(
      res,
      "Recommendation deleted successfully"
    );
  } catch (error) {
    return apiResponse.errorResponse(res, "Internal Server Error");
  }
};

exports.getAllRecommendations = async (req, res) => {
  try {
    const userId = req.user.id;

    const user = await User.findById(userId);
    if (!user) {
      return apiResponse.notFoundResponse(res, "User not found");
    }

    if (!user.premium) {
      return apiResponse.forbiddenResponse(
        res,
        "Please get premium first to get recommendation list"
      );
    }

    const filter = { user_id: userId };

    if (req.query.approve === "true") {
      filter.approve = true;
    } else if (req.query.approve === "false") {
      filter.approve = false;
    }

    const { startDate, endDate } = req.query;

    const isValidDate = (dateStr) => {
      return (
        /^\d{4}-\d{2}-\d{2}$/.test(dateStr) &&
        !isNaN(new Date(dateStr).getTime())
      );
    };

    if (startDate && endDate) {
      if (!isValidDate(startDate) || !isValidDate(endDate)) {
        return apiResponse.validationErrorWithData(res, "Invalid date format", [
          { msg: "startDate and endDate must be in YYYY-MM-DD format" },
        ]);
      }

      const start = new Date(`${startDate}T00:00:00.000Z`);
      const end = new Date(`${endDate}T23:59:59.999Z`);
      filter.createdAt = { $gte: start, $lte: end };
    }

    const recommendations = await Note.find(filter)
      .populate(
        "user_id",
        "first_name last_name email user_name profile_image phone"
      )
      .populate("reviewer_id", "user_name profile_image email phone")
      .sort({ createdAt: -1 });

    return apiResponse.successResponseWithData(
      res,
      "Recommendations fetched successfully",
      recommendations || []
    );
  } catch (error) {
    console.error("getAllRecommendations error", error);
    return apiResponse.errorResponse(res, "Internal Server Error");
  }
};

exports.getMyApprovedRecommendations = async (req, res) => {
  try {
    const userId = req.user.id;

    const recommendations = await Note.find({
      user_id: userId,
      approve: true,
    })
      .populate("user_id", "first_name last_name email")
      .populate("reviewer_id", "user_name profile_image email phone")
      .sort({ createdAt: -1 });

    return apiResponse.successResponseWithData(
      res,
      "Approved recommendations fetched successfully",
      recommendations || []
    );
  } catch (error) {
    return apiResponse.errorResponse(res, "Internal Server Error");
  }
};

exports.updateRecommendationStatus = async (req, res) => {
  try {
    const userId = req.user.id;
    const { id } = req.params;
    const { approve } = req.body;

    const user = await User.findById(userId);
    if (!user || !user.premium) {
      return apiResponse.unauthorizedResponse(
        res,
        "Please get premium access to update recommendation status"
      );
    }

    const recommendation = await Note.findById(id);
    if (!recommendation) {
      return apiResponse.notFoundResponse(res, "Recommendation not found");
    }

    if (recommendation.user_id.toString() !== userId) {
      return apiResponse.unauthorizedResponse(
        res,
        "You are not allowed to update this recommendation"
      );
    }

    recommendation.approve = approve;
    await recommendation.save();

    return apiResponse.successResponse(
      res,
      "Recommendation approval status updated successfully"
    );
  } catch (error) {
    return apiResponse.errorResponse(res, "Internal Server Error");
  }
};

exports.checkReviewEligibility = async (req, res) => {
  try {
    const { encodedUserId } = req.params;

    if (!encodedUserId) {
      return apiResponse.validationErrorWithData(res, "User ID is required");
    }

    let decodedUserId;
    try {
      decodedUserId = Buffer.from(encodedUserId, "base64").toString("utf8");
    } catch (err) {
      return apiResponse.validationErrorWithData(
        res,
        "Invalid encoded user ID"
      );
    }

    if (!mongoose.Types.ObjectId.isValid(decodedUserId)) {
      return apiResponse.validationErrorWithData(res, "Invalid user ID");
    }

    const user = await User.findById(decodedUserId);
    if (!user) {
      return apiResponse.notFoundResponse(res, "User not found");
    }

    const reviewerId = req.user.id;
    const existingApprovedReview = await Note.findOne({
      reviewer_id: reviewerId,
      approve: true,
    });

    // if (existingApprovedReview) {
    //   if (existingApprovedReview.user_id.toString() !== decodedUserId) {
    //     return apiResponse.forbiddenResponse(
    //       res,
    //       "You have already submitted an approved review for another user. You cannot review another user."
    //     );
    //   }
    // }

    const existingNote = await Note.findOne({
      user_id: decodedUserId,
      reviewer_id: reviewerId,
    });

    if (existingNote && existingNote.approve === true) {
      return apiResponse.successResponseWithData(
        res,
        "You have already reviewed this user.",
        {
          hasReviewed: true,
          canReview: false,
        }
      );
    }

    return apiResponse.successResponseWithData(
      res,
      "You are eligible to submit a review for this user.",
      {
        hasReviewed: !!existingNote,
        canReview: true,
      }
    );
  } catch (error) {
    return apiResponse.errorResponse(res, "Internal Server Error");
  }
};

exports.getRecommendationByUsername = async (req, res) => {
  try {
    const { user_name } = req.query;

    const user = await User.findOne({ user_name: user_name.trim() });

    if (!user) {
      return apiResponse.notFoundResponse(
        res,
        "User not found with the provided username"
      );
    }

    const notes = await Note.find({
      user_id: user._id,
      approve: true,
    })
      .populate(
        "reviewer_id",
        "user_name first_name last_name profile_image background_image"
      )
      .populate(
        "user_id",
        "card_shape card_color user_name first_name last_name profile_image background_image"
      );

    let fullName = `${user.first_name || ""} ${user.last_name || ""}`.trim();

    if (!notes || notes.length === 0) {
      // return apiResponse.successResponseWithData(
      //   res,
      //   "No approved recommendations found for this user",
      //   []
      // );
      return res.status(200).json({
        status: 1,
        message: "No approved recommendations found for this user",
        card_shape: user.card_shape || "",
        card_color: user.card_color || "",
        user_name: fullName || user.user_name || "",
        profile_image: user.profile_image || "",
        background_image: user.background_image || "",
        data: [],
      });
    }
    const formatted = notes.map((note) => ({
      title: note.title,
      content: note.content,
      relation: note?.relation,
      card_shape: note?.card_shape,
      card_color: note?.card_color,
      reviewer: {
        name:
          `${note?.reviewer_id?.first_name || ""} ${
            note?.reviewer_id?.last_name || ""
          } `.trim() ||
          note.reviewer_id?.user_name ||
          "",
        image: note.reviewer_id?.profile_image || "",
        background_image: note.reviewer_id?.background_image || "",
      },
      createdAt: note.createdAt,
    }));

    // let fullName = `${ notes[0]?.user_id?.first_name || "" } ${
    // notes[0]?.user_id?.last_name || ""
    //   }`.trim();

    return res.status(200).json({
      status: 1,
      message: "Recommendations fetched successfully",
      card_shape: notes[0]?.user_id?.card_shape || "",
      card_color: notes[0]?.user_id?.card_color || "",
      user_name: fullName || notes[0]?.user_id?.user_name || "",
      profile_image: notes[0]?.user_id?.profile_image || "",
      background_image: notes[0]?.user_id?.background_image || "",
      data: formatted,
    });
  } catch (error) {
    return apiResponse.errorResponse(res, "Internal Server Error");
  }
};

exports.updateNoteShapeColor = async (req, res) => {
  try {
    const { note_id, card_shape, card_color } = req.body;
    const userId = req.user?.id;

    const note = await Note.findById(note_id);
    if (!note) {
      return apiResponse.validationErrorWithData(res, "Validation error", [
        {
          type: "field",
          value: req.body.note_id,
          msg: "No note found with the provided ID",
          path: "note_id",
          location: "body",
        },
      ]);
    }

    if (note.user_id.toString() !== userId) {
      return apiResponse.forbiddenResponse(
        res,
        "You are not authorized to update this note"
      );
    }

    if (typeof card_shape !== "undefined") {
      note.card_shape = card_shape;
    }
    if (typeof card_color !== "undefined") {
      note.card_color = card_color;
    }

    await note.save();

    return apiResponse.successResponse(
      res,
      "Note appearance updated successfully"
    );
  } catch (error) {
    console.error("updateNoteAppearance error:", error);
    return apiResponse.errorResponse(res, "Internal Server Error");
  }
};
