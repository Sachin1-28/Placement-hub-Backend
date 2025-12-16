const express = require('express');
const router = express.Router();
const { userAuth } = require('../middlewares/userAuth.js');
const { userRole } = require('../middlewares/userRole.js');
const { createRole, getAllRole, getRoleById, updateRole, deleteRole, scheduleSubmoduleRemoval, updateRoleiInTime, updatePlacementDirector, updateRoleInTimeDepartmentPlacementCoordinator, updateRoleiInTimeDepartmentPlacementCoordinator, updateHod } = require('../controllers/role.js');

router.post('/create/role',createRole);

router.get('/getAll/role', getAllRole);

router.get('/getById/role/:id', getRoleById);

router.delete('/delete/role/:id', deleteRole);

router.put('/update/role/:id', updateRole);

router.put('/update/roletimebased/:id',userAuth, updateRoleiInTime);

router.put('/update/roletimebased/departmentplacementcoordinator/:id',userAuth, updateRoleiInTimeDepartmentPlacementCoordinator);

router.put('/update/roletimebased/hod/:id',userAuth, updateHod);


module.exports = router;
