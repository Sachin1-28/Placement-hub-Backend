const Education_Info = require("../models/EducationInfoModal");

exports.createEducation_Info = async (req, res) => {
  try {
    const { graduate,degree,department,semester } = req.body;

    const existingDepartment = await Education_Info.findOne({ department })

    if (existingDepartment) {
      return res
        .status(403)
        .json({ message: [{ key: 'error', value: 'Department already exists' }] })
    }
    
    if (!graduate || !degree || !semester) {
      return res.status(400).json({
        message: [{ key: "error", value: "Required fields" }],
      });
    }

    const newEducationInfo = new Education_Info({
      graduate,
      degree,
      department,
      semester,
      createdBy:req.user.email
    });

    await newEducationInfo.save();

    return res.status(201).json({
      message: [
        {
          key: "Success",
          value: "Education Info Added Successfully",
        },
      ],
    });
  } catch (error) {
    console.error("Error creating Education Info:", error);
    return res.status(500).json({
      message: [{ key: "error", value: "Internal server error" }],
    });
  }
};

exports.getAllEducationInfo = async (req, res) => {
    try {
      const educationInfo = await Education_Info.find();
  
      return res.status(200).json({
        message: [{ key: 'success', value: 'Education Info Retrieved successfully' }],
        getAllEducationInfo: educationInfo,
      });
    } catch (error) {
      return res.status(500).json({ message: [{ key: 'error', value: 'Internal server error' }] });
    }
  };


  exports.getEducationInfoById = async (req, res) => {
    const { id } = req.params;
    try {
      const educationInfo = await Education_Info.findById(id);
  
      if (!educationInfo) {
        return res.status(404).json({ message: [{ key: 'error', value: 'Education Info not found' }] });
      }
     
      return res.status(200).json({
        message: [{ key: 'success', value: 'Education Info retrieved Id Based successfully' }],
        educationInfoById: educationInfo
      });
    } catch (error) {
      console.error("Error retrieving education Info by ID:", error);
      return res.status(500).json({ message: [{ key: 'error', value: 'Internal server error' }] });
    }
  };

  exports.updateEducationInfo = async (req, res) => {
    try {
      const { id } = req.params;
      const { graduate,degree, department,semester } = req.body;
  
      if (!degree || !semester) {
        return res.status(400).json({
          message: [{ key: "error", value: "Required fields" }],
        });
      }
  
      const updatedEducationInfo = await Education_Info.findByIdAndUpdate(
        id,
        { graduate,degree, department,semester,
          lastModifiedBy:req.user.email

         }
            );
  
      if (!updatedEducationInfo) {
        return res.status(404).json({
          message: [{ key: "error", value: "Education Info not found" }],
        });
      }
  
      return res.status(200).json({
        message: [
          {
            key: "Success",
            value: "Education Info Updated Successfully",
          },
        ]});
    } catch (error) {
      console.error("Error editing Education Info:", error);
      return res.status(500).json({
        message: [{ key: "error", value: "Internal server error" }],
      });
    }
  };  

  exports.deleteEducationInfo = async (req, res) => {
    const { id } = req.params;
  
    try {
      const educationInfo = await Education_Info.findById(id);
  
      if (!educationInfo) {
        return res.status(404).json({ message: [{ key: "error", value: "Education Info not found" }] });
      }
        await Education_Info.findByIdAndDelete(id);
  
      return res.status(200).json({ message: [{ key: "success", value: "Education Info deleted successfully" }] });
    } catch (error) {
      console.error("Error deleting Education Info:", error);
      return res.status(500).json({ message: [{ key: "error", value: "Internal server error" }] });
    }
  };





  exports.updateDrive = async (req, res) => {
    try {
      const driveId = req.params.id;
      const {
        driveTitle,
        companyName,
        heldOn,
        time,
        location,
        eligibilityCriteria,
        salaryPackage,
        applicationDeadline,
        contactPerson,
        contactEmail,
        contactPhoneNumber,
        jobDescription,
      } = req.body;
  
      const institution = req.user.institution._id;
  
      // Find the existing drive by ID
      const existingDrive = await Drive.findOne({ driveId, institution });
      if (!existingDrive) {
        return res.status(404).json({
          message: [{ key: "error", value: "Drive not found" }],
        });
      }
  
      // Update drive details
      existingDrive.driveTitle = driveTitle;
      existingDrive.companyName = companyName;
      existingDrive.heldOn = heldOn;
      existingDrive.time = time;
      existingDrive.location = location;
      existingDrive.eligibilityCriteria = eligibilityCriteria;
      existingDrive.salaryPackage = salaryPackage;
      existingDrive.applicationDeadline = applicationDeadline;
      existingDrive.contactPerson = contactPerson;
      existingDrive.contactEmail = contactEmail;
      existingDrive.contactPhoneNumber = contactPhoneNumber;
      existingDrive.jobDescription = jobDescription;
  
      // Process eligibility criteria
      const criteriaArray = Array.isArray(eligibilityCriteria) ? eligibilityCriteria : [eligibilityCriteria];
      let numericCriteria = [];
      let departmentCriteria = [];
      criteriaArray.forEach(criteria => {
        if (!isNaN(parseFloat(criteria))) {
          numericCriteria.push(parseFloat(criteria));
        } else {
          departmentCriteria.push(criteria);
        }
      });
  
      // Build query based on eligibility criteria
      const query = { institution };
      if (departmentCriteria.length > 0) {
        query.department = { $in: departmentCriteria };
      }
      if (numericCriteria.length > 0) {
        query.$or = numericCriteria.map(cgpaCriteria => ({
          $or: [
            { 'educationalBackground.undergraduate.currentGpaPercentage': { $gte: cgpaCriteria } },
            { 'educationalBackground.postgraduate.currentGpaPercentage': { $gte: cgpaCriteria } },
            { 'educationalBackground.diploma.currentGpaPercentage': { $gte: cgpaCriteria } }
          ]
        }));
      }
  
      // Find eligible placement registrations and send emails
      const eligibleRegistrations = await PlacementRegister.find(query);
      if (eligibleRegistrations.length > 0) {
        const emailPromises = eligibleRegistrations.map(async (registration) => {
          const emailBody = `<p>Dear ${registration.firstName} ${registration.lastName},</p>
                             <p>We are pleased to inform you about an updated drive: ${driveTitle} by ${companyName}.</p>
                             <p>Details:</p>
                             <p>Held On: ${heldOn}</p>
                             <p>Time: ${time}</p>
                             <p>Location: ${location}</p>
                             <p>Eligibility Criteria: ${eligibilityCriteria.join(', ')}</p>
                             <p>Salary Package: ${salaryPackage}</p>
                             <p>Application Deadline: ${applicationDeadline}</p>
                             <p>Contact Person: ${contactPerson}</p>
                             <p>Contact Email: ${contactEmail}</p>
                             <p>Contact Phone: ${contactPhoneNumber}</p>
                             <p>Job Description: ${jobDescription}</p>
                             <p>Best regards,</p>
                             <p>${companyName}</p>`;
  
          await sendEmail(registration.email, `Updated Drive: ${driveTitle}`, emailBody);
        });
  
        await Promise.all(emailPromises);
      }
  
      // Save the updated drive to the database
      await existingDrive.save();
  
      return res.status(200).json({
        message: [{ key: "Success", value: "Drive updated successfully and emails sent to eligible candidates" }],
      });
  
    } catch (error) {
      console.error("Error updating drive:", error);
      return res.status(500).json({
        message: [{ key: "Error", value: "Internal server error" }],
      });
    }
  };