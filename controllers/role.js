const Role = require("../models/RoleModal");
const schedule = require('node-schedule');
const moment = require('moment-timezone');
const nodeSchedule = require('node-schedule');
const mongoose = require('mongoose');
const User_Access = require("../models/AddUserModal");
const PlacementRegister = require("../models/PlacementRegisterModal");

const { sendEmail } = require("../utils/sendEmail");
require("dotenv").config();

exports.createRole = async (req, res) => {
  try {
    const { role, module_manage,institution } = req.body;

    if (!role || !module_manage || module_manage.length === 0 || !institution) {
      return res.status(400).json({
        message: [{ key: "error", value: "Required fields" }],
      });
    }

    const newRole = new Role({
      role,
      module_manage,
      institution
    });

    await newRole.save();

    return res.status(201).json({
      message: [
        {
          key: "Success",
          value: "Role Added Successfully",
        },
      ],
    });
  } catch (error) {
    console.error("Error creating Role:", error);
    return res.status(500).json({
      message: [{ key: "error", value: "Internal server error" }],
    });
  }
};

exports.getAllRole = async (req, res) => {
    try {
      const roles = await Role.find().populate("institution");
  
      
      return res.status(200).json({
        message: [{ key: 'success', value: 'ROle Retrieved successfully' }],
        getAllRoles: roles,
      });
    } catch (error) {
      return res.status(500).json({ message: [{ key: 'error', value: 'Internal server error' }] });
    }
  };

  exports.getRoleById = async (req, res) => {
    const { id } = req.params;
    try {
      const role = await Role.findById(id).populate("institution");
  
      if (!role) {
        return res.status(404).json({ message: [{ key: 'error', value: 'Role not found' }] });
      }
     
      return res.status(200).json({
        message: [{ key: 'success', value: 'Role retrieved Id Based successfully' }],
        roleById: role
      });
    } catch (error) {
      console.error("Error retrieving Role by ID:", error);
      return res.status(500).json({ message: [{ key: 'error', value: 'Internal server error' }] });
    }
  };

  exports.updateRole = async (req, res) => {
    try {
      const { id } = req.params;
      const { role, module_manage, institution } = req.body;
  
      if (!role || !module_manage || !institution) {
        return res.status(400).json({
          message: [{ key: "error", value: "Required fields" }],
        });
      }
  
      const normalizedModuleManage = Array.isArray(module_manage) ? module_manage : [module_manage];
  
      if (normalizedModuleManage.length === 0) {
        return res.status(400).json({
          message: [{ key: "error", value: "Module manage cannot be empty" }],
        });
      }
  
      const updatedRole = await Role.findByIdAndUpdate(
        id,
        { role, module_manage: normalizedModuleManage, institution },
        { new: true } 
      );
  
      console.log("updatedRole", JSON.stringify(updatedRole, null, 2));
  
      if (!updatedRole) {
        return res.status(404).json({
          message: [{ key: "error", value: "Role not found" }],
        });
      }
  
      return res.status(200).json({
        message: [
          {
            key: "Success",
            value: "Role Updated Successfully",
          },
        ],
        role: updatedRole,
      });
    } catch (error) {
      console.error("Error editing Role:", error);
      return res.status(500).json({
        message: [{ key: "error", value: "Internal server error" }],
      });
    }
  };
  
  
  exports.deleteRole = async (req, res) => {
    const { id } = req.params;
  
    try {
      const roles = await Role.findById(id);
  
      if (!roles) {
        return res.status(404).json({ message: [{ key: "error", value: "Role not found" }] });
      }
        await Role.findByIdAndDelete(id);
  
      return res.status(200).json({ message: [{ key: "success", value: "Role deleted successfully" }] });
    } catch (error) {
      console.error("Error deleting role:", error);
      return res.status(500).json({ message: [{ key: "error", value: "Internal server error" }] });
    }
  };



  
  exports.updateRoleiInTime = async (req, res) => {
    try {
      const { id } = req.params;
      const { role, module_manage, institution, startDate, startTime, endDate, endTime, remove_submodules } = req.body;
  
      if (!role || !module_manage || !institution || !startDate || !startTime || !endDate || !endTime || !remove_submodules) {
        return res.status(400).json({
          message: [{ key: "error", value: "Required fields" }],
        });
      }
  
      const startRemovalDateTime = `${startDate} ${startTime}`;
      const endRemovalDateTime = `${endDate} ${endTime}`;
      const istStartRemovalTime = moment.tz(startRemovalDateTime, 'Asia/Kolkata').toISOString();
      const istEndRemovalTime = moment.tz(endRemovalDateTime, 'Asia/Kolkata').toISOString();
      const normalizedModuleManage = Array.isArray(module_manage) ? module_manage : [module_manage];
  
      if (normalizedModuleManage.length === 0) {
        return res.status(400).json({
          message: [{ key: "error", value: "Module manage cannot be empty" }],
        });
      }
  
      const updatedRole = await Role.findByIdAndUpdate(
        id,
        { role, module_manage: normalizedModuleManage, institution, startRemovalTime: istStartRemovalTime, endRemovalTime: istEndRemovalTime, remove_submodules },
        { new: true }
      );
  
      if (!updatedRole) {
        return res.status(404).json({
          message: [{ key: "error", value: "Role not found" }],
        });
      }
  
      // Fetch users in User_Access and PlacementRegister for start time emails
      const usersInUserAccess = await User_Access.find({
        role: updatedRole._id,
        institution: updatedRole.institution,
      }).select('email');
  
      const userEmailsInUserAccess = [...new Set(usersInUserAccess.map(user => user.email))];
  
      const usersInPlacementRegister = await PlacementRegister.find({
        institution: updatedRole.institution,
      }).select('email');
  
      const userEmailsInPlacementRegister = new Set(usersInPlacementRegister.map(user => user.email));
  
      // Filter emails to exclude those already in PlacementRegister
      const emailsToSendAtStart = userEmailsInUserAccess.filter(email => !userEmailsInPlacementRegister.has(email));
  
      // Schedule email for startRemovalTime
      const startRemovalTime = new Date(updatedRole.startRemovalTime);
      if (startRemovalTime > new Date()) {
        nodeSchedule.scheduleJob(startRemovalTime, async () => {
          const emailSubject = "Register: Placement Details";
          const emailBody = `
            <p>Dear User,</p>
            <p>Your role details have been updated and the new role has started.</p>
            <p>Best regards,<br/>Your Team</p>
          `;
          try {
            await sendEmail(emailsToSendAtStart, emailSubject, emailBody);
            console.log(`Start Email sent successfully to: ${emailsToSendAtStart.join(', ')}`);
          } catch (error) {
            console.error(`Error sending start email: ${error}`);
          }
        });
      }
  
      // Schedule job to handle endRemovalTime
      const endRemovalTime = new Date(updatedRole.endRemovalTime);
      if (endRemovalTime > new Date()) {
        nodeSchedule.scheduleJob(endRemovalTime, async () => {
          try {
            // Re-fetch users in User_Access and PlacementRegister for end time emails
            const updatedUsersInUserAccess = await User_Access.find({
              role: updatedRole._id,
              institution: updatedRole.institution,
            }).select('email');
  
            const updatedUserEmailsInUserAccess = [...new Set(updatedUsersInUserAccess.map(user => user.email))];
  
            const updatedUsersInPlacementRegister = await PlacementRegister.find({
              institution: updatedRole.institution,
            }).select('email');
  
            const updatedUserEmailsInPlacementRegister = new Set(updatedUsersInPlacementRegister.map(user => user.email));
  
            // Filter emails to exclude those already in PlacementRegister
            const emailsToSendAtEnd = updatedUserEmailsInUserAccess.filter(email => !updatedUserEmailsInPlacementRegister.has(email));
  
            // Remove submodules from role
            await Role.updateMany(
              { _id: updatedRole._id },
              { $pull: { 'module_manage.$[].access.$[].submodules_functionality': { $in: remove_submodules } } }
            );
  
            // Send email notification at endRemovalTime
            const emailSubject = "Role Removal Notification";
            const emailBody = `
              <p>Dear User,</p>
              <p>Your role has been updated, and the changes have been finalized.</p>
              <p>Best regards,<br/>Your Team</p>
            `;
            await sendEmail(emailsToSendAtEnd, emailSubject, emailBody);
            console.log(`End Email sent successfully to: ${emailsToSendAtEnd.join(', ')}`);
  
            // Handle department placement coordinator update
            const departmentRole = await Role.findOne({
              role: 'department_placement_coordinator',
              institution: updatedRole.institution,
            });
  
            if (departmentRole) {
              const startDepartmentTime = moment(endRemovalTime).toISOString();
              const endDepartmentTime = moment(endRemovalTime).add(3, 'days').toISOString();
  
              await exports.updateRoleiInTimeDepartmentPlacementCoordinator({
                roleId: departmentRole._id.toString(),
                module_manage: updatedRole.module_manage,
                institution: updatedRole.institution.toString(),
                startDate: startDepartmentTime.split('T')[0],
                startTime: startDepartmentTime.split('T')[1],
                endDate: endDepartmentTime.split('T')[0],
                endTime: endDepartmentTime.split('T')[1],
              });
            }
          } catch (error) {
            console.error("Error handling endRemovalTime:", error);
          }
        });
      }
  
      return res.status(200).json({
        message: [{ key: "Success", value: "Role Updated Successfully" }],
        role: updatedRole,
      });
    } catch (error) {
      console.error("Error editing Role:", error);
      return res.status(500).json({
        message: [{ key: "error", value: "Internal server error" }],
      });
    }
  };

  
  

exports.updateRoleiInTimeDepartmentPlacementCoordinator = async (req, res) => {
    try {
      let id;
      let module_manage, institution, startDate, startTime, endDate, endTime;
  
      if (req && req.params) {
        id = req.params.id;
        module_manage = req.body.module_manage;
        institution = req.body.institution;
        startDate = req.body.startDate;
        startTime = req.body.startTime;
        endDate = req.body.endDate;
        endTime = req.body.endTime;
      } else {
        id = req.roleId;
        module_manage = req.module_manage;
        institution = req.institution;
        startDate = req.startDate;
        startTime = req.startTime;
        endDate = req.endDate;
        endTime = req.endTime;
      }
  
      const updateData = {};
  
      if (module_manage) {
        updateData.module_manage = Array.isArray(module_manage) ? module_manage : [module_manage];
      }
  
      if (institution) {
        updateData.institution = new mongoose.Types.ObjectId(institution);
      }
  
      if (startDate && startTime) {
        const startRemovalDateTime = `${startDate} ${startTime}`;
        updateData.startRemovalTime = moment.tz(startRemovalDateTime, 'Asia/Kolkata').toISOString();
      }
  
      if (endDate && endTime) {
        const endRemovalDateTime = `${endDate} ${endTime}`;
        updateData.endRemovalTime = moment.tz(endRemovalDateTime, 'Asia/Kolkata').toISOString();
      }
  
      if (Object.keys(updateData).length === 0) {
        if (res) {
          return res.status(400).json({
            message: [{ key: "error", value: "No fields to update" }],
          });
        } else {
          console.error("No fields to update");
          return;
        }
      }
  
      const updatedRole = await Role.findByIdAndUpdate(id, updateData, { new: true });
  
      if (!updatedRole) {
        if (res) {
          return res.status(404).json({
            message: [{ key: "error", value: "Role not found" }],
          });
        } else {
          console.error("Role not found");
          return;
        }
      }
  
      const departmentPlacementCoordinatorRole = await Role.findOne({ role: 'department_placement_coordinator' });
  
      if (!departmentPlacementCoordinatorRole) {
        console.error("Department Placement Coordinator role not found.");
        return;
      }
  
      const user = await User_Access.findOne({
        role: departmentPlacementCoordinatorRole._id,
        institution: updatedRole.institution
      }).populate('role');
  
      const email = user ? user.email : null;
  
      const emailSubject = "Update: Department Placement Coordinator Role";
      const emailBody = `<p>Dear Coordinator,</p><p>Your role details have been updated.</p><p>Best regards,<br/>Your Team</p>`;
      if (email) {
        await sendEmail(email, emailSubject, emailBody);
      } else {
        console.error("No user found with the 'department_placement_coordinator' role.");
      }
  
      const startRemovalTime = new Date(updatedRole.startRemovalTime);
      const endRemovalTime = new Date(updatedRole.endRemovalTime);
  
      const reminderJob = nodeSchedule.scheduleJob({ hour: 9, minute: 30 }, async () => {
        try {
          const now = new Date();
          if (now == endRemovalTime) {
            reminderJob.cancel(); 
            return;
          }
  
          if (email) {
            await sendEmail(
              email,
              'Reminder: Your role is still active',
              `<p>Dear Coordinator,</p><p>This is a reminder that your role is still active until ${endRemovalTime.toISOString()}.</p><p>Best regards,<br/>Your Team</p>`
            );
          }
        } catch (error) {
          console.error("Error sending reminder email:", error);
        }
      });
  
      nodeSchedule.scheduleJob(endRemovalTime, async () => {
        try {
          reminderJob.cancel();
  
          await Role.updateMany(
            { _id: updatedRole._id },
            { $pull: { 'module_manage.$[].access.$[].submodules_functionality': { $in: req.remove_submodules } } },
            { new: true }
          );
  
          if (email) {
            await sendEmail(
              email,
              'Notice: Your role has ended',
              `<p>Dear Coordinator,</p><p>Your role has ended as of ${endRemovalTime.toISOString()}.</p><p>Best regards,<br/>Your Team</p>`
            );
          }
  
          const startPlacementDirectorTime = moment(endRemovalTime).toISOString();
          const endPlacementDirectorTime = moment(endRemovalTime).add(3, 'days').toISOString();
  
          const placementDirectorRole = await Role.findOne({
            role: 'hod',
            institution: updatedRole.institution
          });
  
          if (placementDirectorRole) {
            await exports.updatePlacementDirector({
              roleId: placementDirectorRole._id.toString(),
              module_manage: updatedRole.module_manage,
              institution: updatedRole.institution.toString(),
              startDate: startPlacementDirectorTime.split('T')[0],
              startTime: startPlacementDirectorTime.split('T')[1],
              endDate: endPlacementDirectorTime.split('T')[0],
              endTime: endPlacementDirectorTime.split('T')[1]
            });
          }
  
        } catch (error) {
          console.error("Error scheduling placement director update:", error);
        }
      });
  
      if (res) {
        return res.status(200).json({
          message: [{ key: "Success", value: "Department Placement Coordinator Updated Successfully" }],
          role: updatedRole,
        });
      } else {
        console.log("Department Placement Coordinator Updated Successfully");
      }
    } catch (error) {
      console.error("Error updating Department Placement Coordinator:", error);
      if (res) {
        return res.status(500).json({
          message: [{ key: "error", value: "Internal server error" }],
        });
      }
    }
  };
  
  
  exports.updateHod = async (req, res) => {
    try {
        let id;
        let module_manage, institution, startDate, startTime, endDate, endTime;

        // Extracting parameters and body values
        if (req && req.params) {
            id = req.params.id;
            module_manage = req.body.module_manage;
            institution = req.body.institution;
            startDate = req.body.startDate;
            startTime = req.body.startTime;
            endDate = req.body.endDate;
            endTime = req.body.endTime;
        } else {
            id = req.roleId;
            module_manage = req.module_manage;
            institution = req.institution;
            startDate = req.startDate;
            startTime = req.startTime;
            endDate = req.endDate;
            endTime = req.endTime;
        }

        // Prepare update data
        const updateData = {};

        if (module_manage) {
            updateData.module_manage = Array.isArray(module_manage) ? module_manage : [module_manage];
        }

        if (institution) {
            updateData.institution = new mongoose.Types.ObjectId(institution);
        }

        if (startDate && startTime) {
            const startRemovalDateTime = `${startDate} ${startTime}`;
            updateData.startRemovalTime = moment.tz(startRemovalDateTime, 'Asia/Kolkata').toISOString();
        }

        if (endDate && endTime) {
            const endRemovalDateTime = `${endDate} ${endTime}`;
            updateData.endRemovalTime = moment.tz(endRemovalDateTime, 'Asia/Kolkata').toISOString();
        }

        if (Object.keys(updateData).length === 0) {
            return res.status(400).json({
                message: [{ key: "error", value: "No fields to update" }],
            });
        }

        // Update the Role
        const updatedRole = await Role.findByIdAndUpdate(id, updateData, { new: true });

        if (!updatedRole) {
            return res.status(404).json({
                message: [{ key: "error", value: "Role not found" }],
            });
        }

        // Fetch HOD role
        const hodRole = await Role.findOne({ role: 'hod' });

        if (!hodRole) {
            console.error("HOD role not found.");
            return;
        }

        // Fetch User associated with the HOD role
        const user = await User_Access.findOne({
            role: hodRole._id,
            institution: updatedRole.institution
        }).populate('role');

        const email = user ? user.email : null;

        // Send email about role update
        const emailSubject = "Update: HOD";
        const emailBody = `<p>Dear HOD,</p><p>Your role details have been updated.</p><p>Best regards,<br/>Your Team</p>`;
        if (email) {
            await sendEmail(email, emailSubject, emailBody);
        } else {
            console.error("No user found with the 'HOD' role.");
        }

        // Schedule reminder email
        const endRemovalTime = new Date(updatedRole.endRemovalTime);
        if (endRemovalTime > new Date()) {
            const reminderJob = nodeSchedule.scheduleJob({ hour: 9, minute: 30 }, async () => {
                try {
                    const now = new Date();
                    if (now >= endRemovalTime) {
                        reminderJob.cancel();
                        return;
                    }

                    if (email) {
                        await sendEmail(
                            email,
                            'Reminder: Your role is still active',
                            `<p>Dear Director,</p><p>This is a reminder that your role is still active until ${endRemovalTime.toISOString()}.</p><p>Best regards,<br/>Your Team</p>`
                        );
                    }
                } catch (error) {
                    console.error("Error sending reminder email:", error);
                }
            });

            // Schedule end time logic
            nodeSchedule.scheduleJob(endRemovalTime, async () => {
                try {
                    reminderJob.cancel();

                    await Role.updateMany(
                        { _id: updatedRole._id },
                        { $pull: { 'module_manage.$[].access.$[].submodules_functionality': { $in: req.remove_submodules } } },
                        { new: true }
                    );

                    if (email) {
                        await sendEmail(
                            email,
                            'Notice: Your role has ended',
                            `<p>Dear Director,</p><p>Your role has ended as of ${endRemovalTime.toISOString()}.</p><p>Best regards,<br/>Your Team</p>`
                        );
                    }
                } catch (error) {
                    console.error("Error during end time logic:", error);
                }
            });
        }

        return res.status(200).json({
            message: [{ key: "Success", value: "HOD Updated Successfully" }],
            role: updatedRole,
        });
    } catch (error) {
        console.error("Error updating HOD:", error);
        return res.status(500).json({
            message: [{ key: "error", value: "Internal server error" }],
        });
    }
};
// chatGptCode

// exports.updateRoleiInTimeDepartmentPlacementCoordinator = async (req, res) => {
//   try {
//     const { id } = req.params;
//     const { role, module_manage, institution, startDate, startTime, endDate, endTime } = req.body;

//     if (!role || !module_manage || !institution || !startDate || !startTime || !endDate || !endTime) {
//       return res.status(400).json({
//         message: [{ key: "error", value: "Required fields" }],
//       });
//     }

//     // Combine dates and times into single datetime strings
//     const startRemovalDateTime = `${startDate} ${startTime}`;
//     const endRemovalDateTime = `${endDate} ${endTime}`;

//     // Convert IST to UTC
//     const istStartRemovalTime = moment.tz(startRemovalDateTime, 'Asia/Kolkata').toISOString();
//     const istEndRemovalTime = moment.tz(endRemovalDateTime, 'Asia/Kolkata').toISOString();

//     // Normalize module_manage to always be an array
//     const normalizedModuleManage = Array.isArray(module_manage) ? module_manage : [module_manage];

//     if (normalizedModuleManage.length === 0) {
//       return res.status(400).json({
//         message: [{ key: "error", value: "Module manage cannot be empty" }],
//       });
//     }

//     const updatedRole = await Role.findByIdAndUpdate(
//       id,
//       {
//         role,
//         module_manage: normalizedModuleManage,
//         institution,
//         startRemovalTime: istStartRemovalTime,
//         endRemovalTime: istEndRemovalTime,
//       },
//       { new: true }
//     );

//     if (!updatedRole) {
//       return res.status(404).json({
//         message: [{ key: "error", value: "Role not found" }],
//       });
//     }

//     // Schedule tasks based on startRemovalTime and endRemovalTime
//     const startRemovalTime = new Date(updatedRole.startRemovalTime);
//     const endRemovalTime = new Date(updatedRole.endRemovalTime);

//     if (startRemovalTime > new Date()) {
//       nodeSchedule.scheduleJob(startRemovalTime, () => {
//         console.log(`Scheduled task for role ${updatedRole.role} started at ${moment().tz('Asia/Kolkata').format()}`);
//       });
//     }

//     if (endRemovalTime > new Date()) {
//       nodeSchedule.scheduleJob(endRemovalTime, () => {
//         console.log(`Scheduled task for role ${updatedRole.role} ended at ${moment().tz('Asia/Kolkata').format()}`);
//       });
//     }

//     return res.status(200).json({
//       message: [{ key: "Success", value: "Role Updated Successfully" }],
//       role: updatedRole,
//     });
//   } catch (error) {
//     console.error("Error editing Role:", error);
//     return res.status(500).json({
//       message: [{ key: "error", value: "Internal server error" }],
//     });
//   }
// };
