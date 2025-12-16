const nodeSchedule = require('node-schedule');
const Role = require('../models/RoleModal');
const moment = require('moment-timezone');


const scheduleRemoval = async () => {
    try {
      const roles = await Role.find({
        $or: [
          { startRemovalTime: { $exists: true } },
          { endRemovalTime: { $exists: true } }
        ]
      });
  
      roles.forEach(role => {
        const startRemovalTime = new Date(role.startRemovalTime);
        const endRemovalTime = new Date(role.endRemovalTime);
  
        if (startRemovalTime > new Date()) {
          nodeSchedule.scheduleJob(startRemovalTime, async () => {
            try {
              await Role.updateMany(
                { _id: role._id },
                { $addToSet: { 'module_manage.$[].access.$[].submodules_functionality': { $each: role.remove_submodules } } },
                { new: true }
              );
              console.log(`Submodules added to role ${role.role} at ${moment().tz('Asia/Kolkata').format()}`);
            } catch (error) {
              console.error(`Error adding submodules to role ${role.role} at scheduled time:`, error);
            }
          });
        }
  
        if (endRemovalTime > new Date()) {
          nodeSchedule.scheduleJob(endRemovalTime, async () => {
            try {
              await Role.updateMany(
                { _id: role._id },
                { $pull: { 'module_manage.$[].access.$[].submodules_functionality': { $in: role.remove_submodules } } },
                { new: true }
              );
              console.log(`Submodules removed from role ${role.role} at ${moment().tz('Asia/Kolkata').format()}`);
            } catch (error) {
              console.error(`Error removing submodules from role ${role.role} at scheduled time:`, error);
            }
          });
        } else {
          (async () => {
            try {
              await Role.updateMany(
                { _id: role._id },
                { $pull: { 'module_manage.$[].access.$[].submodules_functionality': { $in: role.remove_submodules } } },
                { new: true }
              );
              console.log(`Submodules removed from role ${role.role} immediately at ${moment().tz('Asia/Kolkata').format()}`);
            } catch (error) {
              console.error(`Error immediately removing submodules from role ${role.role}:`, error);
            }
          })();
        }
      });
    } catch (error) {
      console.error('Error in scheduleRemoval:', error);
    }
  };
  
  module.exports = scheduleRemoval;
  



const scheduleRemovalDepartmentPlacementCoordinator = async () => {
  try {
    const roles = await Role.find({
      $or: [
        { startRemovalTime: { $exists: true } },
        { endRemovalTime: { $exists: true } }
      ]
    });

    roles.forEach(role => {
      const startRemovalTime = new Date(role.startRemovalTime);
      const endRemovalTime = new Date(role.endRemovalTime);

      if (startRemovalTime > new Date()) {
        nodeSchedule.scheduleJob(startRemovalTime, async () => {
          try {
            await Role.updateMany(
              { _id: role._id },
              { new: true }
            );
          } catch (error) {
          }
        });
      }

      if (endRemovalTime > new Date()) {
        nodeSchedule.scheduleJob(endRemovalTime, async () => {
          try {
            await Role.updateMany(
              { _id: role._id },
              { new: true }
            );
          } catch (error) {
          }
        });
      } else {
        (async () => {
          try {
            await Role.updateMany(
              { _id: role._id },
              { new: true }
            );
          } catch (error) {
          }
        })();
      }
    });
  } catch (error) {
    console.error('Error in scheduleRemoval:', error);
  }
};

module.exports = scheduleRemovalDepartmentPlacementCoordinator;




// chatGpt Code

// const scheduleRemovalDepartmentPlacementCoordinator = async () => {
//   try {
//     const roles = await Role.find({
//       $or: [
//         { startRemovalTime: { $exists: true } },
//         { endRemovalTime: { $exists: true } }
//       ]
//     });

//     roles.forEach(role => {
//       const startRemovalTime = new Date(role.startRemovalTime);
//       const endRemovalTime = new Date(role.endRemovalTime);

//       if (startRemovalTime > new Date()) {
//         nodeSchedule.scheduleJob(startRemovalTime, () => {
//           console.log(`Scheduled task for role ${role.role} started at ${moment().tz('Asia/Kolkata').format()}`);
//         });
//       }

//       if (endRemovalTime > new Date()) {
//         nodeSchedule.scheduleJob(endRemovalTime, () => {
//           console.log(`Scheduled task for role ${role.role} ended at ${moment().tz('Asia/Kolkata').format()}`);
//         });
//       }
//     });
//   } catch (error) {
//     console.error('Error in scheduleRemoval:', error);
//   }
// };

// module.exports = scheduleRemovalDepartmentPlacementCoordinator;
