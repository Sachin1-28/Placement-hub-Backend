const mongoose = require("mongoose");
const bcrypt = require("bcryptjs");
const validator = require('validator');


const studentSchema = new mongoose.Schema({
    // id: 
    // {
    //   type: mongoose.Schema.Types.ObjectId,
    //   ref: "User_Access",
    //   required: true,
    // },
    rollno: {
        type: String,
        default:null
    },

    email: {
        type: String,
        required: [true, "Your email address is required"],
        unique: true,
        lowercase: true,
        validate: (value) => {
            return validator.isEmail(value);
        }
    },
    name: {
        type: String,
    },

    phone: {
        type: String,
    },
    address: {
        type: String,
    },

    gender: {
        type: String,
        enum: ["male", "female", "other"],
    },
    dob: {
        type: Date,
    },

    tenthmarksheet: {
        type: String,
        required:true,
        max: 5 * 1024 * 1024  
    },
    twelfthmarksheet: {
        type: String,
        max:5 * 1024 * 1024,
        required:true
    },
    semmarksheets: [{
        type: String,
        max: 5 * 1024 * 1024,
        required:true
    }],
    role: {
        type: String,
        enum: ["admin", "student", "super admin","placement director","HOD"],
        default: "student", 
    },
    createdAt: {
        type: Date,
        default: new Date(),
    },
    firstTimeLoginDone: {
        type: Boolean,
        default: true,
    },
    verification_status: {
        type: String,
        enum: ["pending", "in-review", "apporved",],
        default:"pending"
    },
});

module.exports = mongoose.model("Student", studentSchema);
