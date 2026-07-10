const apiResponse = require("../helpers/apiResponse");
const { validationResult } = require('express-validator');
const Contact = require("../models/Contact");

exports.addContact = async (req, res) => {
    try {
        const errors = validationResult(req);
        if (!errors.isEmpty()) {
            return apiResponse.validationErrorWithData(
                res,
                "Validation Error.",
                errors.array()
            );
        }

        const { fullName, phone, email, message } = req.body;

        await Contact.create({
            fullName,
            phone,
            email,
            message
        });

        return apiResponse.successResponse(res, "Contact Information added successfully");
    } catch (error) {
        console.error("Error while adding contact information : ", error);
        return apiResponse.errorResponse(res, "Failed to add Contact Information");
    }
}



