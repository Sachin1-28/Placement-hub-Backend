const express = require('express');
const router = express.Router();
const { userAuth } = require('../middlewares/userAuth.js');
const { userRole } = require('../middlewares/userRole.js');
const {  createPlacementRegister, HodUpdateStatus, PlacementDirectorUpdateStatus, getAllPlacementRegister, getPlacementRegisterById, departmentPlacementCoordinatorUpdateStatus, updatePlacementRegister, deletePlacementRegister, sendNotRegisterBasedEmail, placementDirectorUpdateStatus } = require('../controllers/placementRegister.js');

router.post('/create/placementregister',createPlacementRegister);

router.get('/getAll/placementregister', getAllPlacementRegister);

router.get('/getById/placementregister/:id', getPlacementRegisterById);

router.delete('/delete/placementregister/:id', deletePlacementRegister);
router.put('/update/departmentPlacementCoordinator/placementregister/:id',userAuth, departmentPlacementCoordinatorUpdateStatus);

router.put('/update/placementdirector/placementregister/:id',userAuth, placementDirectorUpdateStatus);
// router.put('/update/placementdirector/placementregister/:id',userAuth, PlacementDirectorUpdateStatus);


router.put('/update/placementregister/:id', updatePlacementRegister);

router.post('/sendmail/notregister',userAuth,sendNotRegisterBasedEmail);

module.exports = router;
