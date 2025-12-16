const express = require('express');
const router = express.Router();
const { userAuth } = require('../middlewares/userAuth.js');
const { userRole } = require('../middlewares/userRole.js');
const { createDrive, getAllDriveInfo, getdriveInfoById, updateDrive, deleteDrive, selectCandidates, getAllSelectedCandidates, getSelectedCandidateById, deleteSelectedCandidateById, updateDriveWithNotInterestedStudent, updateRoundSelection } = require('../controllers/drive');

router.post('/create/drive',userAuth,userRole(['admin']),createDrive);

router.put('/reject/student/:id',userAuth, updateDriveWithNotInterestedStudent);

router.put('/updateSelection/:driveId', updateRoundSelection);


router.get('/getAll/drive', getAllDriveInfo);

router.get('/getById/drive/:id', getdriveInfoById);

router.delete('/delete/drive/:id',userAuth,userRole(['admin']), deleteDrive);

router.put('/update/drive/:id',userAuth,updateDrive);


router.post('/create/drive/selectCandidates',userAuth, selectCandidates);



router.get('/getAll/drive/selectCandidates', getAllSelectedCandidates);

router.get('/getById/drive/selectCandidates/:id', getSelectedCandidateById);

router.delete('/delete/drive/selectCandidates/:id',userAuth,userRole(['admin']), deleteSelectedCandidateById);

module.exports = router;
