const express = require("express");
const authMiddleware = require("../middlewares/auth");
const {
    addContact
} = require("../controllers/contactController");
const { validateContact } = require("../validators/contactValidator");
const router = express.Router();

router.post("/add-contact", validateContact, addContact);

module.exports = router;
