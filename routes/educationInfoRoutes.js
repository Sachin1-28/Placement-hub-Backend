const express = require('express');
const router = express.Router();
const { userAuth } = require('../middlewares/userAuth.js');
const { userRole } = require('../middlewares/userRole.js');
const { createEducation_Info, getAllEducationInfo, getEducationInfoById, deleteEducationInfo, updateEducationInfo } = require('../controllers/educationInfo.js');

router.post('/create/educationinfo', userAuth, userRole(['admin']),createEducation_Info);

router.get('/getAll/educationinfo', getAllEducationInfo);

router.get('/getById/educationinfo/:id',userAuth, userRole(['admin']), getEducationInfoById);

router.delete('/delete/educationinfo/:id',userAuth, userRole(['admin']), deleteEducationInfo);

router.put('/update/educationinfo/:id',userAuth, userRole(['admin']), updateEducationInfo);

module.exports = router;
