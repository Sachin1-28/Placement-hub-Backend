const mongoose = require("mongoose");


const eduInfoSchema = new mongoose.Schema({
    graduate: {
        type: String,
        required: true,
        enum:['ug','pg','diploma']
    },
    degree: {
        type: String,
        required: true,
    },
    department: {
        type: String,
        default:"none"
    },
    semester: {
        type: Number,
        required: true,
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

    lastModifiedBy: { 
        type: String, 
        default: 'no', 
        required: [true, "createdBy is required"] 
    },
});


module.exports = mongoose.model("Education_Info", eduInfoSchema);
