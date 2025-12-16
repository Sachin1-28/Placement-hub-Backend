const Update_Student = require("../models/StudentModal");
const User_Access = require("../models/AddUserModal");
const { createClient } = require('@supabase/supabase-js');
const supabaseKey = process.env.SUPABASE_KEY;
const supabaseUrl = process.env.SUPABASE_URL;

const supabase = createClient(supabaseUrl, supabaseKey);

exports.studentUpdate = async (req, res) => {
    try {
      let user = await User_Access.findById(req.user._id);
  
      if (!user) {
        return res.status(404).json({
          message: [{ key: 'error', value: 'User not found' }],
        });
      }
  
           let tenthmarksheetUrl;
          let twelfthmarksheetUrl;
          let semMarksheetsUrls = [];
      
          const tenthmarksheetFile = req.files?.tenthmarksheet;
          const twelfthmarksheetFile = req.files?.twelfthmarksheet;
          const semMarksheetFiles = req.files?.semmarksheets;
      
          if (tenthmarksheetFile) {
            if (tenthmarksheetFile.size > 5 * 1024 * 1024) {
              return res.status(400).json({
                message: [{ key: 'error', value: 'tenthmarksheet size exceeds the 5MB limit' }],
              });
            }
      
            const uniqueFileName = `${Date.now()}_${tenthmarksheetFile.name}`;
            const { data, error } = await supabase.storage
              .from('Placement/access_student/tenthmarksheet')
              .upload(uniqueFileName, tenthmarksheetFile.data);
      
            if (error) {
              console.error('Error uploading tenthmarksheet to Supabase:', error);
              return res.status(500).json({
                message: [{ key: 'error', value: 'Error uploading tenthmarksheet to Supabase' }],
              });
            }
      
            tenthmarksheetUrl = `${process.env.SUPABASE_URL}/storage/v1/object/public/Placement/access_student/tenthmarksheet/${uniqueFileName}`;
          }
      
          if (twelfthmarksheetFile) {
            if (twelfthmarksheetFile.size > 5 * 1024 * 1024) {
              return res.status(400).json({
                message: [{ key: 'error', value: 'twelfthmarksheet size exceeds the 5MB limit' }],
              });
            }
      
            const uniqueFileName = `${Date.now()}_${twelfthmarksheetFile.name}`;
            const { data, error } = await supabase.storage
              .from('Placement/access_student/twelfthmarksheet')
              .upload(uniqueFileName, twelfthmarksheetFile.data);
            if (error) {
              console.error('Error uploading twelfthmarksheet to Supabase:', error);
              return res.status(500).json({
                message: [{ key: 'error', value: 'Error uploading twelfthmarksheet to Supabase' }],
              });
            }
            twelfthmarksheetUrl = `${process.env.SUPABASE_URL}/storage/v1/object/public/Placement/access_student/twelfthmarksheet/${uniqueFileName}`;
          }
      
          if (semMarksheetFiles && semMarksheetFiles.length > 0) {
            for (const semMarksheetFile of semMarksheetFiles) {
              if (semMarksheetFile.size > 5 * 1024 * 1024) {
                return res.status(400).json({
                  message: [{ key: 'error', value: `sem marksheet size exceeds the 5MB limit: ${semMarksheetFile.name}` }],
                });
              }
              const uniqueFileName = `${Date.now()}_${semMarksheetFile.name}`;
              const { data, error } = await supabase.storage
                .from('Placement/access_student/semmarksheets')
                .upload(uniqueFileName, semMarksheetFile.data);
              if (error) {
                console.error('Error uploading sem marksheet to Supabase:', error);
                return res.status(500).json({
                  message: [{ key: 'error', value: `Error uploading sem marksheet to Supabase: ${semMarksheetFile.name}` }],
                });
              }
              const semMarksheetUrl = `${process.env.SUPABASE_URL}/storage/v1/object/public/Placement/access_student/semmarksheets/${uniqueFileName}`;
              semMarksheetsUrls.push(semMarksheetUrl);
            }
          }
      
  
      const studentUpdateed = await Update_Student.create({
        id:user._id,
        rollno:user.rollno,
        email:user.email,
        name:user.name,
        phone:user.phone,
        gender:user.gender,
        dob:user.dob,
        role:user.role,
        image:user.image,
        tenthmarksheet: tenthmarksheetUrl,
        twelfthmarksheet: twelfthmarksheetUrl,
        semmarksheets: semMarksheetsUrls,     
      });
  
      await studentUpdateed.save();
  
      return res.status(201).json({
        message: [
          {
            key: "success",
            value: "Student details updated successfully",
          },
        ],
      });
    } catch (error) {
      console.error('Internal server error:', error);
      return res.status(500).json({
        message: [{ key: "error", value: "Internal server error" }],
      });
    }
  };



// exports.studentUpdate = async (req, res) => {
//   try {
//     const { rollno, email, name, phone, gender, dob, address,role } = req.body;

//     const existingUpdateStudent = await Update_Student.findOne({ email });
//     if (existingUpdateStudent) {
//       return res.status(403).json({ message: [{ key: 'error', value: 'User already exists' }] });
//     }
//     let tenthmarksheetUrl;
//     let twelfthmarksheetUrl;
//     let semMarksheetsUrls = [];

//     const tenthmarksheetFile = req.files?.tenthmarksheet;
//     const twelfthmarksheetFile = req.files?.twelfthmarksheet;
//     const semMarksheetFiles = req.files?.semmarksheets;

//     if (tenthmarksheetFile) {
//       if (tenthmarksheetFile.size > 5 * 1024 * 1024) {
//         return res.status(400).json({
//           message: [{ key: 'error', value: 'tenthmarksheet size exceeds the 5MB limit' }],
//         });
//       }

//       const uniqueFileName = `${Date.now()}_${tenthmarksheetFile.name}`;
//       const { data, error } = await supabase.storage
//         .from('Placement/access_student/tenthmarksheet')
//         .upload(uniqueFileName, tenthmarksheetFile.data);

//       if (error) {
//         console.error('Error uploading tenthmarksheet to Supabase:', error);
//         return res.status(500).json({
//           message: [{ key: 'error', value: 'Error uploading tenthmarksheet to Supabase' }],
//         });
//       }

//       tenthmarksheetUrl = `${process.env.SUPABASE_URL}/storage/v1/object/public/Placement/access_student/tenthmarksheet/${uniqueFileName}`;
//     }

//     if (twelfthmarksheetFile) {
//       if (twelfthmarksheetFile.size > 5 * 1024 * 1024) {
//         return res.status(400).json({
//           message: [{ key: 'error', value: 'twelfthmarksheet size exceeds the 5MB limit' }],
//         });
//       }

//       const uniqueFileName = `${Date.now()}_${twelfthmarksheetFile.name}`;
//       const { data, error } = await supabase.storage
//         .from('Placement/access_student/twelfthmarksheet')
//         .upload(uniqueFileName, twelfthmarksheetFile.data);
//       if (error) {
//         console.error('Error uploading twelfthmarksheet to Supabase:', error);
//         return res.status(500).json({
//           message: [{ key: 'error', value: 'Error uploading twelfthmarksheet to Supabase' }],
//         });
//       }
//       twelfthmarksheetUrl = `${process.env.SUPABASE_URL}/storage/v1/object/public/Placement/access_student/twelfthmarksheet/${uniqueFileName}`;
//     }

//     if (semMarksheetFiles && semMarksheetFiles.length > 0) {
//       for (const semMarksheetFile of semMarksheetFiles) {
//         if (semMarksheetFile.size > 5 * 1024 * 1024) {
//           return res.status(400).json({
//             message: [{ key: 'error', value: `sem marksheet size exceeds the 5MB limit: ${semMarksheetFile.name}` }],
//           });
//         }
//         const uniqueFileName = `${Date.now()}_${semMarksheetFile.name}`;
//         const { data, error } = await supabase.storage
//           .from('Placement/access_student/semmarksheets')
//           .upload(uniqueFileName, semMarksheetFile.data);
//         if (error) {
//           console.error('Error uploading sem marksheet to Supabase:', error);
//           return res.status(500).json({
//             message: [{ key: 'error', value: `Error uploading sem marksheet to Supabase: ${semMarksheetFile.name}` }],
//           });
//         }
//         const semMarksheetUrl = `${process.env.SUPABASE_URL}/storage/v1/object/public/Placement/access_student/semmarksheets/${uniqueFileName}`;
//         semMarksheetsUrls.push(semMarksheetUrl);
//       }
//     }

//     const UpdateStudent = await Update_Student.create({
//       rollno,
//       email,
//       name,
//       phone,
//       address,
//       gender,
//       dob,
//       role,
//       tenthmarksheet: tenthmarksheetUrl,
//       twelfthmarksheet: twelfthmarksheetUrl,
//       semmarksheets: semMarksheetsUrls,
//     });

//     await UpdateStudent.save();

//     return res.status(201).json({
//       message: [
//         {
//           key: "Success",
//           value: "Student Details Update Successfully",
//         },
//       ],
//     });
//   } catch (error) {
//     console.log("error",error);
//     return res.status(500).json({
//       message: [{ key: "error", value: "Internal server error" }],
//     });
//   }
// };

  exports.getStudentAccess = async (req, res) => {
    try {
      const students = await Update_Student.find().populate("id");
      if (!students || students.length === 0) {
        console.error("No users found");
        return res.status(404).json({ message: "No student found" });
      }
      res.status(200).json({
        message: [{ key: "success", value: "Student section get All data" }],
        getAllStudents: students,
      });
    } catch (error) {
      console.log("Error fetching users:", error);
      res.status(500).json({ message: [{ key: "error", value: "Internal server error" }] });
    }
  };
  

  exports.getStudentAccessById = async (req, res) => {
    const { id } = req.params;
  
    try {
      const student = await Update_Student.findById(id).populate("id");
      if (!student) {
        return res
          .status(404)
          .json({ message: [{ key: "error", value: "Student not found" }] });
      }
  
      res.status(200).json({
        message: [
          { key: "success", value: "Student section Id based get the data" },
        ],
        studentById: student,
      });
    } catch (error) {
      res
        .status(500)
        .json({ message: [{ key: "error", value: "Internal server error" }] });
    }
  };
