const mongoose = require("mongoose");
const bcrypt = require("bcryptjs");
const validator = require('validator');

const userAccessSchema = new mongoose.Schema({
    role: 
    {
      type: mongoose.Schema.Types.ObjectId,
      ref: "Role",
      required: true,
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
    firstName: {
        type: String,
        required: true,

    },
    lastName: {
        type: String,
        required: true,

    },
    rollno: {
        type: String,
    },
    empid: {
        type: String,
    },
   
    educationInfo: 
    {
      type: mongoose.Schema.Types.ObjectId,
      ref: "Education_Info",
    },

    phone: {
        type: String,
        required: true,

    },
    designation: {
        type: String,
        
    },
    
    degree: {
        type: String,

    },
    
    department: {
        type: String,
    },
    
    year: {
        type: Number,

    },
    
    password: {
        type: String,
        required: [true, "Your password is required"],
    },
    gender: {
        type: String,
        enum: ["male", "female", "other"],
    },
    // dob: {
    //     type: Date,
    // },

    profile: {
        type: String,
        required:true
    },
    
    institution:  // AdminAddBySuperAdmin only use
        {
          type: mongoose.Schema.Types.ObjectId,
          ref: "Institution",
        },
     
    createdAt: {
        type: Date,
        default: new Date(),
    },
    createdBy: { 
        type: String, 
        default: 'self', 
        required: [true, "createdBy is required"] 
    },
    verification: {
        type: String,
        enum: [ "pending"],
        default: "pending", 
    },
    firstTimeLoginDone: {
        type: Boolean,
        default: true,
    },
});

userAccessSchema.pre("save", async function () {
    this.password = await bcrypt.hash(this.password, 12);
});

module.exports = mongoose.model("User_Access", userAccessSchema);
