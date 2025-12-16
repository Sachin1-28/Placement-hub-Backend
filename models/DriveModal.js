const mongoose = require('mongoose');

const eligibleSchema = new mongoose.Schema({
    eligibleStudent: {
      type: mongoose.Schema.Types.ObjectId,
      ref: "PlacementRegister",
    },
    verification: {
      type: String,
      enum: ["approved", "reject"],
      default: "approved", 
    },
   
  });
  

  const roundSchema = new mongoose.Schema({
    roundName: {
      type: String,
      required: [true, "Round Name is required"],
    },
    roundDescription: {
      type: String,
      required: [true, "Round Description is required"],
    },
    roundDate: {
      type: Date,
      required: [true, "Round Date is required"],
    },
    selectedStudents: [{
      type: mongoose.Schema.Types.ObjectId,
      ref: "PlacementRegister",
    }]
  });

const DriveSchema = new mongoose.Schema({
    driveId: {
        type: String,
        required: true,
    },
    driveTitle: {
        type: String,
        required: true,
    },
    companyName: {
        type: String,
        required: [true, "Company Name is required"]
    },
    heldOn: {
        type: Date,
        required: [true, "Date is required"]
    },
   
    startTime: {
        type: String,
        required: [true, "Time is required"]
    },
    endTime: {
        type: String,
        required: [true, "Time is required"]
    },
    location: {
        type: String,
        required: [true, "Location is required"]
    },
    eligibilityDepartment: [{
        type: String,
        required: [true, "Eligibility Department is required"]
    }],
    eligibilityCgpa: {
        type: Number,
    },
    eligibilityYear: [{
        type: Number, 
      }],
    salaryPackage: {
        type: String,
        required: [true, "Salary Package is required"]
    },
    applicationDeadline: {
        type: Date,
        required: [true, "Application Deadline is required"]
    },
    contactPerson: {
        type: String,
        required: [true, "Contact person is required"]
    },
    contactEmail: {
        type: String,
        required: [true, "Contact Email is required"]
    },
    contactPhoneNumber: {
        type: String,
        required: [true, "Contact Phone Number is required"]
    },
    jobDescription: {
        type: String,
        required: [true, "Job Description is required"]
    },
    institution:
    {
      type: mongoose.Schema.Types.ObjectId,
      ref: "Institution",
    },
    rounds: [roundSchema],  

    eligibleCandidates:[eligibleSchema],
    eligibleCandidateCount: {
        type: Number,
        default: 0,
    },
    hasHistoryOfArrears: {
        type: String,
        enum: ['yes', 'no'],
    },
    totalArrears: {
        type: Number,
    },
    currentArrears: {
        type: Number,
    },
    clearedArrears: {
        type: Number,
    },


    hslcPercentageCriteria: {
        type: Number, 
      },
      sslcPercentageCriteria: {
        type: Number,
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
    modifiedBy: { 
        type: String, 
    },
    notIntrest: [{
        type: mongoose.Schema.Types.ObjectId,
        ref: "PlacementRegister",
      }],
});

module.exports = mongoose.model("Drive-demo", DriveSchema);
