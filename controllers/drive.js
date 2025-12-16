const Drive = require("../models/DriveModal");
const PlacementRegister = require("../models/PlacementRegisterModal");
const SelectedCandidatesModel = require("../models/SelectedCandidatesModel");
const { sendEmail } = require("../utils/sendEmail");

exports.createDrive = async (req, res) => {
  try {
    const {
      driveTitle,
      companyName,
      heldOn,
      startTime,
      endTime,
      location,
      eligibilityDepartment,
      eligibilityCgpa,
      salaryPackage,
      eligibilityYear,
      applicationDeadline,
      contactPerson,
      contactEmail,
      contactPhoneNumber,
      jobDescription,
      hasHistoryOfArrears,
      totalArrears,
      clearedArrears,
      currentArrears,
      hslcPercentageCriteria, 
      sslcPercentageCriteria,
      rounds 
    } = req.body;

    const institution = req.user.institution._id;

    let departmentCriteria = [];
    if (eligibilityDepartment) {
      departmentCriteria = Array.isArray(eligibilityDepartment)
        ? eligibilityDepartment
        : eligibilityDepartment.split(',').map(dep => dep.trim());
    }

    let yearCriteria = [];
    if (eligibilityYear) {
      yearCriteria = Array.isArray(eligibilityYear)
        ? eligibilityYear
        : eligibilityYear.split(',').map(year => parseInt(year.trim()));
    }

    let cgpaCriteria = null;
    if (eligibilityCgpa !== undefined && eligibilityCgpa !== null && eligibilityCgpa !== '') {
      cgpaCriteria = parseFloat(eligibilityCgpa);
      if (isNaN(cgpaCriteria)) {
        return res.status(400).json({
          message: [{ key: "error", value: "Invalid CGPA value" }],
        });
      }
    }

    const query = { institution };

    if (departmentCriteria.length > 0) {
      query.department = { $in: departmentCriteria };
    }
    if (yearCriteria.length > 0) {
      query.year = { $in: yearCriteria };
    }

    const eligibleRegistrations = await PlacementRegister.find(query);

    let emailPromises = [];
    let eligibleCandidates = [];

    if (eligibleRegistrations.length > 0) {
      emailPromises = eligibleRegistrations.map(async (registration) => {
        let cgpaMet = true;
        let arrearsMet = true;
        let hslcMet = true;
        let sslcMet = true;
        let matchedDepartments = [];

        departmentCriteria.forEach(department => {
          if (registration.department === department) {
            matchedDepartments.push(department);

            let education = null;
            if (registration.educationalBackground.undergraduate && registration.educationalBackground.undergraduate.department === department) {
              education = registration.educationalBackground.undergraduate;
            } else if (registration.educationalBackground.postgraduate && registration.educationalBackground.postgraduate.department === department) {
              education = registration.educationalBackground.postgraduate;
            } else if (registration.educationalBackground.diploma && registration.educationalBackground.diploma.department === department) {
              education = registration.educationalBackground.diploma;
            }

            if (education) {
              if (cgpaCriteria !== null) {
                cgpaMet = education.currentGpaPercentage >= cgpaCriteria;
              }

              if (hslcPercentageCriteria !== undefined && registration.educationalBackground.hslc) {
                hslcMet = registration.educationalBackground.hslc.percentage >= hslcPercentageCriteria;
              }

              if (sslcPercentageCriteria !== undefined && registration.educationalBackground.sslc) {
                sslcMet = registration.educationalBackground.sslc.percentage >= sslcPercentageCriteria;
              }

              if (hasHistoryOfArrears === 'yes') {
                arrearsMet = education.hasHistoryOfArrears === 'yes' &&
                             (totalArrears !== undefined ? education.totalArrears <= totalArrears : true) &&
                             (clearedArrears !== undefined ? education.clearedArrears >= clearedArrears : true) &&
                             (currentArrears !== undefined ? education.currentArrears <= currentArrears : true);
              } else if (hasHistoryOfArrears === 'no') {
                arrearsMet = education.hasHistoryOfArrears === 'no';
              } else {
                arrearsMet = true;
              }
            }
          }
        });

        if (cgpaMet && arrearsMet && hslcMet && sslcMet && matchedDepartments.length > 0) {
          eligibleCandidates.push({
            eligibleStudent: registration._id,
            verification: "approved",
          });

          const emailBody = `<p>Dear ${registration.firstName} ${registration.lastName},</p>
                             <p>We are pleased to inform you about a new drive: ${driveTitle} by ${companyName}.</p>
                             <p>Details:</p>
                             <p>Held On: ${heldOn}</p>
                             <p>Time: ${startTime} to ${endTime}</p>
                             <p>Location: ${location}</p>
                             <p>Eligibility Criteria: Departments - ${matchedDepartments.join(', ')}, CGPA - ${cgpaCriteria}, Arrears History - ${hasHistoryOfArrears}, Total Arrears - ${totalArrears}, Cleared Arrears - ${clearedArrears}, Current Arrears - ${currentArrears}</p>
                             <p>Salary Package: ${salaryPackage}</p>
                             <p>Application Deadline: ${applicationDeadline}</p>
                             <p>Contact Person: ${contactPerson}</p>
                             <p>Contact Email: ${contactEmail}</p>
                             <p>Contact Phone: ${contactPhoneNumber}</p>
                             <p>Job Description: ${jobDescription}</p>
                             <!-- Rounds Table -->
    <h3>Rounds</h3>
    <table style="width:100%; border-collapse: collapse; margin-top: 20px;">
        <thead>
            <tr>
                <th style="border: 1px solid #ddd; padding: 8px;">Round Name</th>
                <th style="border: 1px solid #ddd; padding: 8px;">Round Description</th>
                <th style="border: 1px solid #ddd; padding: 8px;">Round Date</th>
            </tr>
        </thead>
        <tbody>
            ${rounds.map(round => `
            <tr>
                <td style="border: 1px solid #ddd; padding: 8px;">${round.roundName}</td>
                <td style="border: 1px solid #ddd; padding: 8px;">${round.roundDescription}</td>
                <td style="border: 1px solid #ddd; padding: 8px;">${new Date(round.roundDate).toDateString()}</td>
            </tr>
            `).join('')}
        </tbody>
    </table>
                             <p>Best regards,</p>
                             <p>${companyName}</p>`;

          await sendEmail(registration.email, `New Drive: ${driveTitle}`, emailBody);
        }
      });

      await Promise.all(emailPromises);
    }

    const contactEmailBody = `<p>Dear ${contactPerson},</p>
                              <p>A new drive has been created: ${driveTitle} by ${companyName}.</p>
                              <p>Details:</p>
                              <p>Held On: ${heldOn}</p>
                             <p>Time: ${startTime} to ${endTime}</p>
                              <p>Location: ${location}</p>
                              <p>Eligibility Criteria: Departments - ${departmentCriteria.join(', ')}, CGPA - ${cgpaCriteria}, Arrears History - ${hasHistoryOfArrears}, Total Arrears - ${totalArrears}, Cleared Arrears - ${clearedArrears}, Current Arrears - ${currentArrears}</p>
                              <p>Salary Package: ${salaryPackage}</p>
                              <p>Application Deadline: ${applicationDeadline}</p>
                              <p>Contact Person: ${contactPerson}</p>
                              <p>Contact Email: ${contactEmail}</p>
                              <p>Contact Phone: ${contactPhoneNumber}</p>
                              <p>Job Description: ${jobDescription}</p>
                              <!-- Rounds Table -->
    <h3>Rounds</h3>
    <table style="width:100%; border-collapse: collapse; margin-top: 20px;">
        <thead>
            <tr>
                <th style="border: 1px solid #ddd; padding: 8px;">Round Name</th>
                <th style="border: 1px solid #ddd; padding: 8px;">Round Description</th>
                <th style="border: 1px solid #ddd; padding: 8px;">Round Date</th>
            </tr>
        </thead>
        <tbody>
            ${rounds.map(round => `
            <tr>
                <td style="border: 1px solid #ddd; padding: 8px;">${round.roundName}</td>
                <td style="border: 1px solid #ddd; padding: 8px;">${round.roundDescription}</td>
                <td style="border: 1px solid #ddd; padding: 8px;">${new Date(round.roundDate).toDateString()}</td>
            </tr>
            `).join('')}
        </tbody>
    </table>
                              <p>Best regards,</p>
                              <p>${companyName}</p>`;

    await sendEmail(contactEmail, `New Drive Created: ${driveTitle}`, contactEmailBody);

    const lastDrive = await Drive.findOne().sort({ driveId: -1 }).limit(1);
    let driveId = 'Drive001';

    if (lastDrive && lastDrive.driveId) {
      const lastIdMatch = lastDrive.driveId.match(/Drive(\d+)/);
      if (lastIdMatch && lastIdMatch[1]) {
        const lastIdNumericPart = parseInt(lastIdMatch[1], 10);
        if (!isNaN(lastIdNumericPart)) {
          driveId = 'Drive' + String(lastIdNumericPart + 1).padStart(3, '0');
        }
      }
    }

    const newDrive = new Drive({
      driveId,
      driveTitle,
      companyName,
      heldOn,
      startTime,
      endTime,
      location,
      eligibilityDepartment: departmentCriteria,
      eligibilityCgpa: cgpaCriteria,
      salaryPackage,
      eligibilityYear: yearCriteria,
      applicationDeadline,
      contactPerson,
      contactEmail,
      contactPhoneNumber,
      jobDescription,
      institution,
      createdBy: req.user.email,
      eligibleCandidates,
      eligibleCandidateCount: eligibleCandidates.length,
      hasHistoryOfArrears, 
      totalArrears: totalArrears,        
      clearedArrears: clearedArrears,
      currentArrears: currentArrears,
      hslcPercentageCriteria: hslcPercentageCriteria,  
      sslcPercentageCriteria: sslcPercentageCriteria,
      rounds: rounds || [],
      createdBy:req.user.email,
      createdAt: new Date()

    });

    await newDrive.save();

    return res.status(201).json({
      message: [{ key: "Success", value: "Drive Added Successfully and emails sent to eligible candidates" }],
    });

  } catch (error) {
    console.error("Error creating drive:", error);
    return res.status(500).json({
      message: [{ key: "Error", value: "Internal server error" }],
    });
  }
};



// verification based eligibility Student

exports.updateDriveWithNotInterestedStudent = async (req, res) => {
  try {
    const { id } = req.params;
    const { studentIds } = req.body; 

    const drive = await Drive.findById(id);

    if (!drive) {
      return res.status(404).json({
        message: [{ key: "error", value: "Drive not found" }],
      });
    }

    studentIds.forEach((studentId) => {
      const candidateIndex = drive.eligibleCandidates.findIndex(candidate =>
        candidate.eligibleStudent.toString() === studentId
      );

      if (candidateIndex !== -1) {
        const [removedCandidate] = drive.eligibleCandidates.splice(candidateIndex, 1);

        drive.notIntrest.push(removedCandidate.eligibleStudent);
      }
    });

    drive.eligibleCandidateCount = drive.eligibleCandidates.length;

    await drive.save();

    return res.status(200).json({
      message: [{ key: "success", value: "Students marked as not interested in the drive" }],
    });
  } catch (error) {
    console.error("Error updating drive:", error);
    return res.status(500).json({
      message: [{ key: "error", value: "Internal server error" }],
    });
  }
};



exports.updateRoundSelection = async (req, res) => {
  try {
    const { driveId } = req.params;
    const { selectedStudents,roundId } = req.body;
    if (!Array.isArray(selectedStudents) || selectedStudents.length === 0) {
      return res.status(400).json({
        message: [{ key: "error", value: "Selected students array is required and cannot be empty" }],
      });
    }

    const drive = await Drive.findOne({ _id: driveId });

    if (!drive) {
      return res.status(404).json({
        message: [{ key: "error", value: "Drive not found" }],
      });
    }

    const round = drive.rounds.id(roundId);

    if (!round) {
      return res.status(404).json({
        message: [{ key: "error", value: "Round not found" }],
      });
    }

    // Update the selected students for the round
    round.selectedStudents = selectedStudents;

    await drive.save();

    return res.status(200).json({
      message: [{ key: "Success", value: "Round selection updated successfully" }],
      updatedRound: round
    });

  } catch (error) {
    console.error("Error updating round selection:", error);
    return res.status(500).json({
      message: [{ key: "Error", value: "Internal server error" }],
    });
  }
};


exports.getAllDriveInfo = async (req, res) => {
    try {
      const driveInfo = await Drive.find().populate('eligibleCandidates').populate('institution');
  
      return res.status(200).json({
        message: [{ key: 'success', value: 'Drive Details Retrieved successfully' }],
        getAllDrive: driveInfo,
      });
    } catch (error) {
      return res.status(500).json({ message: [{ key: 'error', value: 'Internal server error' }] });
    }
  };


  exports.getdriveInfoById = async (req, res) => {
    const { id } = req.params;
    try {
      const driveInfo = await Drive.findById(id).populate('eligibleCandidates.eligibleStudent').populate('institution');
  
      if (!driveInfo) {
        return res.status(404).json({ message: [{ key: 'error', value: 'Drive is not found' }] });
      }
     
      return res.status(200).json({
        message: [{ key: 'success', value: 'Drive retrieved Id Based successfully' }],
        driveInfoById: driveInfo
      });
    } catch (error) {
      console.error("Error retrieving Drive by ID:", error);
      return res.status(500).json({ message: [{ key: 'error', value: 'Internal server error' }] });
    }
  };

exports.updateDrive = async (req, res) => {
  const { id } = req.params; 

  try {
    const {
      driveTitle,
      companyName,
      heldOn,
      time,
      location,
      eligibilityDepartment,
      eligibilityCgpa,
      salaryPackage,
      eligibilityYear,
      applicationDeadline,
      contactPerson,
      contactEmail,
      contactPhoneNumber,
      jobDescription,
      hasHistoryOfArrears,
      totalArrears,
      clearedArrears,
      currentArrears,
      hslcPercentageCriteria,
      sslcPercentageCriteria,
      rounds
    } = req.body;

    const institution = req.user.institution._id;

    const existingDrive = await Drive.findById(id);
    if (!existingDrive) {
      return res.status(404).json({ message: [{ key: "error", value: "Drive not found" }] });
    }

    let departmentCriteria = [];
    if (eligibilityDepartment) {
      departmentCriteria = Array.isArray(eligibilityDepartment)
        ? eligibilityDepartment
        : eligibilityDepartment.split(',').map(dep => dep.trim());
    }

    let yearCriteria = [];
    if (eligibilityYear) {
      yearCriteria = Array.isArray(eligibilityYear)
        ? eligibilityYear
        : eligibilityYear.split(',').map(year => parseInt(year.trim()));
    }

    let cgpaCriteria = null;
    if (eligibilityCgpa !== undefined && eligibilityCgpa !== null && eligibilityCgpa !== '') {
      cgpaCriteria = parseFloat(eligibilityCgpa);
      if (isNaN(cgpaCriteria)) {
        return res.status(400).json({
          message: [{ key: "error", value: "Invalid CGPA value" }],
        });
      }
    }

    const query = { institution };
    if (departmentCriteria.length > 0) {
      query.department = { $in: departmentCriteria };
    }
    if (yearCriteria.length > 0) {
      query.year = { $in: yearCriteria };
    }

    const eligibleRegistrations = await PlacementRegister.find(query);
    let emailPromises = [];
    let eligibleCandidates = [];

    if (eligibleRegistrations.length > 0) {
      emailPromises = eligibleRegistrations.map(async (registration) => {
        let cgpaMet = true;
        let arrearsMet = true;
        let hslcMet = true;
        let sslcMet = true;
        let matchedDepartments = [];

        departmentCriteria.forEach(department => {
          if (registration.department === department) {
            matchedDepartments.push(department);

            let education = null;
            if (registration.educationalBackground.undergraduate && registration.educationalBackground.undergraduate.department === department) {
              education = registration.educationalBackground.undergraduate;
            } else if (registration.educationalBackground.postgraduate && registration.educationalBackground.postgraduate.department === department) {
              education = registration.educationalBackground.postgraduate;
            } else if (registration.educationalBackground.diploma && registration.educationalBackground.diploma.department === department) {
              education = registration.educationalBackground.diploma;
            }

            if (education) {
              if (cgpaCriteria !== null) {
                cgpaMet = education.currentGpaPercentage <= cgpaCriteria;
              }

              if (hslcPercentageCriteria !== undefined && registration.educationalBackground.hslc) {
                hslcMet = registration.educationalBackground.hslc.percentage >= hslcPercentageCriteria;
              }

              if (sslcPercentageCriteria !== undefined && registration.educationalBackground.sslc) {
                sslcMet = registration.educationalBackground.sslc.percentage >= sslcPercentageCriteria;
              }

              if (hasHistoryOfArrears === 'yes') {
                arrearsMet = education.hasHistoryOfArrears === 'yes' &&
                             (totalArrears !== undefined ? education.totalArrears <= totalArrears : true) &&
                             (clearedArrears !== undefined ? education.clearedArrears >= clearedArrears : true) &&
                             (currentArrears !== undefined ? education.currentArrears <= currentArrears : true);
              } else if (hasHistoryOfArrears === 'no') {
                arrearsMet = education.hasHistoryOfArrears === 'no';
              } else {
                arrearsMet = true;
              }
            }
          }
        });

        if (cgpaMet && arrearsMet && hslcMet && sslcMet && matchedDepartments.length > 0) {
          eligibleCandidates.push({
            eligibleStudent: registration._id,
            verification: "approved",
          });

          const emailBody = `<p>Dear ${registration.firstName} ${registration.lastName},</p>
                             <p>We are pleased to inform you about the updated drive: ${driveTitle} by ${companyName}.</p>
                             <p>Details:</p>
                             <p>Held On: ${heldOn}</p>
                             <p>Time: ${time}</p>
                             <p>Location: ${location}</p>
                             <p>Eligibility Criteria: Departments - ${matchedDepartments.join(', ')}, CGPA - ${cgpaCriteria}, Arrears History - ${hasHistoryOfArrears}, Total Arrears - ${totalArrears}, Cleared Arrears - ${clearedArrears}, Current Arrears - ${currentArrears}</p>
                             <p>Salary Package: ${salaryPackage}</p>
                             <p>Application Deadline: ${applicationDeadline}</p>
                             <p>Contact Person: ${contactPerson}</p>
                             <p>Contact Email: ${contactEmail}</p>
                             <p>Contact Phone: ${contactPhoneNumber}</p>
                             <p>Job Description: ${jobDescription}</p>
                             <!-- Rounds Table -->
                             <h3>Rounds</h3>
                             <table style="width:100%; border-collapse: collapse; margin-top: 20px;">
                                 <thead>
                                     <tr>
                                         <th style="border: 1px solid #ddd; padding: 8px;">Round Name</th>
                                         <th style="border: 1px solid #ddd; padding: 8px;">Round Description</th>
                                         <th style="border: 1px solid #ddd; padding: 8px;">Round Date</th>
                                     </tr>
                                 </thead>
                                 <tbody>
                                     ${rounds.map(round => 
                                     `<tr>
                                         <td style="border: 1px solid #ddd; padding: 8px;">${round.roundName}</td>
                                         <td style="border: 1px solid #ddd; padding: 8px;">${round.roundDescription}</td>
                                         <td style="border: 1px solid #ddd; padding: 8px;">${new Date(round.roundDate).toDateString()}</td>
                                     </tr>`).join('')}
                                 </tbody>
                             </table>
                             <p>Best regards,</p>
                             <p>${companyName}</p>`;

          await sendEmail(registration.email, `Updated Drive: ${driveTitle}`, emailBody);
        }
      });

      await Promise.all(emailPromises);
    }

    existingDrive.driveTitle = driveTitle || existingDrive.driveTitle;
    existingDrive.companyName = companyName || existingDrive.companyName;
    existingDrive.heldOn = heldOn || existingDrive.heldOn;
    existingDrive.time = time || existingDrive.time;
    existingDrive.location = location || existingDrive.location;
    existingDrive.eligibilityDepartment = departmentCriteria;
    existingDrive.eligibilityCgpa = cgpaCriteria;
    existingDrive.salaryPackage = salaryPackage || existingDrive.salaryPackage;
    existingDrive.eligibilityYear = yearCriteria;
    existingDrive.applicationDeadline = applicationDeadline || existingDrive.applicationDeadline;
    existingDrive.contactPerson = contactPerson || existingDrive.contactPerson;
    existingDrive.contactEmail = contactEmail || existingDrive.contactEmail;
    existingDrive.contactPhoneNumber = contactPhoneNumber || existingDrive.contactPhoneNumber;
    existingDrive.jobDescription = jobDescription || existingDrive.jobDescription;
    existingDrive.eligibleCandidates = eligibleCandidates;
    existingDrive.eligibleCandidateCount = eligibleCandidates.length;
    existingDrive.hasHistoryOfArrears = hasHistoryOfArrears || existingDrive.hasHistoryOfArrears;
    existingDrive.totalArrears = totalArrears || existingDrive.totalArrears;
    existingDrive.clearedArrears = clearedArrears || existingDrive.clearedArrears;
    existingDrive.currentArrears = currentArrears || existingDrive.currentArrears;
    existingDrive.hslcPercentageCriteria = hslcPercentageCriteria || existingDrive.hslcPercentageCriteria;
    existingDrive.sslcPercentageCriteria = sslcPercentageCriteria || existingDrive.sslcPercentageCriteria;
    existingDrive.rounds = rounds || existingDrive.rounds;
    existingDrive.modifiedBy = req.user.email;

    const contactEmailBody = `<p>Dear ${contactPerson},</p>
                              <p>The drive has been updated: ${driveTitle} by ${companyName}.</p>
                              <p>Details:</p>
                              <p>Held On: ${heldOn}</p>
                              <p>Time: ${time}</p>
                              <p>Location: ${location}</p>
                              <p>Eligibility Criteria: Departments - ${departmentCriteria.join(', ')}, CGPA - ${cgpaCriteria}, Arrears History - ${hasHistoryOfArrears}, Total Arrears - ${totalArrears}, Cleared Arrears - ${clearedArrears}, Current Arrears - ${currentArrears}</p>
                              <p>Salary Package: ${salaryPackage}</p>
                              <p>Application Deadline: ${applicationDeadline}</p>
                              <p>Contact Person: ${contactPerson}</p>
                              <p>Contact Email: ${contactEmail}</p>
                              <p>Contact Phone: ${contactPhoneNumber}</p>
                              <p>Job Description: ${jobDescription}</p>
                              <!-- Rounds Table -->
                              <h3>Rounds</h3>
                              <table style="width:100%; border-collapse: collapse; margin-top: 20px;">
                                  <thead>
                                      <tr>
                                          <th style="border: 1px solid #ddd; padding: 8px;">Round Name</th>
                                          <th style="border: 1px solid #ddd; padding: 8px;">Round Description</th>
                                          <th style="border: 1px solid #ddd; padding: 8px;">Round Date</th>
                                      </tr>
                                  </thead>
                                  <tbody>
                                      ${rounds.map(round => 
                                      `<tr>
                                          <td style="border: 1px solid #ddd; padding: 8px;">${round.roundName}</td>
                                          <td style="border: 1px solid #ddd; padding: 8px;">${round.roundDescription}</td>
                                          <td style="border: 1px solid #ddd; padding: 8px;">${new Date(round.roundDate).toDateString()}</td>
                                      </tr>`).join('')}
                                  </tbody>
                              </table>
                              <p>Best regards,</p>
                              <p>${companyName}</p>`;

    await sendEmail(contactEmail, `Updated Drive: ${driveTitle}`, contactEmailBody);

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


exports.deleteDrive = async (req, res) => {
    const { id } = req.params;
  
    try {
      const drives = await Drive.findById(id);
  
      if (!drives) {
        return res.status(404).json({ message: [{ key: "error", value: "Drive not found" }] });
      }
        await Drive.findByIdAndDelete(id);
  
      return res.status(200).json({ message: [{ key: "success", value: "Drive deleted successfully" }] });
    } catch (error) {
      console.error("Error deleting Drive:", error);
      return res.status(500).json({ message: [{ key: "error", value: "Internal server error" }] });
    }
  };


  exports.selectCandidates = async (req, res) => {
    try {
        const { drive, selectedCandidateIds, message } = req.body;

        if (!drive || !selectedCandidateIds || !Array.isArray(selectedCandidateIds)) {
            return res.status(400).json({ message: [{ key: "error", value: "Invalid input" }] });
        }

        const driveFind = await Drive.findById(drive);
        if (!driveFind) {
            return res.status(404).json({ message: [{ key: "error", value: "Drive not found" }] });
        }

        const existingDriveId = await SelectedCandidatesModel.findOne({ drive });
        if (existingDriveId) {
            return res.status(403).json({ message: [{ key: 'error', value: 'Drive already exists' }] });
        }

        const selectedCandidates = await PlacementRegister.find({
            _id: { $in: selectedCandidateIds }
        });

        if (selectedCandidates.length === 0) {
            return res.status(404).json({ message: [{ key: "error", value: "No selected candidates found" }] });
        }

        const selectedCandidateRecord = new SelectedCandidatesModel({
            drive,
            message,
            selectedCandidates: selectedCandidateIds,
            selectedCandidateCount: selectedCandidateIds.length,
            createdBy: req.user.email
        });

        await selectedCandidateRecord.save();

        if (!Array.isArray(driveFind.selectedCandidates)) {
            driveFind.selectedCandidates = [];
        }

        const emailPromises = selectedCandidates.map(async (candidate) => {
            const emailBody = `<p>Dear ${candidate.firstName} ${candidate.lastName},</p>
                               <p>Congratulations! You have been selected for the drive: ${driveFind.driveTitle} by ${driveFind.companyName}.</p>
                               <p>Details:</p>
                               <p>${message}</p>
                               <p>Held On: ${driveFind.heldOn}</p>
                               <p>Time: ${driveFind.startTime} to ${driveFind.endTime}</p>
                               <p>Location: ${driveFind.location}</p>
                               <p>Salary Package: ${driveFind.salaryPackage}</p>
                               <p>Contact Person: ${driveFind.contactPerson}</p>
                               <p>Job Description: ${driveFind.jobDescription}</p>
                               <p>Best regards,</p>
                               <p>${driveFind.companyName}</p>`;

            await sendEmail(candidate.email, `Congratulations! Selected for ${driveFind.driveTitle}`, emailBody);
        });

        await Promise.all(emailPromises);

        driveFind.selectedCandidates.push(selectedCandidateRecord._id);
        await driveFind.save();

        return res.status(200).json({
            message: [{ key: "Success", value: "Candidates selected and notified successfully" }],
        });

    } catch (error) {
        console.error("Error selecting candidates:", error);
        return res.status(500).json({
            message: [{ key: "Error", value: "Internal server error" }],
        });
    }
};


exports.getAllSelectedCandidates = async (req, res) => {
    try {
        const selectedCandidates = await SelectedCandidatesModel.find().populate("drive").populate("selectedCandidates");
        return res.status(200).json({
            message: [{ key: "Success", value: "Selected candidates retrieved successfully" }],
            getAllSelectedCandidates: selectedCandidates
        });
    } catch (error) {
        console.error("Error retrieving selected candidates:", error);
        return res.status(500).json({
            message: [{ key: "Error", value: "Internal server error" }],
        });
    }
};

exports.getSelectedCandidateById = async (req, res) => {
    try {
        const { id } = req.params;
        const selectedCandidate = await SelectedCandidatesModel.findById(id).populate("driveId").populate("selectedCandidates");
        if (!selectedCandidate) {
            return res.status(404).json({ message: [{ key: "error", value: "Selected candidate not found" }] });
        }
        return res.status(200).json({
            message: [{ key: "Success", value: "Selected candidate retrieved successfully" }],
            geyByIdSelectedCandidate: selectedCandidate
        });
    } catch (error) {
        console.error("Error retrieving selected candidate:", error);
        return res.status(500).json({
            message: [{ key: "Error", value: "Internal server error" }],
        });
    }
};

exports.deleteSelectedCandidateById = async (req, res) => {
    try {
        const { id } = req.params;
        const selectedCandidate = await SelectedCandidatesModel.findByIdAndDelete(id);
        if (!selectedCandidate) {
            return res.status(404).json({ message: [{ key: "error", value: "Selected candidate not found" }] });
        }
        return res.status(200).json({
            message: [{ key: "Success", value: "Selected candidate deleted successfully" }],
        });
    } catch (error) {
        console.error("Error deleting selected candidate:", error);
        return res.status(500).json({
            message: [{ key: "Error", value: "Internal server error" }],
        });
    }
};
