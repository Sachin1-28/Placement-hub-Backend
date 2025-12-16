const User_Access = require("../models/AddUserModal");

const config = require("config");
const CLIENT_URL = config.get("CLIENT_URL");
const bcrypt = require("bcryptjs");
const emailUtil = require("../utils/sendEmail");
const { createSecretToken } = require("../config/secretToken");
const { createClient } = require("@supabase/supabase-js");
const supabaseKey = process.env.SUPABASE_KEY;
const supabaseUrl = process.env.SUPABASE_URL;
const generator = require("generate-password");
const BASE_URL = config.get("BASE_URL");
const jwt = require("jsonwebtoken");
const JWT_TOKEN_KEY = config.get("JWT_TOKEN_KEY");
const fs = require("fs");
const csvParser = require("csv-parser");
const path = require("path");
const { sendEmail } = require("../utils/sendEmail");

const supabase = createClient(supabaseUrl, supabaseKey);

const useragent = require('useragent');
const requestIp = require('request-ip');
const LoginAuditModal = require("../models/LoginAuditModal");


exports.AccessUser = async (req, res) => {
  try {
    const {
      empid,
      email,
      firstName,
      lastName,
      phone,
      designation,
      role,
      gender,
      institution,
      degree,
      department
    } = req.body;
    const existingEmployee = await User_Access.findOne({ email });

    if (existingEmployee) {
      return res
        .status(403)
        .json({ message: [{ key: "error", value: "User already exists" }] });
    }

    let imageUrl;

    const imageFile = req.files?.profile;
    if (imageFile) {
      if (imageFile.size > 5 * 1024 * 1024) {
        return res.status(400).json({
          message: [
            { key: "error", value: "Image size exceeds the 5MB limit" },
          ],
        });
      }

      const uniqueFileName = `${Date.now()}_${imageFile.name}`;

      const { data, error } = await supabase.storage
        .from("Placement/access_user/profile")
        .upload(uniqueFileName, imageFile.data);

      if (error) {
        console.error("Error uploading image to Supabase:", error);
        return res.status(500).json({
          message: [
            { key: "error", value: "Error uploading image to Supabase" },
          ],
        });
      }

      imageUrl = `${process.env.SUPABASE_URL}/storage/v1/object/public/Placement/access_user/profile/${uniqueFileName}`;
    } else {
      imageUrl = `${process.env.SUPABASE_URL}/storage/v1/object/public/Placement/access_user/profile/default_profile_image.jpg`;
    }

    // const defaultPassword = generator.generate({
    //   length: 8,
    //   numbers: true,
    //   symbols: false,
    //   uppercase: true,
    //   excludeSimilarCharacters: true,
    //   strict: true,
    // });

    const defaultPassword = "Mern@143";
    // const createdBy = req.user.email;

    const addStaff = await User_Access.create({
      role,
      email,
      firstName,
      lastName,
      empid,
      phone,
      password:defaultPassword,
      designation,
      gender,
      profile:imageUrl,
      institution,
      degree,
      department,
      createdBy:req.user.email
    });
    const token = createSecretToken(addStaff._id);
    const emailSubject = "Your New Admin by Placement HUB";
    const emailBody = `
            <p><strong>Welcome to the Placement Dashboard</strong></p>
            <p>You have been added as a User:</p>
            <p><strong>User Emp Id:</strong> ${empid}</p>
            <p><strong>User Email:</strong> ${email}</p>
            <p><strong>Password:</strong> ${defaultPassword}</p>
            <p>For login, visit <a href="${BASE_URL}/signin">here</a></p>
          `;

          const emailSent = await sendEmail(email, emailSubject, emailBody);

    if (emailSent) {
      res.status(201).json({
        message: [{ key: "success", value: "User registered successfully" }],
        token: token,
      });
    } else {
      res.status(500).json({
        message: [{ key: "error", value: "Email sending failed" }],
      });
    }
  } catch (error) {
    const errors = Object.keys(error.errors || {}).map((key) => ({
      key,
      value: error.errors[key].message,
    }));
    res.status(400).json({ message: errors });
    console.error(error);
  }
};

module.exports.UserSignIn = async (req, res) => {
  try {
    const { email, password } = req.body;
    if (!email || !password) {
      return res.status(400).json({
        message: [{ key: "error", value: "All fields are required" }],
      });
    }

    let user = await User_Access.findOne({ email }).populate('role').populate('institution');
    if (!user) {
      return res.status(400).json({
        message: [{ key: "error", value: "Incorrect password or email" }],
      });
    }

    const auth = await bcrypt.compare(password, user.password);
    if (!auth) {
      return res.status(400).json({
        message: [{ key: "error", value: "Incorrect password or email" }],
      });
    }

    // Check if it's the first-time login
    const isFirstTimeLogin = user.firstTimeLoginDone;

    if (isFirstTimeLogin) {
      await User_Access.updateOne(
        { _id: user._id },
        { firstTimeLoginDone: false }
      );
    }

    const sanitizedUser = {
      email: user.email,
      firstName: user.firstName,
      lastName: user.lastName,
      role: user.role.role,
      address: user.address,
      access: user.access,
      firstTimeLoginDone: isFirstTimeLogin,
    };
    const token = createSecretToken(user._id);

    res.cookie("token", token, {
      withCredentials: true,
      httpOnly: false,
    });

    // Get the client's IP address using request-ip
    const ipAddress = req.clientIp || req.headers['x-forwarded-for'] || req.connection.remoteAddress;

    // Parse the user-agent string
    const agent = useragent.parse(req.headers['user-agent']);
    const system = agent.os.toString();
    const browser = agent.toAgent();

    // Save login audit
    const loginAudit = new LoginAuditModal({
      userId: user._id,
      ipAddress,
      system,
      browser,
      institution: user.institution._id,
    });

    await loginAudit.save();

    return res.status(201).json({
      message: [
        { key: "success", value: `${user.role.role} logged in successfully` },
      ],
      user: sanitizedUser,
    });
  } catch (error) {
    console.error(error);
    return res.status(500).json({
      message: [{ key: "error", value: "Internal Server Error" }],
    });
  }
};
module.exports.addUserVerify = async (req, res) => {
  try {
    const user = await User_Access.findById(req.user._id)
      .populate("institution")
      .populate("role");

    if (!user) {
      return res.status(404).json({
        message: [{ key: "error", value: "User not found" }],
      });
    }

    const sanitizedUser = {
      rollno: user.rollno,
      empid: user.empid,

      id: user._id,
      email: user.email,
      firstName: user.firstName,
      lastName: user.lastName,
      phone: user.phone,
      address: user.address,
      profile: user.profile,
      role: user.role.role,
      role: user.role,
      year:user.year,

      // role: user.role.module_manage,
      dob: user.dob,
      institution: user.institution,
      degree: user.degree,
      department: user.department,

    };

    return res.status(200).json({
      user: sanitizedUser,
    });
  } catch (error) {
    console.log(error);
    return res.status(500).json({
      message: [
        { key: "error", value: "Internal Server Error", detail: error.message },
      ],
    });
  }
};

// module.exports.addUserVerify = async (req, res) => {
//   try {

//       let user = await User_Access.findById(req.user._id);
//       const sanitizedUser = {
//           id: user._id,
//           email: user.email,
//           firstName: user.firstName,
//           lastName: user.lastName,
//           phone: user.phone,
//           address: user.address,
//           module_manage: user.module_manage,
//           image: user.image,
//           role: user.role,
//           // institution:user.institution,
//                 };

//       return res.status(200).json({
//           user: sanitizedUser,
//       });
//   } catch (error) {
//       console.log(error);
//       return res.status(500).json({
//           message: [{ key: "error", value: "Internal Server Error", detail: error }]
//       });
//   }
// };

exports.getUserAccess = async (req, res) => {
  try {
    const Users = await User_Access.find()
    .populate("institution")
      .populate("role");
    if (!Users || Users.length === 0) {
      console.error("No users found");
      return res.status(404).json({ message: "No users found" });
    }
    res.status(200).json({
      message: [{ key: "success", value: "User section get All data" }],
      Users: Users,
    });
  } catch (error) {
    res
      .status(500)
      .json({ message: [{ key: "error", value: "Internal server error" }] });
  }
};

exports.getUserAccessById = async (req, res) => {
  const { id } = req.params;

  try {
    const user = await User_Access.findById(id)
    .populate("institution")
      .populate("role");
    if (!user) {
      return res
        .status(404)
        .json({ message: [{ key: "error", value: "User not found" }] });
    }

    res.status(200).json({
      message: [
        { key: "success", value: "User section Id based get the data" },
      ],
      user: user,
    });
  } catch (error) {
    res
      .status(500)
      .json({ message: [{ key: "error", value: "Internal server error" }] });
  }
};

module.exports.UserForgotPassword = async (req, res) => {
  try {
    const { email } = req.body;
    if (!email) {
      return res
        .status(400)
        .json({ message: [{ key: "email", value: "Email is required" }] });
    }

    const user = await User_Access.findOne({ email });

    if (!user) {
      return res.status(400).json({
        message: [
          { key: "error", value: "User with given email does not exist" },
        ],
      });
    }

    let token = createSecretToken(user._id);

    let resetPasswordUrl = `${BASE_URL}/users/ResetPassword/${user._id}/${token}`;

    let emailBody = `Greetings,
            <br/>
            <br/>
            Please click <a href="${resetPasswordUrl}"><b><i>here</i></b></a> to reset your password.
            <br/>
            <b>Note : </b> Link valid up to 3 days only.
            <br/>
            <br/>
            Regards,
            <i>Placement HUB</i>`;

    let receiverEmail = user.email;
    let emailSubject = "Reset Password - Placement HUB";

    // Send the password reset link via email using the email utility
    let isSent = await emailUtil.sendEmail(
      receiverEmail,
      emailSubject,
      emailBody
    );

    if (isSent) {
      return res.status(200).json({
        message: [
          { key: "success", value: "Password reset link sent to your email" },
        ],
      });
    } else {
      return res.status(500).json({
        message: [{ key: "error", value: "Couldn't send password reset link" }],
      });
    }
  } catch (error) {
    console.error(error);
    return res.status(500).json({
      message: [{ key: "error", value: "Internal Server Error" }],
    });
  }
};

// For verifying reset password link for FORGOT PASSWORD SCENARIO ONLY
module.exports.UserVerifyResetPasswordLink = async (req, res) => {
  try {
    const user = await User_Access.findOne({ _id: req.params.id });
    if (!user)
      return res
        .status(400)
        .json({ message: [{ key: "error", value: "Invalid link" }] });

    const token = req.params.token;

    if (!token)
      return res
        .status(400)
        .json({ message: [{ key: "error", value: "Invalid link" }] });

    jwt.verify(token, JWT_TOKEN_KEY, async (err, data) => {
      if (err) {
        return res.status(400).json({
          message: [{ key: "error", value: "Invalid link" }],
        });
      } else {
        if (data.id === req.params.id) {
          return res
            .status(200)
            .json({ message: [{ key: "success", value: "valid url" }] });
        } else {
          return res.status(400).json({
            message: [{ key: "error", value: "Invalid link" }],
          });
        }
      }
    });
  } catch (error) {
    res
      .status(500)
      .json({ message: [{ key: "error", value: "Internal Server Error" }] });
  }
};

// For resetting password link FOR FORGOT PASSWORD SCENARIO ONLY
module.exports.UserForgotPasswordResetPassword = async (req, res) => {
  try {
    // password and id are being received here through body only
    const password = req.body.password;
    const user = await User_Access.findOne({ _id: req.body.id });
    if (!user) {
      return res
        .status(400)
        .send({ message: [{ key: "error", value: "Invalid link" }] });
    }

    user.password = password;
    await user.save();
    res.status(200).json({
      message: [{ key: "success", value: "Password reset successfully" }],
    });
  } catch (error) {
    return res
      .status(500)
      .json({ message: [{ key: "error", value: "Internal Server Error" }] });
  }
};

module.exports.updateUserAccess = async (req, res) => {
  try {
    const userId = req.params.userId;
    const updates = req.body;
    const imageFile = req.files?.profile;

    const existingUserAccess = await User_Access.findById(userId);

    if (!existingUserAccess) {
      return res.status(404).json({
        message: [{ key: "Error", value: "User Not Found" }],
      });
    }

    if (imageFile) {
      if (existingUserAccess.image) {
        try {
          const imageUrlParts = existingUserAccess.profile.split("/");
          const imageName = imageUrlParts[imageUrlParts.length - 1];

          const { error: removeError } = await supabase.storage
            .from("Placement")
            .remove([`access_user/profile/${imageName}`]);

          if (removeError) {
            console.error(
              "Error removing existing image from Supabase:",
              removeError
            );
            return res.status(500).json({
              message: [
                {
                  key: "error",
                  value: "Error removing existing image from Supabase storage",
                },
              ],
            });
          }
        } catch (error) {
          console.error("Error in removing image:", error);
          return res.status(500).json({
            message: [
              {
                key: "error",
                value: "Error removing existing image from Supabase storage",
              },
            ],
          });
        }
      }

      const uniqueFileName = `${Date.now()}_${imageFile.name}`;

      const { data, error: uploadError } = await supabase.storage
        .from("Placement/access_user/profile")
        .upload(uniqueFileName, imageFile.data);

      if (uploadError) {
        console.error("Error uploading new image to Supabase:", uploadError);
        return res.status(500).json({
          message: [
            { key: "error", value: "Error uploading image to Supabase" },
          ],
        });
      }

      const imageUrl = `${process.env.SUPABASE_URL}/storage/v1/object/public/Placement/access_user/profile/${uniqueFileName}`;
      updates.profile = imageUrl;
    }

    const updatedUserAccess = await User_Access.findByIdAndUpdate(
      userId,
      updates,
      {
        new: true,
        runValidators: true,
      }
    );

    if (!updatedUserAccess) {
      return res.status(404).json({
        message: [{ key: "Error", value: "User Not Found" }],
      });
    }

    return res.status(200).json({
      message: [{ key: "success", value: "user Updated Successfully" }],
      user: updatedUserAccess,
    });
  } catch (error) {
    const errors = [];
    for (let key in error.errors) {
      errors.push({
        key,
        value: error.errors[key].message,
      });
    }
    res.status(400).json({ message: errors });
    console.error("Error updating user access:", error);
  }
};

module.exports.deleteUserAccess = async (req, res) => {
  try {
    const userId = req.params.userId;

    const existingUserAccess = await User_Access.findById(userId);

    if (!existingUserAccess) {
      return res.status(404).json({
        message: [{ key: "Error", value: "User Not Found" }],
      });
    }

    if (existingUserAccess.image) {
      try {
        const imageUrlParts = existingUserAccess.image.split("/");
        const imageName = imageUrlParts[imageUrlParts.length - 1];

        const { error: removeError } = await supabase.storage
          .from("Placement")
          .remove([`access_user/profile/${imageName}`]);

        if (removeError) {
          console.error("Error removing image from Supabase:", removeError);
          return res.status(500).json({
            message: [
              {
                key: "error",
                value: "Error removing image from Supabase storage",
              },
            ],
          });
        }
      } catch (error) {
        console.error("Error in removing image:", error);
        return res.status(500).json({
          message: [
            {
              key: "error",
              value: "Error removing image from Supabase storage",
            },
          ],
        });
      }
    }

    await User_Access.findByIdAndDelete(userId);
    res.status(200).json({
      message: [{ key: "success", value: "User deleted successfully" }],
    });
  } catch (error) {
    const errors = [];
    for (let key in error.errors) {
      errors.push({
        key,
        value: error.errors[key].message,
      });
    }
    res.status(400).json({ message: errors });
    console.error("Error deleting user:", error);
  }
};

module.exports.updateUserImageById = async (req, res) => {
  try {
    const userId = req.params.id;
    const imageFile = req.files?.image;

    if (!imageFile) {
      return res.status(400).json({
        message: [{ key: "error", value: "No image file provided" }],
      });
    }

    const user = await User_Access.findById(userId);

    if (!user) {
      return res.status(404).json({
        message: [{ key: "error", value: "User not found" }],
      });
    }

    if (user.image) {
      try {
        const imageUrlParts = user.image.split("/");
        const imageName = imageUrlParts[imageUrlParts.length - 1];

        const { error: removeError } = await supabaseClient.storage
          .from("Placement")
          .remove([`access_user/profile/${imageName}`]);
        if (removeError) {
          console.error(
            "Error removing existing image from Supabase:",
            removeError
          );
          return res.status(500).json({
            message: [
              {
                key: "error",
                value: "Error removing existing image from Supabase storage",
              },
            ],
          });
        }
      } catch (error) {
        console.error("Error in removing image:", error);
        return res.status(500).json({
          message: [
            {
              key: "error",
              value: "Error removing existing image from Supabase storage",
            },
          ],
        });
      }
    }

    const uniqueFileName = `${Date.now()}_${imageFile.name}`;

    const { data, error: uploadError } = await supabaseClient.storage
      .from("Placement/access_user/profile")
      .upload(uniqueFileName, imageFile.data);

    if (uploadError) {
      console.error("Error uploading new image to Supabase:", uploadError);
      return res.status(500).json({
        message: [{ key: "error", value: "Error uploading image to Supabase" }],
      });
    }

    const imageUrl = `${process.env.SUPABASE_URL}/storage/v1/object/public/Placement/access_user/profile/${uniqueFileName}`;

    const updatedUser = await User_Access.findByIdAndUpdate(
      userId,
      { image: imageUrl },
      { new: true }
    );

    if (!updatedUser) {
      return res.status(404).json({
        message: [{ key: "error", value: "User not found" }],
      });
    }
    res.status(200).json({
      message: [{ key: "success", value: "Image updated successfully" }],
      user: updatedUser,
    });
  } catch (error) {
    console.error("Error updating user image:", error);
    res.status(500).json({
      message: [{ key: "error", value: "Internal server error" }],
    });
  }
};

exports.superAdminAddByAdmin = async (req, res) => {
  try {
    const {
      role,
      email,
      firstName,
      lastName,
      empid,
      phone,
      designation,
      gender,
      institution,
    } = req.body;
    const existingSuperAdminAddByAdmin = await User_Access.findOne({ email });

    if (existingSuperAdminAddByAdmin) {
      return res
        .status(403)
        .json({ message: [{ key: "error", value: "User already exists" }] });
    }

    let imageUrl;

    const imageFile = req.files?.profile;
    if (imageFile) {
      if (imageFile.size > 5 * 1024 * 1024) {
        return res.status(400).json({
          message: [
            { key: "error", value: "Image size exceeds the 5MB limit" },
          ],
        });
      }

      const uniqueFileName = `${Date.now()}_${imageFile.name}`;

      const { data, error } = await supabase.storage
        .from("Placement/access_user/profile")
        .upload(uniqueFileName, imageFile.data);

      if (error) {
        console.error("Error uploading image to Supabase:", error);
        return res.status(500).json({
          message: [
            { key: "error", value: "Error uploading image to Supabase" },
          ],
        });
      }

      imageUrl = `${process.env.SUPABASE_URL}/storage/v1/object/public/Placement/access_user/profile/${uniqueFileName}`;
    } else {
      imageUrl = `${process.env.SUPABASE_URL}/storage/v1/object/public/Placement/access_user/profile/default_profile_image.jpg`;
    }

    // const defaultPassword = generator.generate({
    //   length: 8,
    //   numbers: true,
    //   symbols: false,
    //   uppercase: true,
    //   excludeSimilarCharacters: true,
    //   strict: true,
    // });

    const defaultPassword = "Mern@143";

    const SuperAdminAddByAdmin = await User_Access.create({
      role,
      email,
      firstName,
      lastName,
      empid,
      phone,
      password:defaultPassword,
      designation,
      gender,
      profile:imageUrl,
      institution,
    });
    const token = createSecretToken(SuperAdminAddByAdmin._id);
    const emailSubject = "Your New Admin by Placement HUB";
    const emailBody = `
            <p><strong>Welcome to the Placement Dashboard</strong></p>
            <p>You have been added as a User:</p>
            <p><strong>User Emp Id:</strong> ${empid}</p>
            <p><strong>User Email:</strong> ${email}</p>
            <p><strong>Password:</strong> ${defaultPassword}</p>
            <p>For login, visit <a href="${process.env.CLIENT_URL}/signin">here</a></p>
          `;

    const emailSent = await emailUtil.sendEmail(email, emailSubject, emailBody);

    if (emailSent) {
      res.status(201).json({
        message: [{ key: "success", value: "User registered successfully" }],
        token: token,
      });
    } else {
      res.status(500).json({
        message: [{ key: "error", value: "Email sending failed" }],
      });
    }
  } catch (error) {
    const errors = Object.keys(error.errors || {}).map((key) => ({
      key,
      value: error.errors[key].message,
    }));
    res.status(400).json({ message: errors });
    console.error(error);
  }
};

exports.bulkUploadUsers = async (req, res) => {
  try {
    // Check if role is present in the request body
    const { role,institution } = req.body;
    if (!role) {
      return res
        .status(400)
        .json({
          message: [
            { key: "error", value: "Role is Required" },
          ],
        });
    }
    // Parse module_manage to JSON
    // Handle file upload
    if (!req.files || Object.keys(req.files).length === 0) {
      return res
        .status(400)
        .json({ message: [{ key: "error", value: "File is required" }] });
    }
    const file = req.files.file;

    // Ensure the file is properly attached
    if (!file) {
      return res
        .status(400)
        .json({
          message: [{ key: "error", value: "File attachment is missing" }],
        });
    }

    // Generate a unique file name
    const uniqueFileName = `${Date.now()}_${file.name}`;
    const filePath = path.join(__dirname, "..", "uploads", uniqueFileName);

    // Move the uploaded file to the server
    file.mv(filePath, async (err) => {
      if (err) {
        console.error("Error saving file:", err);
        return res
          .status(500)
          .json({ message: [{ key: "error", value: "Error saving file" }] });
      }

      const results = [];

      // Read the CSV file
      fs.createReadStream(filePath)
        .pipe(csvParser())
        .on("data", (data) => {
          results.push(data);
        })
        .on("end", async () => {
          try {
            const users = [];
            for (const userData of results) {
              const { rollno, email, firstName,lastName, phone, degree,department,year } =
                userData;

              const existingAccess = await User_Access.findOne({ email });
              if (existingAccess) {
                console.log(`${email}   failed (User already exists)`);
                continue; // Skip existing users
              }
              let imageUrl = `${process.env.SUPABASE_URL}/storage/v1/object/public/Placement/access_user/profile/default_profile_image.jpg`;

              const defaultPassword = "Mern@143";

              const userAccess = new User_Access({
                rollno,
                email,
                firstName,
                lastName,
                phone,
                password: defaultPassword,
                degree,
                department,
                year,   
                role,
                institution,
                profile: imageUrl,
              });

              try {
                await userAccess.save();
                users.push(userAccess);

                // Email sending logic
                const emailSubject = "Your New User Password";
                const emailBody = `
                        <p><strong>Welcome to the Placement Dashboard</strong></p>
                        <p>You have been added as a User:</p>
                        <p><strong>User Email:</strong> ${email}</p>
                        <p><strong>Password:</strong> ${defaultPassword}</p>
                        <p>For login, visit <a href="${process.env.CLIENT_URL}/signin">here</a></p>
                      `;
                await emailUtil.sendEmail(email, emailSubject, emailBody);

                console.log(`${email}   success`);
              } catch (saveError) {
                console.log(`${email}   failed (Error saving user)`);
                console.error("Error saving user:", saveError);
              }
            }

            // Delete the uploaded file after processing
            fs.unlinkSync(filePath);

            res.status(201).json({
              message: [
                { key: "success", value: "Users registered successfully" },
              ],
              users: users,
            });
          } catch (err) {
            console.error("Error processing CSV data:", err);
            res
              .status(500)
              .json({
                message: [{ key: "error", value: "Internal server error" }],
              });
          }
        });
    });
  } catch (error) {
    console.error("Error uploading users:", error);
    res
      .status(500)
      .json({ message: [{ key: "error", value: "Internal server error" }] });
  }
};

exports.StudentAddByAdmin = async (req, res) => {
  try {
    const {
      role,
      email,
      firstName,
      lastName,
      rollno,
      phone,
      degree,
      department,
      year,
      gender,
      institution,
      verification
    } = req.body;

    // Validate required fields
    if (!role || !email || !firstName || !lastName || !rollno || !phone || !degree || !year || !gender || !institution) {
      return res.status(400).json({
        message: [{ key: "error", value: "All fields are required" }],
      });
    }

    // Check if the user already exists
    const existingSuperAdminAddByAdmin = await User_Access.findOne({ email });
    if (existingSuperAdminAddByAdmin) {
      return res
        .status(403)
        .json({ message: [{ key: "error", value: "User already exists" }] });
    }

    let imageUrl;
    const imageFile = req.files?.profile;

    if (imageFile) {
      // Validate image size
      if (imageFile.size > 5 * 1024 * 1024) {
        return res.status(400).json({
          message: [
            { key: "error", value: "Image size exceeds the 5MB limit" },
          ],
        });
      }

      // Upload image to Supabase
      const uniqueFileName = `${Date.now()}_${imageFile.name}`;
      const { data, error } = await supabase.storage
        .from("Placement/access_user/profile")
        .upload(uniqueFileName, imageFile.data);

      if (error) {
        console.error("Error uploading image to Supabase:", error);
        return res.status(500).json({
          message: [
            { key: "error", value: "Error uploading image to Supabase" },
          ],
        });
      }

      imageUrl = `${process.env.SUPABASE_URL}/storage/v1/object/public/Placement/access_user/profile/${uniqueFileName}`;
    } else {
      imageUrl = `${process.env.SUPABASE_URL}/storage/v1/object/public/Placement/access_user/profile/default_profile_image.jpg`;
    }

    // Default password
    const defaultPassword = "Mern@143";

    // Email content
    const emailSubject = "Your New Admin by Placement HUB";
    const emailBody = `
            <p><strong>Welcome to the Placement Dashboard</strong></p>
            <p>You have been added as a User:</p>
            <p><strong>User Roll No:</strong> ${rollno}</p>
            <p><strong>User Email:</strong> ${email}</p>
            <p><strong>Password:</strong> ${defaultPassword}</p>
            <p>For login, visit <a href="${process.env.CLIENT_URL}/signin">here</a></p>
          `;

    const emailSent = await emailUtil.sendEmail(email, emailSubject, emailBody);

    if (!emailSent) {
      return res.status(500).json({
        message: [{ key: "error", value: "Email sending failed" }],
      });
    }

    const SuperAdminAddByAdmin = await User_Access.create({
      role,
      email,
      firstName,
      lastName,
      rollno,
      phone,
      password: defaultPassword,
      degree,
      department,
      year,
      gender,
      profile: imageUrl,
      institution,
      verification
    });

    // Create token
    const token = createSecretToken(SuperAdminAddByAdmin._id);

    res.status(201).json({
      message: [{ key: "success", value: "User registered successfully" }],
      token: token,
    });
  } catch (error) {
    const errors = Object.keys(error.errors || {}).map((key) => ({
      key,
      value: error.errors[key].message,
    }));
    res.status(400).json({ message: errors });
    console.error(error);
  }
};




// const twilio = require('twilio');
// const { TWILIO_ACCOUNT_SID, TWILIO_AUTH_TOKEN, TWILIO_PHONE_NUMBER } = process.env;

// const client = twilio(TWILIO_ACCOUNT_SID, TWILIO_AUTH_TOKEN);

// exports.AccessUserMobile = async (req, res) => {
//   try {
//     const {
//       empid,
//       email,
//       firstName,
//       lastName,
//       phone,
//       designation,
//       role,
//       gender,
//       institution,
//       degree,
//       department
//     } = req.body;
//     const existingEmployee = await User_Access.findOne({ email });

//     if (existingEmployee) {
//       return res
//         .status(403)
//         .json({ message: [{ key: "error", value: "User already exists" }] });
//     }

//     let imageUrl;

//     const imageFile = req.files?.profile;
//     if (imageFile) {
//       if (imageFile.size > 5 * 1024 * 1024) {
//         return res.status(400).json({
//           message: [
//             { key: "error", value: "Image size exceeds the 5MB limit" },
//           ],
//         });
//       }

//       const uniqueFileName = `${Date.now()}_${imageFile.name}`;

//       const { data, error } = await supabase.storage
//         .from("Placement/access_user/profile")
//         .upload(uniqueFileName, imageFile.data);

//       if (error) {
//         console.error("Error uploading image to Supabase:", error);
//         return res.status(500).json({
//           message: [
//             { key: "error", value: "Error uploading image to Supabase" },
//           ],
//         });
//       }

//       imageUrl = `${process.env.SUPABASE_URL}/storage/v1/object/public/Placement/access_user/profile/${uniqueFileName}`;
//     } else {
//       imageUrl = `${process.env.SUPABASE_URL}/storage/v1/object/public/Placement/access_user/profile/default_profile_image.jpg`;
//     }

//     const defaultPassword = "Mern@143";
    

//     const smsBody = `
//       Welcome to the Placement Dashboard.
//       You have been added as a User.
//       User Emp Id: ${empid}
//       User Email: ${email}
//       Password: ${defaultPassword}
//       For login, visit ${BASE_URL}/signin
//     `;

//     try {
//       await client.messages.create({
//         body: smsBody,
//         from: TWILIO_PHONE_NUMBER,
//         to: phone, // Ensure this field contains valid phone numbers
//       });
//       const addStaff = await User_Access.create({
//         role,
//         email,
//         firstName,
//         lastName,
//         empid,
//         phone,
//         password: defaultPassword,
//         designation,
//         gender,
//         profile: imageUrl,
//         institution,
//         degree,
//         department,
//         createdBy: req.user.email
//       });
  
//       const token = createSecretToken(addStaff._id);

//       res.status(201).json({
//         message: [{ key: "success", value: "User registered successfully" }],
//         token: token,
//       });
//     } catch (error) {
//       console.error("Failed to send SMS:", error);
//       res.status(500).json({
//         message: [{ key: "error", value: "SMS sending failed" }],
//       });
//     }
//   } catch (error) {
//     const errors = Object.keys(error.errors || {}).map((key) => ({
//       key,
//       value: error.errors[key].message,
//     }));
//     res.status(400).json({ message: errors });
//     console.error(error);
//   }
// };