const express = require('express');
const router = express.Router();
const { userAuth } = require('../middlewares/userAuth.js');
const { userRole } = require('../middlewares/userRole.js');
const { studentUpdate, getStudentAccess, getStudentAccessById } = require('../controllers/student.js');



router.post('/create/student',userAuth,studentUpdate);

router.get('/getAll/getstudent', getStudentAccess);

router.get('/getById/getstudent/:id', getStudentAccessById);

// Bulk Uploads Data

module.exports = router;    
