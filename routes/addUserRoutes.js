const express = require('express');
const router = express.Router();
const requestIp = require('request-ip');
const { userAuth } = require('../middlewares/userAuth.js');
const { userRole } = require('../middlewares/userRole.js');
const { AccessUser, UserSignIn, addUserVerify,
     getUserAccess, getUserAccessById, UserForgotPassword,
      UserVerifyResetPasswordLink, UserForgotPasswordResetPassword,
       updateUserAccess, deleteUserAccess, updateUserImageById,
        bulkUploadUsers, StudentAddByAdmin, superAdminAddByAdmin, 
        AccessUserMobile} = require('../controllers/addUser.js');

        router.use(requestIp.mw());

router.post('/create/userAccess', userAuth,userRole(['admin']),AccessUser);   // employee  Add

router.post('/user/signin',UserSignIn);

router.get('/user/Verify', userAuth, addUserVerify) // for testing only

router.put('/update/userAccess/:userId',userAuth,userRole(['admin', 'super_admin']),updateUserAccess);

router.delete('/delete/userAccess/:userId',deleteUserAccess);

router.get('/getAll/userAccess', getUserAccess);

router.get('/getById/userAccess/:id', getUserAccessById);


router.post('/create/superadminaddbyadmin',userAuth,userRole(['super_admin']),superAdminAddByAdmin);


router.post('/update/profile/:id', userAuth, updateUserImageById);

router.post('/user/ForgotPassword', UserForgotPassword)
router.get('/users/ResetPassword/:id/:token', UserVerifyResetPasswordLink)
router.post('/users/ResetPassword/:id/:token', UserForgotPasswordResetPassword)

// router.delete('/delete/hiring/:id',deleteHiring);

// router.put('/update/hiring/:id', updateHiringById);


//stuent Add 
router.post('/student/basicinfo',StudentAddByAdmin);  //student Add


// Bulk Uploads Data
router.post("/user/bulk-upload",  bulkUploadUsers);


// router.post('/create/userAccess/mobile', userAuth,AccessUserMobile);   // employee  Add

module.exports = router;    
