const mongoose = require('mongoose');

// education info
const postgraduateSchema = new mongoose.Schema({
    collegeName: { type: String },
    degree: { type: String },
    department: { type: String },
    graduationYear: { type: Number },
    currentGpaPercentage: { type: Number },
    marksheet: [{
        semesterMarksheet: String, // URL for this specific semester
        gpa: Number // GPA for this specific semester
      }],
      hasHistoryOfArrears: { type: String ,default:'no'},
      currentArrears: { type: Number,default:0 },
    clearedArrears: { type: Number,default:0 },
    totalArrears: { type: Number ,default:0},

});

const undergraduateSchema = new mongoose.Schema({
    collegeName: { type: String },
    degree: { type: String },
    department: { type: String },
    graduationYear: { type: Number },
    currentGpaPercentage: { type: Number },
    marksheet: [{
        semesterMarksheet: String, // URL for this specific semester
        gpa: Number // GPA for this specific semester
      }],
    hasHistoryOfArrears: { type: String ,default:'no'},
    currentArrears: { type: Number,default:0 },
    clearedArrears: { type: Number,default:0 },
    totalArrears: { type: Number ,default:0},

});

const hslcSchema = new mongoose.Schema({  //12 th
    schoolName: { type: String },
    yearOfPassing: { type: Number },
    twelfthMarksheet: { type: String },
    percentage:{type:Number}
});

const sslcSchema = new mongoose.Schema({   //10 th
    schoolName: { type: String },
    yearOfPassing: { type: Number },
    tenthMarksheet: { type: String },
    percentage:{type:Number}

});

const diplomaSchema = new mongoose.Schema({
    collegeName: { type: String },
    degree: { type: String },
    department: { type: String },
    graduationYear: { type: Number },
    currentGpaPercentage: { type: Number },
    marksheet: [{
        semesterMarksheet: String, // URL for this specific semester
        gpa: Number // GPA for this specific semester
      }],
      hasHistoryOfArrears: { type: String ,default:'no'},
      currentArrears: { type: Number,default:0 },
      clearedArrears: { type: Number,default:0 },
      totalArrears: { type: Number ,default:0},
});
// internShip details
const internshipsSchema = new mongoose.Schema([{
    jobTitle: { type: String },
    companyName: { type: String },
    location: { type: String },
    startDate: { type: Date },
    endDate: { type: Date },
    responsibilitiesAchievements: { type: String },
    projectsWorkedOn: { type: String },
}]);

const skillsetSchema = new mongoose.Schema([{
    programmingLanguages: [{ type: String }],
    toolsTechnologies: [{ type: String }],
    others: [{ type: String }],
    softSkills: [{ type: String }],
    areaOfInterest:[{type:String}]
}]);


// Acadamic Project
const academicProjectsSchema = new mongoose.Schema([{
    projectTitle: { type: String },
    description: { type: String },
    technologiesUsed: [{ type: String }],
    roleInProject: { type: String },
    duration: { type: String },
    gitHubUrl: { type: String },
}]);

const personalProjectsSchema = new mongoose.Schema([{
    projectTitle: { type: String },
    description: { type: String },
    technologiesUsed: [{ type: String }],
    gitHubUrl: { type: String },
    duration: { type: String },

}]);


// Certificatiions
const certificationsSchema = new mongoose.Schema([{
    certificationName: { type: String },
    issuingOrganization: { type: String },
    startDate: { type: Date },
    endDate: { type: Date },
}]);

const onlineCourseSchema = new mongoose.Schema([{
    courseName: { type: String },
    platform: { type: String },
    startDate: { type: Date },
    endDate: { type: Date },
}]);


// Main Schema
const educationalBackgroundSchema = new mongoose.Schema({
    hslc: hslcSchema,
    sslc: sslcSchema,
    undergraduate: undergraduateSchema,
    postgraduate: postgraduateSchema,
    diploma: diplomaSchema,

});

const professionalExperienceSchema = new mongoose.Schema({
    internships: [internshipsSchema],
    skillset: skillsetSchema,
});

const projectExecutionSchema = new mongoose.Schema({
    academicProjects: [academicProjectsSchema],
    personalProjects: [personalProjectsSchema],
});

const certificationsCoursesSchema = new mongoose.Schema({
    certifications: [certificationsSchema],
    onlineCourses: [onlineCourseSchema],
});

const achievementsSchema = new mongoose.Schema({
    name: { type: String },
        type: { type: String }, 
        heldOn: { type: Date }
});

const socialMediasSchema = new mongoose.Schema({
    linkedInProfileUrl: { type: String },
    personalWebsiteUrl: { type: String }, 
    gitHubUrl: { type: String }

});

const placementRegisterSchema = new mongoose.Schema({
    firstName: { type: String,required:true },
    rollno: { type: Number,required:true },

    lastName: { type: String,required:true },
    dob: { type: Date,required:true },
    gender: { type: String,required:true },
    email: {
        type: String,
        // required: [true, "Your email address is required"],
        // unique: true,
        // lowercase: true,
        // validate: (value) => {
        //     return validator.isEmail(value);
        // }
    },
    alternateEmail: {
        type: String,
    },  
    institution:  // AdminAddBySuperAdmin only use
    {
      type: mongoose.Schema.Types.ObjectId,
      ref: "Institution",
    },
    phone: { type: String,required:true },
    address: { type: String,required:true },
    degree: { type: String,required:true },
    department: { type: String,required:true },
    year: { type: Number,required:true },

    educationalBackground: educationalBackgroundSchema,
    professionalExperience: professionalExperienceSchema,
    projectExecution: projectExecutionSchema,
    certificationsCourses: certificationsCoursesSchema,
    achievements:[achievementsSchema],
    socialMedias:socialMediasSchema,
    summary :{type:String},
    verification: {
        type: String,
        enum: ["verify", "register","reject","confirm"],
        default: "register", 
    },
    resume: { type: String },

    lastModifiedBy: { type: String, },
    lastModifiedOn: { type: Date, default: Date.now },
    levelOne: { type: String, },
    levelTwo: { type: String },
    levelThree: { type: String },
    // selectedResume: { type: String, required: true }, // Added this field
    pdfUrl: { type: String },

 

});

module.exports = mongoose.model('PlacementRegister', placementRegisterSchema);
