const fs = require("fs");
const path = require("path");
const { PDFDocument } = require("pdf-lib");
const puppeteer = require("puppeteer");
const config = require("config");
const PlacementRegister = require("../models/PlacementRegisterModal");
const { sendEmail } = require("../utils/sendEmail");
const User_Access = require("../models/AddUserModal");
const pug = require('pug');

const CLIENT_URL = config.get("CLIENT_URL");

const { createClient } = require("@supabase/supabase-js");
const supabaseKey = process.env.SUPABASE_KEY;
const supabaseUrl = process.env.SUPABASE_URL;
 
const supabase = createClient(supabaseUrl, supabaseKey);
 
exports.createPlacementRegister = async (req, res) => {
  try {
    const {
      rollno,
      firstName,
      lastName,
      dob,
      gender,
      email,
      alternateEmail,
      phone,
      address,
      degree,
      department,
      year,
      summary,
      educationalBackground,
      professionalExperience,
      certificationsCourses,
      projectExecution,
        achievements,
        socialMedias,
        verification,
        institution,
        selectedPdfType
        
       
    } = req.body;
    
    const existingUser = await PlacementRegister.findOne({ email })

    if (existingUser) {
      return res
        .status(403)
        .json({ message: [{ key: 'error', value: 'User already exists' }] })
    }

    let parsedEducationalBackground;
    try {
      parsedEducationalBackground = JSON.parse(educationalBackground);
      if (
        typeof parsedEducationalBackground !== "object" ||
        Array.isArray(parsedEducationalBackground)
      ) {
        throw new Error("Parsed educationalBackground is not an object");
      }
    } catch (parseError) {
      console.error("Error parsing educationalBackground:", parseError);
      return res.status(400).json({
        message: [{ key: "error", value: "Invalid educationalBackground format" }],
      });
    }
    let parsedProfessionalExperience;
    if (professionalExperience) {
      try {
        parsedProfessionalExperience = JSON.parse(professionalExperience);
      } catch (parseError) {
        console.error("Error parsing professionalExperience:", parseError);
        return res.status(400).json({
          message: "Invalid professionalExperience format",
        });
      }
    }
 
  
    let parsedProjectExecution;
    if (projectExecution) {
      try {
        parsedProjectExecution = JSON.parse(projectExecution);
      } catch (parseError) {
        console.error("Error parsing projectExecution:", parseError);
        return res.status(400).json({
          message: "Invalid projectExecution format",
        });
      }
    }


    let parsedCertificationsCourses;
    if (certificationsCourses) {
      try {
        parsedCertificationsCourses = JSON.parse(certificationsCourses);
      } catch (parseError) {
        console.error("Error parsing certificationsCourses:", parseError);
        return res.status(400).json({
          message: "Invalid certificationsCourses format",
        });
      }
    }
 
    let parsedAchievements;
    if (achievements) {
      try {
        parsedAchievements = JSON.parse(achievements);
      } catch (parseError) {
        console.error("Error parsing achievements:", parseError);
        return res.status(400).json({
          message: "Invalid achievements format",
        });
      }
    }
    let parsedSocialMedias;
    if (socialMedias) {
      try {
        parsedSocialMedias = JSON.parse(socialMedias);
      } catch (parseError) {
        console.error("Error parsing socialMedias:", parseError);
        return res.status(400).json({
          message: "Invalid socialMedias format",
        });
      }
    }
 
    let resumeUrl = null;
    const resumeFile = req.files?.resume;

    if (resumeFile) {
      if (resumeFile.size > 5 * 1024 * 1024) {
        return res.status(400).json({
          message: [{ key: 'error', value: 'Resume file size exceeds the 5MB limit' }],
        });
      }

      const uniqueFileName = `${Date.now()}_${resumeFile.name}`;
      const { data, error } = await supabase.storage
        .from('Placement/access_student/resume')
        .upload(uniqueFileName, resumeFile.data);

      if (error) {
        console.error('Error uploading file to Supabase:', error);
        return res.status(500).json({
          message: [{ key: 'error', value: 'Error uploading file to Supabase' }],
        });
      }

      resumeUrl = `${process.env.SUPABASE_URL}/storage/v1/object/public/Placement/access_student/resume/${uniqueFileName}`;
    }



    let imageUrl = null;
    const imageFile = req.files?.image;

    if (imageFile) {
      if (imageFile.size > 5 * 1024 * 1024) {
        return res.status(400).json({
          message: [{ key: 'error', value: 'image file size exceeds the 5MB limit' }],
        });
      }

      const uniqueFileName = `${Date.now()}_${imageFile.name}`;
      const { data, error } = await supabase.storage
        .from('Placement/access_student/image')
        .upload(uniqueFileName, imageFile.data);

      if (error) {
        console.error('Error uploading file to Supabase:', error);
        return res.status(500).json({
          message: [{ key: 'error', value: 'Error uploading file to Supabase' }],
        });
      }

      imageUrl = `${process.env.SUPABASE_URL}/storage/v1/object/public/Placement/access_student/image/${uniqueFileName}`;
    }

    let tenthMarksheetUrl,
    twelfthMarksheetUrl,
    ugSemMarksheetsUrls = [],
    pgSemMarksheetsUrls = [],
    diplomaMarksheetsUrls = [];
 
 
  // Handle tenthmarksheet file upload
  const tenthMarksheetFile = req.files?.tenthmarksheet;
  if (tenthMarksheetFile) {
    if (tenthMarksheetFile.size > 5 * 1024 * 1024) {
      return res.status(400).json({
        message: [
          {
            key: "error",
            value: "tenthmarksheet size exceeds the 5MB limit",
          },
        ],
      });
    }
 
    const uniqueFileName = `${Date.now()}_${tenthMarksheetFile.name}`;
    const { data, error } = await supabase.storage
      .from("Placement/access_student/tenthmarksheet")
      .upload(uniqueFileName, tenthMarksheetFile.data);
 
    if (error) {
      console.error("Error uploading tenthmarksheet to Supabase:", error);
      return res.status(500).json({
        message: [
          {
            key: "error",
            value: "Error uploading tenthmarksheet to Supabase",
          },
        ],
      });
    }
 
    tenthMarksheetUrl = `${process.env.SUPABASE_URL}/storage/v1/object/public/Placement/access_student/tenthmarksheet/${uniqueFileName}`;
  }
 
  // Handle twelfthmarksheet file upload
  const twelfthMarksheetFile = req.files?.twelfthmarksheet;
  if (twelfthMarksheetFile) {
    if (twelfthMarksheetFile.size > 5 * 1024 * 1024) {
      return res.status(400).json({
        message: [
          {
            key: "error",
            value: "twelfthmarksheet size exceeds the 5MB limit",
          },
        ],
      });
    }
 
    const uniqueFileName = `${Date.now()}_${twelfthMarksheetFile.name}`;
    const { data, error } = await supabase.storage
      .from("Placement/access_student/twelfthmarksheet")
      .upload(uniqueFileName, twelfthMarksheetFile.data);
    if (error) {
      console.error("Error uploading twelfthmarksheet to Supabase:", error);
      return res.status(500).json({
        message: [
          {
            key: "error",
            value: "Error uploading twelfthmarksheet to Supabase",
          },
        ],
      });
    }
 
    twelfthMarksheetUrl = `${process.env.SUPABASE_URL}/storage/v1/object/public/Placement/access_student/twelfthmarksheet/${uniqueFileName}`;
  }
 
  const semMarksheetFiles = req.files?.ugSemMarksheets;
 
  if (semMarksheetFiles && semMarksheetFiles.length > 0) {
    for (const semMarksheetFile of semMarksheetFiles) {
      if (semMarksheetFile.size > 5 * 1024 * 1024) {
        return res.status(400).json({
          message: [
            {
              key: "error",
              value: `sem marksheet size exceeds the 5MB limit: ${semMarksheetFile.name}`,
            },
          ],
        });
      }
      const uniqueFileName = `${Date.now()}_${semMarksheetFile.name}`;
      const { data, error } = await supabase.storage
        .from("Placement/access_student/ugsemmarksheets")
        .upload(uniqueFileName, semMarksheetFile.data);
      if (error) {
        console.error("Error uploading sem marksheet to Supabase:", error);
        return res.status(500).json({
          message: [
            {
              key: "error",
              value: `Error uploading sem marksheet to Supabase: ${semMarksheetFile.name}`,
            },
          ],
        });
      }
      const semMarksheetUrl = `${process.env.SUPABASE_URL}/storage/v1/object/public/Placement/access_student/ugsemmarksheets/${uniqueFileName}`;
      ugSemMarksheetsUrls.push(semMarksheetUrl);
    }
  }
 
  const pgsemMarksheetFiles = req.files?.pgSemMarksheets;
 
  if (pgsemMarksheetFiles && pgsemMarksheetFiles.length > 0) {
      for (const pgsemMarksheetFile of pgsemMarksheetFiles) {
          if (pgsemMarksheetFile.size > 5 * 1024 * 1024) {
              return res.status(400).json({
                  message: [{ key: 'error', value: `sem marksheet size exceeds the 5MB limit: ${pgsemMarksheetFile.name}` }],
              });
          }
          const uniqueFileName = `${Date.now()}_${pgsemMarksheetFile.name}`;
          const { data, error } = await supabase.storage
              .from('Placement/access_student/pgsemmarksheets')
              .upload(uniqueFileName, pgsemMarksheetFile.data);
          if (error) {
              console.error('Error uploading sem marksheet to Supabase:', error);
              return res.status(500).json({
                  message: [{ key: 'error', value: `Error uploading sem marksheet to Supabase: ${pgsemMarksheetFile.name}` }],
              });
          }
          const pgsemMarksheetUrl = `${process.env.SUPABASE_URL}/storage/v1/object/public/Placement/access_student/pgsemmarksheets/${uniqueFileName}`;
          pgSemMarksheetsUrls.push(pgsemMarksheetUrl);
      }
  }
 
 
  const diplomaMarksheetFiles = req.files?.diplomaMarksheets;
 
  if (diplomaMarksheetFiles && diplomaMarksheetFiles.length > 0) {
    for (const diplomaMarksheetFile of diplomaMarksheetFiles) {
      if (diplomaMarksheetFile.size > 5 * 1024 * 1024) {
        return res.status(400).json({
          message: [
            {
              key: "error",
              value: `sem marksheet size exceeds the 5MB limit: ${diplomaMarksheetFile.name}`,
            },
          ],
        });
      }
      const uniqueFileName = `${Date.now()}_${diplomaMarksheetFile.name}`;
      const { data, error } = await supabase.storage
        .from("Placement/access_student/diplomamarksheets")
        .upload(uniqueFileName, diplomaMarksheetFile.data);
      if (error) {
        console.error("Error uploading sem marksheet to Supabase:", error);
        return res.status(500).json({
          message: [
            {
              key: "error",
              value: `Error uploading sem marksheet to Supabase: ${diplomaMarksheetFile.name}`,
            },
          ],
        });
      }
      const diplomaMarksheetUrl = `${process.env.SUPABASE_URL}/storage/v1/object/public/Placement/access_student/diplomamarksheets/${uniqueFileName}`;
      diplomaMarksheetsUrls.push(diplomaMarksheetUrl);
    }
  }
 
  const premiumplus = `
<!DOCTYPE html>
<html lang="en">
<head>
  <meta charset="UTF-8">
  <meta name="viewport" content="width=device-width, initial-scale=1.0">
  <title>James Moriarty's Resume</title>
  <style>
   @import url("https://fonts.googleapis.com/css?family=Montserrat");


@charset "UTF-8";
* {
  outline: none;
}

*,
*:before,
*:after {
  -webkit-box-sizing: inherit;
  -moz-box-sizing: inherit;
  box-sizing: inherit;
}

html,
body {
  -webkit-box-sizing: border-box;
  -moz-box-sizing: border-box;
  box-sizing: border-box;
  margin: 0;
  padding: 0;
  -webkit-transition: 0.5s;
  transition: 0.5s;
  background:  #ffffff;
  cursor: default;
  font-family: "Montserrat", sans-serif;
  font-size: 16px;
}

a {
  text-decoration: none;
  color:  #ffffff;
  display: block;
  transition-duration: 0.3s;
}

ul {
  list-style-type: none;
  padding: 0;
}

h2 {
}

h3 {
  color:  #ffb300;
  margin: 10px 0;
  text-transform: uppercase;
  font-size: 1.25em;
}

.resume {
  width: 960px;
  background:  #1a237e;
  color:  #ffffff;
  margin: 20px auto;
  box-shadow: 10px 10px  #0e1442;
  position: relative;
  display: flex;
}
.resume .base,
.resume .func {
  box-sizing: border-box;
  float: left;
}
.resume .base > div,
.resume .func > div {
  padding-bottom: 10px;
}
.resume .base > div:last-of-type,
.resume .func > div:last-of-type {
  padding-bottom: 0;
}
.resume .base {
  width: 30%;
  padding: 30px 15px;
  background:   #283593;
  color:  #ffffff;
}
.resume .base .profile {
  background:  #ffb300;
  padding: 30px 15px 40px 15px;
  margin: -30px -15px 45px -15px;
  position: relative;
  z-index: 2;
}
.resume .base .profile::after {
  content: "";
  position: absolute;
  background:   #303f9f;
  width: 100%;
  height: 30px;
  bottom: -15px;
  left: 0;
  transform: skewY(-5deg);
  z-index: -1;
}
.resume .base .profile .photo img {
  width: 100%;
  border-radius: 50%;
}
.resume .base .profile .photo {
  display: flex;
  justify-content: center;
  align-items: center;
}
.resume .base .profile .fa-rocket {
  font-size: 100px;
  text-align: center;
  margin: auto;
  color:   #283593;
}
.resume .base .profile .info {
  text-align: center;
  color:  #ffffff;
}
.resume .base .profile .info .name {
  margin-top: 10px;
  margin-bottom: 0;
  font-size: 1.75em;
  color:  #1a237e;
}
.resume .base .profile .info .job {
  margin-top: 10px;
  margin-bottom: 0;
  font-size: 1.5em;
  color:   #283593;
}
.resume .base .contact div {
  line-height: 24px;
}
.resume .base .contact div a:hover {
  color:  #fdd835;
}
.resume .base .contact div a:hover span::after {
  width: 100%;
}
.resume .base .contact div:hover i {
  color:  #fdd835;
}
.resume .base .contact div i {
  color:  #ffb300;
  width: 20px;
  height: 20px;
  font-size: 20px;
  text-align: center;
  margin-right: 15px;
  transition-duration: 0.3s;
}
.resume .base .contact div span {
  position: relative;
}
.resume .base .contact div span::after {
  content: "";
  position: absolute;
  background:  #fdd835;
  height: 1px;
  width: 0;
  bottom: 0;
  left: 0;
  transition-duration: 0.3s;
}
.resume .base .follow .box {
  text-align: center;
  vertical-align: middle;
}
.resume .base .follow .box a {
  display: inline-block;
  vertical-align: text-bottom;
}
.resume .base .follow .box a:hover i {
  background:  #fdd835;
  border-radius: 5px;
  transform: rotate(45deg) scale(0.8);
}
.resume .base .follow .box a:hover i::before {
  transform: rotate(-45deg) scale(1.5);
}
.resume .base .follow .box i {
  display: inline-block;
  font-size: 30px;
  background:  #ffb300;
  width: 60px;
  height: 60px;
  border-radius: 50%;
  line-height: 60px;
  color:   #283593;
  margin: 0 10px 10px 10px;
  transition-duration: 0.3s;
}
.resume .base .follow .box i::before {
  transition-duration: 0.3s;
}
.resume .base .follow .box i.fa::before {
  display: block;
}
.resume .func {
  width: 100%;
  padding: 30px;
}
.resume .func:hover > div {
  transition-duration: 0.5s;
}
.resume .func:hover > div:hover h3 i {
  transform: scale(1.25);
}
.resume .func:hover > div:not(:hover) {
  opacity: 0.5;
}
.resume .func h3 {
  transition-duration: 0.3s;
  margin-top: 0;
}
.resume .func h3 i {
  color:   #283593;
  background:  #ffb300;
  width: 42px;
  height: 42px;
  font-size: 20px;
  line-height: 42px;
  border-radius: 50%;
  text-align: center;
  vertical-align: middle;
  margin-right: 8px;
  transition-duration: 0.3s;
}
.resume .func .work,
.resume .func .edu {
  float: left;
}
.resume .func .work small,
.resume .func .edu small {
  display: block;
  opacity: 0.7;
}
.resume .func .work ul li,
.resume .func .edu ul li {
  position: relative;
  margin-left: 15px;
  padding-left: 25px;
  padding-bottom: 15px;
}
.resume .func .work ul li:hover::before,
.resume .func .edu ul li:hover::before {
  animation: circle 1.2s infinite;
}
.resume .func .work ul li:hover span,
.resume .func .edu ul li:hover span {
  color:  #fdd835;
}
@keyframes circle {
  from {
    box-shadow: 0 0 0 0px  #fdd835;
  }
  to {
    box-shadow: 0 0 0 6px rgba(255, 255, 255, 0);
  }
}
.resume .func .work ul li:first-of-type::before,
.resume .func .edu ul li:first-of-type::before {
  width: 10px;
  height: 10px;
  left: 1px;
}
.resume .func .work ul li:last-of-type,
.resume .func .edu ul li:last-of-type {
  padding-bottom: 3px;
}
.resume .func .work ul li:last-of-type::after,
.resume .func .edu ul li:last-of-type::after {
  border-radius: 1.5px;
}
.resume .func .work ul li::before,
.resume .func .work ul li::after,
.resume .func .edu ul li::before,
.resume .func .edu ul li::after {
  content: "";
  display: block;
  position: absolute;
}
.resume .func .work ul li::before,
.resume .func .edu ul li::before {
  width: 7px;
  height: 7px;
  border: 3px solid  #ffffff;
  background:  #ffb300;
  border-radius: 50%;
  left: 3px;
  z-index: 1;
}
.resume .func .work ul li::after,
.resume .func .edu ul li::after {
  width: 3px;
  height: 100%;
  background:  #ffffff;
  left: 5px;
  top: 0;
}
.resume .func .work ul li span,
.resume .func .edu ul li span {
  transition-duration: 0.3s;
}
.resume .func .work {
  width: 48%;
  background:   #283593;
  padding: 15px;
  margin: 0 4% 15px 0;
}
.resume .func .edu {
  width: 48%;
  background:   #283593;
  padding: 15px;
}
.resume .func .skills-prog {
  clear: both;
  background:   #283593;
  padding: 15px;
}
.resume .func .skills-prog ul {
  margin-left: 15px;
}
.resume .func .skills-prog ul li {
  margin-bottom: 8px;
  display: flex;
  align-items: center;
  transition-duration: 0.3s;
}
.resume .func .skills-prog ul li:hover {
  color:  #fdd835;
}
.resume .func .skills-prog ul li:hover .skills-bar .bar {
  background:  #fdd835;
  box-shadow: 0 0 0 1px  #fdd835;
}
.resume .func .skills-prog ul li span {
  display: block;
  width: 120px;
}
.resume .func .skills-prog ul li .skills-bar {
  background:  #ffffff;
  height: 2px;
  width: calc(100% - 120px);
  position: relative;
  border-radius: 2px;
}
.resume .func .skills-prog ul li .skills-bar .bar {
  position: absolute;
  top: -1px;
  height: 4px;
  background:  #ffb300;
  box-shadow: 0 0 0  #ffb300;
  border-radius: 5px;
}
.resume .func .skills-soft {
  clear: both;
  background:   #283593;
  padding: 15px;
  margin: 15px 0 0;
}
.resume .func .skills-soft ul {
  display: flex;
  justify-content: space-between;
  text-align: center;
}
.resume .func .skills-soft ul li {
  position: relative;
}
.resume .func .skills-soft ul li:hover svg .cbar {
  stroke:  #fdd835;
  stroke-width: 4px;
}
.resume .func .skills-soft ul li:hover span,
.resume .func .skills-soft ul li:hover small {
  transform: scale(1.2);
}
.resume .func .skills-soft ul li svg {
  width: 95%;
  fill: transparent;
  transform: rotate(-90deg);
}
.resume .func .skills-soft ul li svg circle {
  stroke-width: 1px;
  stroke:  #ffffff;
}
.resume .func .skills-soft ul li svg .cbar {
  stroke-width: 3px;
  stroke:  #ffb300;
  stroke-linecap: round;
}
.resume .func .skills-soft ul li span,
.resume .func .skills-soft ul li small {
  position: absolute;
  display: block;
  width: 100%;
  top: 52%;
  transition-duration: 0.3s;
}
.resume .func .skills-soft ul li span {
  top: 40%;
}
.resume .func .interests {
  background:   #283593;
  margin: 15px 0 0;
  padding: 15px;
}
.resume .func .interests-items {
  box-sizing: border-box;
  padding: 0 0 15px;
  width: 100%;
  text-align: center;
  display: flex;
  justify-content: space-between;
}
.resume .func .interests-items div {
  display: flex;
  flex-direction: column;
  justify-content: center;
  align-items: center;
  width: 100px;
  height: 100px;
  border-radius: 50%;
}
.resume .func .interests-items div:hover i {
  transform: scale(1.2);
}
.resume .func .interests-items div:hover span {
  color:  #fdd835;
  transition-duration: 0.3s;
}
.resume .func .interests-items div i {
  font-size: 45px;
  width: 60px;
  height: 70px;
  line-height: 60px;
  color:  #ffb300;
  transition-duration: 0.3s;
}
.resume .func .interests-items div span {
  display: block;
}
.Certification {
    margin-top: 20px;
}

.certification-item {
    margin-bottom: 15px;
}

.name {
    margin: 5px 0;
}

  </style>
</head>
<body>
 <div class="resume">
    <div class="base">
        <div class="profile">
            <div class="photo">
                <!--<img src="" /> -->
                <i class="fas fa-rocket"></i>
            </div>
            <div class="info">
                <h1 class="name">${firstName}</h1>
                <h2 class="job">${lastName}</h2>
            </div>
        </div>
        <div class="about">
            <h3>About Me</h3>
            I'm a web designer for Fiserv, specializing in web design, graphic design, and UX. Experienced with the Adobe Creative Suite, responsive design, social media management, and prototyping.
        </div>
        <div class="contact">
            <h3>Contact Me</h3>
            <div class="call"><i class="fas fa-phone"></i><span>${phone}</span></div>
            <div class="website"><i class="fas fa-home"></i><span>${email}</span></div>
            <div class="address"><i class="fas fa-map-marker"></i><span>${address}</span></div>
        </div>
        
        ${parsedAchievements?.length ? `
            <h3>Achievements</h3>
            ${parsedAchievements.slice(0, 2).map(achievement => `
                <div class="achievement">
                    <div class="name"><i class="fas fa-trophy"></i><span>${achievement.name}</span></div>
                    <div class="date"><i class="fas fa-calendar"></i><span>${achievement.heldOn}</span></div>
                    <div class="type"><i class="fas fa-tag"></i><span>${achievement.type}</span></div>
                </div>
            `).join('')}
        ` : ''}
        
        ${parsedCertificationsCourses?.certifications?.length > 0 ? `
          <h3>Certification</h3>
          <div class="Certification">
              ${parsedCertificationsCourses?.certifications.slice(0, 2).map(certification => `
                  <div class="certification-item">
                      <div class="name"><i class="fas fa-trophy"></i><span>${certification.certificationName}</span></div>
                      <div class="name"><i class="fas fa-trophy"></i><span>${certification.issuingOrganization}</span></div>
                      <div class="name"><i class="fas fa-trophy"></i><span>${new Date(certification.startDate).toLocaleDateString()} - ${new Date(certification.endDate).toLocaleDateString()}</span></div>
                  </div>
              `).join('<br/>')}
          </div>
      ` : ''}
      
      
    </div>

    <div class="func">
        <div class="work">
        ${parsedEducationalBackground?.postgraduate || parsedEducationalBackground?.undergraduate || parsedEducationalBackground?.hslc ? `

            <h3>Education</h3>
            <ul>
                ${parsedEducationalBackground?.postgraduate ? `
                    <li><span>${parsedEducationalBackground?.postgraduate?.collegeName}</span><small>${parsedEducationalBackground?.postgraduate?.degree}</small><small>${parsedEducationalBackground?.postgraduate?.graduationYear}</small></li>
                ` : ''}

                ${parsedEducationalBackground?.undergraduate ? `
                    <li><span>${parsedEducationalBackground?.undergraduate?.collegeName}</span><small>${parsedEducationalBackground?.undergraduate?.degree}</small><small>${parsedEducationalBackground?.undergraduate?.graduationYear}</small></li>
                ` : ''}

                ${parsedEducationalBackground?.hslc ? `
                    <li><span>${parsedEducationalBackground?.hslc?.schoolName}</span><small>${parsedEducationalBackground?.hslc?.percentage}</small><small>${parsedEducationalBackground?.hslc?.yearOfPassing}</small></li>
                ` : ''}
            </ul>
        </div>
        ` : ''}

        ${parsedProfessionalExperience?.internships?.length > 0 ? `

        <div class="edu">

            <h3><i class="fa fa-graduation-cap"></i>Professional Experience</h3>
            <ul>
                ${parsedProfessionalExperience?.internships.slice(0, 2).map(internship => `
                    <li><span>${internship.companyName}<br>${internship.jobTitle}</span><small>${internship.responsibilitiesAchievements}</small><small>${internship.startDate}-${internship.endDate}</small></li>
                `).join('')}
            </ul>

        </div>
            ` : ''}
        ${parsedProjectExecution?.academicProjects?.length > 0 ? `

        <div class="work">
            <h3>Academy Projects</h3>
            <ul>
                ${parsedProjectExecution?.academicProjects?.length ? parsedProjectExecution.academicProjects.slice(0, 2).map(project => `
                    <li>
                        <span>${project.projectTitle}</span>
                        <small>Role: ${project.roleInProject}</small>
                        <small>Technologies Used: ${project.technologiesUsed.join(', ')}</small>
                        <small>Duration: ${project.duration}</small>
                    </li>
                `).join('') : '<li>No academic projects found.</li>'}
            </ul>
        </div>
                    ` : ''}

        ${parsedProjectExecution?.personalProjects?.length > 0 ? `

        <div class="edu">
            <h3><i class="fa fa-graduation-cap"></i>Personal Projects</h3>
            <ul>
                ${parsedProjectExecution?.personalProjects?.length ? parsedProjectExecution.personalProjects.slice(0, 2).map(project => `
                    <li>
                        <span>${project.projectTitle}</span>
                        <small>Role: ${project.gitHubUrl}</small>
                        <small>Technologies Used: ${project.technologiesUsed.join(', ')}</small>
                        <small>Duration: ${project.duration}</small>
                    </li>
                `).join('') : '<li>No personal projects found.</li>'}
            </ul>
        </div> ` : ''}


        <div class="skills-prog">
            <h3><i class="fas fa-code"></i>Skills</h3>
            <ul>
                <li data-percent="95"><span>Programing Skills</span>
                ${parsedProfessionalExperience?.skillset?.programmingLanguages?.length > 0 ? `
                  <ul>
                      ${parsedProfessionalExperience?.skillset?.programmingLanguages?.join(', ')}
                  </ul>
              ` : ''}
                              </li>
                <li data-percent="95"><span>tools Technologies</span>
                ${parsedProfessionalExperience?.skillset?.toolsTechnologies?.length > 0 ? `
                  <ul>
                      ${parsedProfessionalExperience?.skillset?.toolsTechnologies?.join(', ')}
                  </ul>
              ` : ''}
                    </li>
                  <li data-percent="95"><span>FrameWork Library</span>
                ${parsedProfessionalExperience?.skillset?.frameworksLibraries?.length > 0 ? `
                  <ul>
                      ${parsedProfessionalExperience?.skillset?.frameworksLibraries?.join(', ')}
                  </ul>
              ` : ''}
                    </li>
                <li data-percent="95"><span>Soft Skils</span>
                ${parsedProfessionalExperience?.skillset?.softSkills?.length > 0 ? `
                  <ul>
                      ${parsedProfessionalExperience?.skillset?.softSkills?.join(', ')}
                  </ul>
              ` : ''}
                    </li>
            </ul>
        </div>

        <div class="Certification">
             ${parsedSocialMedias?.linkedInProfileUrl || parsedSocialMedias?.personalWebsiteUrl || parsedSocialMedias?.gitHubUrl ? `
              <h3>Social Media</h3>
              <div class="certification-item">
                  ${parsedSocialMedias.linkedInProfileUrl ? `   <div class="call"><span>${parsedSocialMedias.linkedInProfileUrl}</span></div>` : ''}
                  ${parsedSocialMedias.personalWebsiteUrl ? ` <div class="call"><span>${parsedSocialMedias.personalWebsiteUrl}</span></div>` : ''}
                  ${parsedSocialMedias.gitHubUrl ? `<div class="call"><span>${parsedSocialMedias.gitHubUrl}</span></div>` : ''}
              </div>
      ` : ''}
        </div>
    </div>
</div>

</body>
</html>

  `;
  const premium = `
 <!DOCTYPE html>
<html lang="en">
<head>
    <title>Orbit - Bootstrap 5 Resume/CV Template for Developers</title>
    
    <!-- Meta -->
    <meta charset="utf-8">
    <meta http-equiv="X-UA-Compatible" content="IE=edge">
    <meta name="viewport" content="width=device-width, initial-scale=1.0">
    <meta name="description" content="Responsive HTML5 Resume/CV Template for Developers">
    <meta name="author" content="Xiaoying Riley at 3rd Wave Media">    
    <link rel="shortcut icon" href="favicon.ico">  
    <!-- Google Font -->
    <link href='https://fonts.googleapis.com/css?family=Roboto:400,500,400italic,300italic,300,500italic,700,700italic,900,900italic' rel='stylesheet' type='text/css'>
    <!-- FontAwesome JS-->
	<!-- <script defer src="assets/fontawesome/js/all.min.js"></script> -->
    <!-- Global CSS -->
    <!-- <link rel="stylesheet" href="./assets/plugins/bootstrap/css/bootstrap.min.css">    -->
    <!-- Theme CSS -->  
    <!-- <link id="theme-style" rel="stylesheet" href="./assets/css/orbit-5.css"> -->
</head> 
<style>

    /*! 
 * Template Name: Orbit - Bootstrap 5 Resume/CV Template for Developers
 * Version: Bootstrap 5 v3.0
 * Author: Xiaoying Riley
 * Copyleft: 3rd Wave Media
 * Twitter: @3rdwave_themes
 * Website: http://themes.3rdwavemedia.com/
*/
body {
  font-family: "Roboto", sans-serif;
  color: #545E6C;
  background: #f5f5f5;
  font-size: 14px;
  -webkit-font-smoothing: antialiased;
  -moz-osx-font-smoothing: grayscale;
}

h1, h2, h3, h4, h5, h6 {
  font-weight: 700;
}

a {
  color: #f47c03;
  text-decoration: none;
}
a:hover {
  text-decoration: underline;
  color: #a85502;
  -webkit-transition: all 0.4s ease-in-out;
  -moz-transition: all 0.4s ease-in-out;
  -ms-transition: all 0.4s ease-in-out;
  -o-transition: all 0.4s ease-in-out;
}
a:focus {
  text-decoration: none;
}

p {
  line-height: 1.5;
}

.wrapper {
  background: #FDA246;
  max-width: 960px;
  margin: 0 auto;
  position: relative;
  -webkit-box-shadow: 0px 2px 4px rgba(0, 0, 0, 0.1);
  -moz-box-shadow: 0px 2px 4px rgba(0, 0, 0, 0.1);
  box-shadow: 0px 2px 4px rgba(0, 0, 0, 0.1);
}

.sidebar-wrapper {
  background: #FDA246;
  position: absolute;
  left: 0;
  width: 240px;
  height: 100%;
  min-height: 800px;
  color: #fff;
}
.sidebar-wrapper a {
  color: #fff;
}
.sidebar-wrapper .profile-container {
  padding: 30px;
  background: rgba(0, 0, 0, 0.2);
  text-align: center;
  color: #fff;
}
.sidebar-wrapper .name {
  font-size: 32px;
  font-weight: 900;
  margin-top: 0;
  margin-bottom: 10px;
}
.sidebar-wrapper .tagline {
  color: rgba(255, 255, 255, 0.6);
  font-size: 16px;
  font-weight: 400;
  margin-top: 0;
  margin-bottom: 0;
}
.sidebar-wrapper .profile {
  margin-bottom: 15px;
}
.sidebar-wrapper .contact-list .svg-inline--fa {
  margin-left: 5px;
  font-size: 18px;
  vertical-align: middle;
}
.sidebar-wrapper .contact-list li {
  margin-bottom: 15px;
}
.sidebar-wrapper .contact-list li:last-child {
  margin-bottom: 0;
}
.sidebar-wrapper .contact-list .email .svg-inline--fa {
  font-size: 14px;
}
.sidebar-wrapper .container-block {
  padding: 15px;
}
.sidebar-wrapper .container-block-title {
  text-transform: uppercase;
  font-size: 16px;
  font-weight: 700;
  margin-top: 0;
  margin-bottom: 15px;
}
.sidebar-wrapper .degree {
  font-size: 14px;
  margin-top: 0;
  margin-bottom: 5px;
}
.sidebar-wrapper .education-container .item {
  margin-bottom: 15px;
}
.sidebar-wrapper .education-container .item:last-child {
  margin-bottom: 0;
}
.sidebar-wrapper .education-container .meta {
  color: rgba(255, 255, 255, 0.6);
  font-weight: 500;
  margin-bottom: 0px;
  margin-top: 0;
  font-size: 14px;
}
.sidebar-wrapper .education-container .time {
  color: rgba(255, 255, 255, 0.6);
  font-weight: 500;
  margin-bottom: 0px;
}
.sidebar-wrapper .languages-container .lang-desc {
  color: rgba(255, 255, 255, 0.6);
}
.sidebar-wrapper .languages-list {
  margin-bottom: 0;
}
.sidebar-wrapper .languages-list li {
  margin-bottom: 10px;
}
.sidebar-wrapper .languages-list li:last-child {
  margin-bottom: 0;
}
.sidebar-wrapper .interests-list {
  margin-bottom: 0;
}
.sidebar-wrapper .interests-list li {
  margin-bottom: 10px;
}
.sidebar-wrapper .interests-list li:last-child {
  margin-bottom: 0;
}

.main-wrapper {
  background: #fff;
  padding: 60px;
  padding-left: 300px;
}
.main-wrapper .section-title {
  text-transform: uppercase;
  font-size: 20px;
  font-weight: 500;
  color: #f47c03;
  position: relative;
  margin-top: 0;
}
.main-wrapper .section-title .icon-holder {
  width: 30px;
  height: 30px;
  margin-left: 8px;
  display: inline-block;
  color: #fff;
  -webkit-border-radius: 50%;
  -moz-border-radius: 50%;
  -ms-border-radius: 50%;
  -o-border-radius: 50%;
  border-radius: 50%;
  -moz-background-clip: padding;
  -webkit-background-clip: padding-box;
  background-clip: padding-box;
  background: #f47c03;
  text-align: center;
  font-size: 16px;
  position: relative;
  top: -2px;
  padding-top: 2px;
}
.main-wrapper .section-title .icon-holder .svg-inline--fa {
  font-size: 14px;
}
.main-wrapper .section {
}
.main-wrapper .experiences-section .item {
  margin-bottom: 30px;
}
.main-wrapper .upper-row {
  position: relative;
  overflow: hidden;
  margin-bottom: 2px;
}
.main-wrapper .job-title {
  color: #3F4650;
  font-size: 16px;
  margin-top: 0;
  margin-bottom: 0;
  font-weight: 500;
}
.main-wrapper .time {
  position: absolute;
  right: 0;
  top: 0;
  color: #97AAC3;
}
.main-wrapper .company {
  margin-bottom: 10px;
  color: #97AAC3;
}
.main-wrapper .project-title {
  font-size: 16px;
  font-weight: 400;
  margin-top: 0;
  margin-bottom: 5px;
}
.main-wrapper .projects-section .intro {
  margin-bottom: 30px;
}
.main-wrapper .projects-section .item {
  margin-bottom: 15px;
}

.skillset .item {
  margin-bottom: 15px;
  overflow: hidden;
}
.skillset .level-title {
  font-size: 14px;
  margin-top: 0;
  margin-bottom: 12px;
}
.skillset .level-bar {
  height: 12px;
  background: #f5f5f5;
  -webkit-border-radius: 2px;
  -moz-border-radius: 2px;
  -ms-border-radius: 2px;
  -o-border-radius: 2px;
  border-radius: 2px;
  -moz-background-clip: padding;
  -webkit-background-clip: padding-box;
  background-clip: padding-box;
}
.skillset .theme-progress-bar {
  background: #febb78;
}

.footer {
  padding: 30px;
  padding-top: 60px;
}
.footer .copyleft {
  line-height: 1.6;
  color: #545E6C;
  font-size: 13px;
}
.footer .fa-heart {
  color: #fb866a;
}

@media (max-width: 767.98px) {
  .sidebar-wrapper {
    position: static;
    width: inherit;
  }
  .main-wrapper {
    padding: 30px;
  }
  .main-wrapper .time {
    position: static;
    display: block;
    margin-top: 5px;
  }
  .main-wrapper .upper-row {
    margin-bottom: 0;
  }
}
@media (min-width: 992px) {
  .skillset .level-title {
    display: inline-block;
    float: left;
    width: 30%;
    margin-bottom: 0;
  }
}

</style>
<body>
    <div class="wrapper mt-lg-5">
        <div class="sidebar-wrapper">
            <div class="profile-container">
                <h1 class="name">${firstName} ${lastName}</h1>
            </div><!--//profile-container-->
            <div class="contact-container container-block">
                <ul class="list-unstyled contact-list">
                    <li><a href="mailto: ${email}">${email}</a></li>
                    <li><a href="tel:${phone}">${phone}</a></li>
                                        ${parsedSocialMedias?.linkedInProfileUrl || parsedSocialMedias?.personalWebsiteUrl || parsedSocialMedias?.gitHubUrl ? `

                   ${parsedSocialMedias.linkedInProfileUrl ?  `<li class="linkedin"><i class="fa-brands fa-linkedin-in"></i><a href="#" target="_blank">${parsedSocialMedias?.linkedInProfileUrl}</a></li>` :''}
                   ${parsedSocialMedias.personalWebsiteUrl ?  ` <li class="github"><i class="fa-brands fa-github"></i><a href="#" target="_blank">${parsedSocialMedias?.personalWebsiteUrl}</a></li>` :''}
                   ${parsedSocialMedias.gitHubUrl ?  ` <li class="twitter"><i class="fa-brands fa-twitter"></i><a href="https://twitter.com/3rdwave_themes" target="_blank">${parsedSocialMedias?.gitHubUrl}</a></li>` :''}
                                    ` : ''}

                    </ul>
            </div><!--//contact-container-->
            <div class="education-container container-block">
                    ${parsedEducationalBackground?.postgraduate || parsedEducationalBackground?.undergraduate || parsedEducationalBackground?.hslc ? `

                <h2 class="container-block-title">Education</h2>
                <div class="item">
                                ${parsedEducationalBackground?.postgraduate ? `

                    <h4 class="degree">${parsedEducationalBackground?.postgraduate?.degree}</h4>
                    <h5 class="meta">${parsedEducationalBackground?.postgraduate?.collegeName}</h5>
	                    <div class="time">${parsedEducationalBackground?.postgraduate?.graduationYear}</div>
                                      ` : ''}

                </div><!--//item-->
                 <div class="item">
                                ${parsedEducationalBackground?.undergraduate ? `

                    <h4 class="degree">${parsedEducationalBackground?.undergraduate?.degree}</h4>
                    <h5 class="meta">${parsedEducationalBackground?.undergraduate?.collegeName}</h5>
	                    <div class="time">${parsedEducationalBackground?.undergraduate?.graduationYear}</div>
                                      ` : ''}

                </div><!--//item-->
                  <div class="item">
                                ${parsedEducationalBackground?.hslc ? `

                    <h4 class="degree">${parsedEducationalBackground?.hslc?.schoolName}</h4>
	                    <div class="time">${parsedEducationalBackground?.hslc?.yearOfPassing}</div>
                                      ` : ''}

                </div><!--//item-->
                        ` : ''}

            </div><!--//education-container-->
            
            <div class="languages-container container-block">
                <h2 class="container-block-title">Skills</h2>
                <ul class="list-unstyled interests-list">
 <li data-percent="95"><span>Programing Skills</span>
                ${parsedProfessionalExperience?.skillset?.programmingLanguages?.length > 0 ? `
                  <ul>
                      ${parsedProfessionalExperience?.skillset?.programmingLanguages?.join(', ')}
                  </ul>
              ` : ''}
                              </li>
 <li data-percent="95"><span>tools Technologies</span>
                ${parsedProfessionalExperience?.skillset?.toolsTechnologies?.length > 0 ? `
                  <ul>
                      ${parsedProfessionalExperience?.skillset?.toolsTechnologies?.join(', ')}
                  </ul>
              ` : ''}
                    </li>               
<li data-percent="95"><span>FrameWork Library</span>
                ${parsedProfessionalExperience?.skillset?.frameworksLibraries?.length > 0 ? `
                  <ul>
                      ${parsedProfessionalExperience?.skillset?.frameworksLibraries?.join(', ')}
                  </ul>
              ` : ''}
                    </li>
                    <li data-percent="95"><span>Soft Skils</span>
                ${parsedProfessionalExperience?.skillset?.softSkills?.length > 0 ? `
                  <ul>
                      ${parsedProfessionalExperience?.skillset?.softSkills?.join(', ')}
                  </ul>
              ` : ''}
                    </li>                </ul>
            </div><!--//interests-->
            
           
            
        </div><!--//sidebar-wrapper-->
        
       <div class="main-wrapper">
            
            <section class="section summary-section">
                <h2 class="section-title"><span></span>Career Profile</h2>
                <div class="summary">
                    <p>${summary}</p>
                </div><!--//summary-->
            </section><!--//section-->
                    ${parsedProjectExecution?.academicProjects?.length > 0 ? `

            <section class="section experiences-section">
                <h2 class="section-title"><span></span>Projects</h2>
                                ${parsedProjectExecution?.academicProjects?.length ? parsedProjectExecution.academicProjects.slice(0, 2).map(project => `
                <h2 class="container-block-title">Academy Project</h2>

                <div class="item">
                    <div class="meta">
                        <div class="upper-row">
                            <h3 class="job-title">${project.projectTitle}</h3>
                            <div class="time">${project.duration}</div>
                        </div><!--//upper-row-->
                        <div class="company">Technologies Used: ${project.technologiesUsed.join(', ')}</div>
                    </div><!--//meta-->
                    <div class="details">
                        <p>${project.description}</p>  
                    </div><!--//details-->
                </div><!--//item-->     
                                `).join('') : '<li>No academic projects found.</li>'}
                                          ` : ''}

                                  ${parsedProjectExecution?.personalProjects?.length > 0 ? `

                                ${parsedProjectExecution?.personalProjects?.length ? parsedProjectExecution.personalProjects.slice(0, 1).map(project => `
                <h2 class="container-block-title">Other Project</h2>

                <div class="item">
                    <div class="meta">
                        <div class="upper-row">
                            <h3 class="job-title">${project.projectTitle}</h3>
                            <div class="time">${project.duration}</div>
                        </div><!--//upper-row-->
                        <div class="company">Technologies Used: ${project.technologiesUsed.join(', ')}</div>
                    </div><!--//meta-->
                    <div class="details">
                        <p>${project.description}</p>  
                    </div><!--//details-->
                </div><!--//item-->     
                                `).join('') : '<li>No academic projects found.</li>'}
          
            </section><!--//section-->
                                ` : ''}

        ${parsedProfessionalExperience?.internships?.length > 0 ? `

            <section class="section experiences-section">
                <h2 class="section-title"><span></span>Professional Experience</h2>
                                <h2 class="container-block-title">InternShip</h2>

                ${parsedProfessionalExperience?.internships.slice(0, 2).map(internship => `
                <div class="item">
                    <div class="meta">
                        <div class="upper-row">
                            <h3 class="job-title">${internship.jobTitle}</h3>
                            <div class="time">${internship.startDate} to ${internship.endDate}</div>
                        </div><!--//upper-row-->
                        <div class="company">${internship.companyName}</div>
                    </div><!--//meta-->
                    <div class="details">
                        <p>${internship.responsibilitiesAchievements}</p>  
                    </div><!--//details-->
                     <div class="details">
                        <p>${internship.projectsWorkedOn}</p>  
                  
                </div><!--//item-->     
                `).join('')}
                                          ` : ''}
            
        </div><!--//main-body-->
    </div>        
</body>
</html> 
  `;
  
  const basic = `
<html>
<head>
	<title>Jonathan Doe | Web Designer, Director | name@yourdomain.com</title>
	<meta http-equiv="content-type" content="text/html; charset=utf-8" />
	<meta name="keywords" content="" />
	<meta name="description" content="" />
	<link rel="stylesheet" type="text/css" href="http://yui.yahooapis.com/2.7.0/build/reset-fonts-grids/reset-fonts-grids.css" media="all" /> 
</head>
<style>
	
.msg { padding: 10px; background: #222; position: relative; }
.msg h1 { color: #fff;  }
.msg a { margin-left: 20px; background: #408814; color: white; padding: 4px 8px; text-decoration: none; }
.msg a:hover { background: #266400; }

/* //-- yui-grids style overrides -- */
body { font-family: Georgia; color: #444; }
#inner { padding: 10px 80px; background: #f5f5f5; border: solid #666; border-width: 8px 0 2px 0; }
.yui-gf { margin-bottom: 2em; padding-bottom: 2em; border-bottom: 1px solid #ccc; }

/* //-- header, body, footer -- */
#hd { margin: 2.5em 0 3em 0; padding-bottom: 1.5em; border-bottom: 1px solid #ccc }
#hd h2 { text-transform: uppercase; letter-spacing: 2px; }
#bd, #ft { margin-bottom: 2em; }

/* //-- footer -- */
#ft { padding: 1em 0 5em 0; font-size: 92%; border-top: 1px solid #ccc; text-align: center; }
#ft p { margin-bottom: 0; text-align: center;   }

/* //-- core typography and style -- */
#hd h1 { font-size: 48px; text-transform: uppercase; letter-spacing: 3px; }
h2 { font-size: 152% }
h3, h4 { font-size: 122%; }
h1, h2, h3, h4 { color: #333; }
p { font-size: 100%; line-height: 18px; padding-right: 3em; }
a { color: #990003 }
a:hover { text-decoration: none; }
strong { font-weight: bold; }
li { line-height: 24px; border-bottom: 1px solid #ccc; }
p.enlarge { font-size: 144%; padding-right: 6.5em; line-height: 24px; }
p.enlarge span { color: #000 }
.contact-info { margin-top: 7px; }
.first h2 { font-style: italic; }
.last { border-bottom: 0 }

a#pdf { display: block; float: left; background: #666; color: white; padding: 6px 50px 6px 12px; margin-bottom: 6px; text-decoration: none;  }
a#pdf:hover { background: #222; }

.job { position: relative; margin-bottom: 1em; padding-bottom: 1em; border-bottom: 1px solid #ccc; }
.job h4 { position: absolute; top: 0.35em; right: 0 }
.job p { margin: 0.75em 0 3em 0; }

.last { border: none; }
.skills-list {  }
.skills-list ul { margin: 0; }
.skills-list li { margin: 3px 0; padding: 3px 0; }
.skills-list li span { font-size: 152%; display: block; margin-bottom: -2px; padding: 0 }
.talent { width: 32%; float: left }
.talent h2 { margin-bottom: 6px; }

#srt-ttab { margin-bottom: 100px; text-align: center;  }
#srt-ttab img.last { margin-top: 20px }

/* --// override to force 1/8th width grids -- */
.yui-gf .yui-u{width:80.2%;}
.yui-gf div.first{width:12.3%;}

</style>
<body>

<div id="doc2" class="yui-t7">
	<div id="inner">
		<div id="hd">
			<div class="yui-gc">
				<div class="yui-u first">
					<h1>${firstName} ${lastName}</h1>
				</div>
				<div class="yui-u">
					<div class="contact-info">
						<h3><a>${email}</a></h3>
						<h3>${phone}</h3>
					</div><!--// .contact-info -->
				</div>
			</div><!--// .yui-gc -->
		</div><!--// hd -->
		<div id="bd">
			<div id="yui-main">
				<div class="yui-b">

					<div class="yui-gf">
						<div class="yui-u first">
							<h2>Profile</h2>
						</div>
						<div class="yui-u">
							<p class="enlarge">
								Progressively evolve cross-platform ideas before impactful infomediaries. Energistically visualize tactical initiatives before cross-media catalysts for change. 
							</p>
						</div>
					</div><!--// .yui-gf -->

					<div class="yui-gf">
						<div class="yui-u first">
							<h2>Project</h2>
						</div>
						<div class="yui-u">
							${parsedProjectExecution?.academicProjects?.length ? parsedProjectExecution.academicProjects.slice(0, 3).map(project => `

								<div class="talent">
									<h2>${project.projectTitle}</h2>
									<p>Role :${project.roleInProject}</p>
                  <p>Duration :${project.duration}</p>
                  <p>${project.technologiesUsed.join(', ')}</p>

								</div> 
								`).join('') : '<li>No academic projects found.</li>'}

						</div>
					</div><!--// .yui-gf -->

					<div class="yui-gf">
						<div class="yui-u first">
							<h2>Skills</h2>
						</div>
						<div class="yui-u">
                            ${parsedProfessionalExperience?.skillset?.programmingLanguages?.length > 0 ? `

							<ul class="talent">
								<li class="last"> ${parsedProfessionalExperience?.skillset?.programmingLanguages?.join(', ')}</li>
							</ul>
              ` : ''}
                ${parsedProfessionalExperience?.skillset?.toolsTechnologies?.length > 0 ? `

							<ul class="talent">
								
								<li class="last">${parsedProfessionalExperience?.skillset?.toolsTechnologies?.join(', ')}</li>
							</ul>
              ` : ''}

							<ul class="talent">
							
								<li class="last"> ${parsedProfessionalExperience?.skillset?.frameworksLibraries?.join(', ')}</li>
							</ul>
						</div>
					</div><!--// .yui-gf-->
        ${parsedProfessionalExperience?.internships?.length > 0 ? `

					<div class="yui-gf">
	
						<div class="yui-u first">
							<h2>Intenship</h2>
						</div><!--// .yui-u -->

						<div class="yui-u">
                ${parsedProfessionalExperience?.internships.slice(0, 2).map(internship => `

							<div class="job">
								<h2>${internship.companyName}</h2>
								<h3>${internship.jobTitle}</h3>
								<h4>${internship.startDate}-${internship.endDate}</h4>
								<p>${internship.responsibilitiesAchievements}</p>
							</div>
                `).join('')}

						</div><!--// .yui-u -->
					</div><!--// .yui-gf -->

            ` : ''}
        ${parsedEducationalBackground?.postgraduate || parsedEducationalBackground?.undergraduate || parsedEducationalBackground?.hslc ? `

					<div class="yui-gf last">
						<div class="yui-u first">
							<h2>Education</h2>
						</div>
            ${parsedEducationalBackground?.postgraduate ? `
						<div class="yui-u" style="padding-bottom: 15px;">
							<h2>${parsedEducationalBackground?.postgraduate?.collegeName}</h2>
							<h3>${parsedEducationalBackground?.postgraduate?.degree} &mdash; <strong>${parsedEducationalBackground?.postgraduate?.graduationYear}</strong> &mdash; <strong>${parsedEducationalBackground?.postgraduate?.currentGpaPercentage}%</strong> </h3>
              </div>
             ` : ''}
              ${parsedEducationalBackground?.undergraduate ? `
						<div class="yui-u" style="padding-bottom: 15px;">
							<h2>${parsedEducationalBackground?.undergraduate?.collegeName}</h2>
							<h3>${parsedEducationalBackground?.undergraduate?.degree} &mdash; <strong>${parsedEducationalBackground?.undergraduate?.graduationYear}</strong> &mdash; <strong>${parsedEducationalBackground?.undergraduate?.currentGpaPercentage}%</strong> </h3>
              </div>
             ` : ''}
              ${parsedEducationalBackground?.hslc ? `
						<div class="yui-u" style="padding-bottom: 15px;">
							<h2>${parsedEducationalBackground?.hslc?.schoolName}</h2>
							<h3>${parsedEducationalBackground?.hslc?.yearOfPassing} &mdash; <strong>${parsedEducationalBackground?.hslc?.percentage}%</strong></h3>
              </div>
             ` : ''}


					</div><!--// .yui-gf -->
                  ` : ''}


				</div><!--// .yui-b -->
			</div><!--// yui-main -->
		</div><!--// bd -->
	</div><!-- // inner -->
</div><!--// doc -->
</body>
</html>


 
 
 
   `;

  // Assume this variable comes from user input
  
  let selectedPdfContent;
  let emailSubject;
  let emailBody;
  
  if (selectedPdfType === 'basic') {
      selectedPdfContent = basic;
      emailSubject = "Your Basic Placement Register";
      emailBody = `
          <p><strong>Welcome to our placement register</strong></p>
          <p>Here is your basic placement register:</p>
          <p>For more details, visit <a href="${process.env.CLIENT_URL}/placement-register">here</a></p>
      `;
  } else if (selectedPdfType === 'premium') {
      selectedPdfContent = premium;
      emailSubject = "Your Premium Placement Register";
      emailBody = `
          <p><strong>Welcome to our premium placement register</strong></p>
          <p>Here is your premium placement register:</p>
          <p>For more details, visit <a href="${process.env.CLIENT_URL}/placement-register">here</a></p>
      `;
  } else if (selectedPdfType === 'premiumplus') {
    selectedPdfContent = premiumplus;
    emailSubject = "Your Premium Plus Placement Register";
    emailBody = `
        <p><strong>Welcome to our premium Plus placement register</strong></p>
        <p>Here is your premium Plus placement register:</p>
        <p>For more details, visit <a href="${process.env.CLIENT_URL}/placement-register">here</a></p>
    `;
}
  
  // Generate PDF premiumplus
  const browser = await puppeteer.launch();
const page = await browser.newPage();
await page.setContent(selectedPdfContent, { waitUntil: 'networkidle0' });

// Calculate content size
const contentDimensions = await page.evaluate(() => {
    return {
        width: document.body.scrollWidth,
        height: document.body.scrollHeight
    };
});

const contentWidth = contentDimensions.width;
const contentHeight = contentDimensions.height;

const viewportWidth = Math.min(contentWidth, 1000); // Adjust max width if needed
const viewportHeight = Math.min(contentHeight, 1150); // Adjust max height if needed

const mergedPdfDoc = await PDFDocument.create(); // Create the final PDF document here
let yOffset = 0;

while (yOffset < contentHeight) {
    // Adjust page dimensions dynamically
    const pageWidth = Math.min(contentWidth, 1000); // Adjust as needed
    const pageHeight = Math.min(contentHeight - yOffset, 1150); // Adjust as needed

    const screenshotBuffer = await page.screenshot({
        type: 'png',
        clip: { x: 0, y: yOffset, width: pageWidth, height: pageHeight },
    });

    const tempPdfDoc = await PDFDocument.create(); // Temporary PDF for each page
    const tempPage = tempPdfDoc.addPage([pageWidth, pageHeight]); // Add a page with custom dimensions
    const image = await tempPdfDoc.embedPng(screenshotBuffer);
    const { width, height } = tempPage.getSize();

    // Scale image to fit within page dimensions
    const imageWidth = Math.min(width, image.width);
    let imageHeight = (image.height / image.width) * imageWidth;

    if (imageHeight > height) {
        imageHeight = height;
        imageWidth = (image.width / image.height) * imageHeight;
    }

    tempPage.drawImage(image, {
        x: 0,
        y: height - imageHeight,
        width: imageWidth,
        height: imageHeight,
    });

    const tempPdfBytes = await tempPdfDoc.save(); // Save the temporary PDF to bytes

    // Load the temporary PDF and copy its pages to the final PDF
    const externalPdf = await PDFDocument.load(tempPdfBytes);
    const copiedPages = await mergedPdfDoc.copyPages(externalPdf, externalPdf.getPageIndices());
    copiedPages.forEach((page) => mergedPdfDoc.addPage(page));

    yOffset += pageHeight; // Move to the next section of the page
}

await browser.close();

let mergedPdfBytes = await mergedPdfDoc.save();
let base64EncodedPdf = Buffer.from(mergedPdfBytes).toString('base64');

const uniqueFileName = `placement_register_${Date.now()}.pdf`;
const { data: uploadData, error: uploadError } = await supabase.storage
  .from('Placement/access_student/placement_register')
  .upload(uniqueFileName, mergedPdfBytes, {
    contentType: 'application/pdf',
    cacheControl: '3600',
    upsert: false,
  });
if (uploadError) {
    console.error('Error uploading PDF to Supabase:', uploadError);
    return res.status(500).json({
        message: [{ key: 'error', value: 'Error uploading PDF to Supabase' }],
    });
}

const pdfUrl = `${process.env.SUPABASE_URL}/storage/v1/object/public/Placement/access_student/placement_register/${uniqueFileName}`;

// Send Email
const receiverEmails = [email];
if (alternateEmail) {
    receiverEmails.push(alternateEmail);
}

const emailSent = await sendEmail(receiverEmails, emailSubject, emailBody, [], mergedPdfBytes);

if (!emailSent) {
    return res.status(500).json({ message: [{ key: "error", value: "Email sending failed" }] });
}
    // If email sent successfully, then save data to database
    const newPlacementRegister = new PlacementRegister({
      rollno,
      firstName,
      lastName,
      dob,
      gender,
      email,
      alternateEmail,
      phone,
      address,
      degree,
      department,
      year,
      summary,
      educationalBackground: {
        hslc: {
          schoolName: parsedEducationalBackground.hslc.schoolName,
          yearOfPassing: parsedEducationalBackground.hslc.yearOfPassing,
          twelfthMarksheet: twelfthMarksheetUrl,
          percentage:parsedEducationalBackground.hslc.percentage
        },
        sslc: {
          schoolName: parsedEducationalBackground?.sslc?.schoolName,
          yearOfPassing: parsedEducationalBackground?.sslc?.yearOfPassing,
          tenthMarksheet: tenthMarksheetUrl,
          percentage: parsedEducationalBackground?.sslc?.percentage,

        },
        diploma: {
          collegeName: parsedEducationalBackground?.diploma?.collegeName,
          degree: parsedEducationalBackground?.diploma?.degree,
          department: parsedEducationalBackground?.diploma?.department,
          graduationYear: parsedEducationalBackground?.diploma?.graduationYear,
          currentGpaPercentage: parsedEducationalBackground?.diploma?.currentGpaPercentage,
          marksheet: parsedEducationalBackground?.diploma?.marksheet?.map((mark, index) => ({
            semesterMarksheet: diplomaMarksheetsUrls[index], // URL for this specific semester
            gpa: mark.gpa // GPA for this specific semester
          })) || [],
          hasHistoryOfArrears: parsedEducationalBackground?.diploma?.hasHistoryOfArrears,
          currentArrears: parsedEducationalBackground?.diploma?.currentArrears,
          clearedArrears: parsedEducationalBackground?.diploma?.clearedArrears,
          totalArrears: parsedEducationalBackground?.diploma?.totalArrears,
        },
        undergraduate: {
          collegeName: parsedEducationalBackground?.undergraduate?.collegeName,
          degree: parsedEducationalBackground?.undergraduate?.degree,
          department: parsedEducationalBackground?.undergraduate?.department,
          graduationYear: parsedEducationalBackground?.undergraduate?.graduationYear,
          currentGpaPercentage: parsedEducationalBackground?.undergraduate?.currentGpaPercentage,
          marksheet: parsedEducationalBackground?.undergraduate?.marksheet?.map((mark, index) => ({
            semesterMarksheet: ugSemMarksheetsUrls[index],
            gpa: mark.gpa
          })) || [],
          hasHistoryOfArrears: parsedEducationalBackground?.undergraduate?.hasHistoryOfArrears,
          currentArrears: parsedEducationalBackground?.undergraduate?.currentArrears,
          clearedArrears: parsedEducationalBackground?.undergraduate?.clearedArrears,
          totalArrears: parsedEducationalBackground?.undergraduate?.totalArrears,

        },
        postgraduate: {
          collegeName: parsedEducationalBackground?.postgraduate?.collegeName,
          degree: parsedEducationalBackground?.postgraduate?.degree,
          department: parsedEducationalBackground?.postgraduate?.department,
          graduationYear: parsedEducationalBackground?.postgraduate?.graduationYear,
          currentGpaPercentage: parsedEducationalBackground?.postgraduate?.currentGpaPercentage,
          marksheet: parsedEducationalBackground.postgraduate?.marksheet?.map((mark, index) => ({
            semesterMarksheet: pgSemMarksheetsUrls[index],
            gpa: mark.gpa
          })) || [],
          hasHistoryOfArrears: parsedEducationalBackground?.postgraduate?.hasHistoryOfArrears,
          currentArrears: parsedEducationalBackground?.postgraduate?.currentArrears,
          clearedArrears: parsedEducationalBackground?.postgraduate?.clearedArrears,
          totalArrears: parsedEducationalBackground?.postgraduate?.totalArrears,
        },
      },
      professionalExperience: {
        internships: parsedProfessionalExperience?.internships,  // Ensure internships is populated correctly
        skillset:parsedProfessionalExperience?.skillset,
      },
      certificationsCourses: parsedCertificationsCourses,
      projectExecution: parsedProjectExecution,
 
        achievements: parsedAchievements,
        socialMedias: parsedSocialMedias,
        verification,
        institution,
        resume: resumeUrl,
        image: imageUrl,
        pdfUrl, // Save Supabase PDF URL here


 
    });
 
    await newPlacementRegister.save();
 
    res.status(201).json({
      message: [{ key: "success", value: "Placement registered successfully" }],
    });
  } catch (error) {
    console.error(error);
    res.status(500).json({ message: "Server error", error: error.message });
  }
};
 
 
exports.departmentPlacementCoordinatorUpdateStatus = async (req, res) => {
  const { id } = req.params;
  const { verification, reason } = req.body;
 
  try {
    const departmentPlacementCoordinator = await PlacementRegister.findById(id);
    if (!departmentPlacementCoordinator) {
      return res.status(404).json({ message: [{ key: "error", value: "Institution not found" }] });
    }
 
    departmentPlacementCoordinator.verification = verification || departmentPlacementCoordinator.verification;
    departmentPlacementCoordinator.lastModifiedBy = req.user.email;
    departmentPlacementCoordinator.lastModifiedOn = new Date();
    departmentPlacementCoordinator.levelOne = req.user.email;
 
    await departmentPlacementCoordinator.save();
 
    if (verification === "reject") {
      const coordinatorEmailSubject = "Placement Register Verification Failed";
      const coordinatorEmailBody = `
        <p>Warm regards, ${departmentPlacementCoordinator.firstName},</p>
        <p>${reason}</p>
        <p>Please contact the Department Placement Coordinator</p>
       <p> Thanks and Regards,</p>
       <p> ${departmentPlacementCoordinator.firstName}</p>
        <p>${departmentPlacementCoordinator.email}</p>
      `;
      const userEmailSubject = "Placement Register Verification Failed";
      const userEmailBody = `
       <p>Warm regards, ${req.user.firstName},</p>
        <p>${reason}</p>
       <p> Thanks and Regards,</p>
       <p> ${req.user.firstName}</p>
       <p> ${req.user.email}   </p>`;
      const emailSentToCoordinator = await sendEmail(departmentPlacementCoordinator.email, coordinatorEmailSubject, coordinatorEmailBody);
      const emailSentToUser = await sendEmail(req.user.email, userEmailSubject, userEmailBody);
 
      if (!emailSentToCoordinator || !emailSentToUser) {
        return res.status(500).json({
          message: [{ key: "error", value: "Email sending failed" }],
        });
      }
    }
 
    return res.status(200).json({
      message: [{ key: "success", value: "Status updated successfully" }],
      department_Placement_Coordinator_Update_Status: departmentPlacementCoordinator,
    });
  } catch (error) {
    console.error("Error updating departmentPlacementCoordinator:", error);
    return res.status(500).json({ message: [{ key: "error", value: "Internal server error" }] });
  }
};
 
 
exports.placementDirectorUpdateStatus = async (req, res) => {
  const { id } = req.params;
  const { verification, reason } = req.body;
 
  try {
    const placementDirectorUpdateStatus = await PlacementRegister.findById(id);
    if (!placementDirectorUpdateStatus) {
      return res.status(404).json({ message: [{ key: "error", value: "Institution not found" }] });
    }
 
    placementDirectorUpdateStatus.verification = verification || placementDirectorUpdateStatus.verification;
    placementDirectorUpdateStatus.lastModifiedBy = req.user.email;
    placementDirectorUpdateStatus.lastModifiedOn = new Date();
    placementDirectorUpdateStatus.levelTwo = req.user.email;

    await placementDirectorUpdateStatus.save();
 
    if (verification === "reject") {
      const studentEmailSubject = "Placement Register Verification Failed";
      const studentEmailBody = `
        <p>Dear ${placementDirectorUpdateStatus.firstName},</p>
        <p>${reason}</p>
        <p>Please contact the Department Placement Coordinator.</p>
        <p>Thanks and Regards,</p>
        <p>${placementDirectorUpdateStatus.firstName}</p>
        <p>${placementDirectorUpdateStatus.email}</p>
      `;
 
      const placementDirectorEmailSubject = "Placement Register Verification Failed";
      const placementDirectorEmailBody = `
        <p>Dear ${req.user.email},</p>
        <p>${reason}</p>
        <p>Please contact the Department Placement Coordinator.</p>
        <p>Thanks and Regards,</p>
        <p>${req.user.email}</p>
      `;
 
      const dpcEmailSubject = "Placement Register Verification Failed";
      const dpcEmailBody = `
        <p>Dear ${placementDirectorUpdateStatus.levelOne},</p>
        <p>${reason}</p>
        <p>Thanks and Regards,</p>
        <p>${placementDirectorUpdateStatus.levelOne}</p>
      `;
 
      // Send emails
      const emailSentToStudent = await sendEmail(placementDirectorUpdateStatus.email, studentEmailSubject, studentEmailBody);
      const emailSentToPlacementDirector = await sendEmail(req.user.email, placementDirectorEmailSubject, placementDirectorEmailBody);
      const emailSentToDpc = await sendEmail(placementDirectorUpdateStatus.levelOne, dpcEmailSubject, dpcEmailBody);
 
      if (!emailSentToStudent || !emailSentToPlacementDirector || !emailSentToDpc) {
        return res.status(500).json({
          message: [{ key: "error", value: "Email sending failed" }],
        });
      }
    }
 
    return res.status(200).json({
      message: [{ key: "success", value: "Status updated successfully" }],
      placementDirector_Update_Status: placementDirectorUpdateStatus,
    });
  } catch (error) {
    console.error("Error updating hodUpdateStatus:", error);
    return res.status(500).json({ message: [{ key: "error", value: "Internal server error" }] });
  }
};
 
 
// exports.PlacementDirectorUpdateStatus = async (req, res) => {
//   const { id } = req.params;
//   const { verification,reason } = req.body;
 
//   try {
//     const placementDirectorUpdateStatus = await PlacementRegister.findById(id);
//     if (!placementDirectorUpdateStatus) {
//       return res.status(404).json({ message: [{ key: "error", value: "Institution not found" }] });
//     }
 
//     placementDirectorUpdateStatus.verification = verification || placementDirectorUpdateStatus.verification;
//     placementDirectorUpdateStatus.lastModifiedBy = req.user.email;
//     placementDirectorUpdateStatus.lastModifiedOn = new Date();
//     placementDirectorUpdateStatus.levelThree = req.user.email;
 
//     await placementDirectorUpdateStatus.save();
 
//     if (verification === "reject") {
//       const studentEmailSubject = "Placement Register Verification Failed";
//       const studentEmailBody = `
//         <p>Dear ${placementDirectorUpdateStatus.firstName},</p>
//         <p>${reason}</p>
//         <p>Please contact the Department Placement Coordinator.</p>
//         <p>Thanks and Regards,</p>
//         <p>${placementDirectorUpdateStatus.firstName}</p>
//         <p>${placementDirectorUpdateStatus.email}</p>
//       `;
 
//       const hodEmailSubject = "Placement Register Verification Failed";
//       const hodEmailBody = `
//         <p>Dear ${placementDirectorUpdateStatus.levelTwo},</p>
//         <p>${reason}</p>
//         <p>Please contact the Department Placement Coordinator.</p>
//         <p>Thanks and Regards,</p>
//         <p>${placementDirectorUpdateStatus.levelTwo}</p>
//       `;
 
//       const dpcEmailSubject = "Placement Register Verification Failed";
//       const dpcEmailBody = `
//         <p>Dear ${placementDirectorUpdateStatus.levelOne},</p>
//         <p>${reason}</p>
//         <p>Thanks and Regards,</p>
//         <p>${placementDirectorUpdateStatus.levelOne}</p>
//       `;
//       const pdEmailSubject = "Placement Register Verification Failed";
//       const pdEmailBody = `
//         <p>Dear ${req.user.emaik},</p>
//         <p>${reason}</p>
//         <p>Please contact the Department Placement Coordinator.</p>
//         <p>Thanks and Regards,</p>
//         <p>${req.user.email}</p>
//       `;
     
//       // Send emails
//       const emailSentToStudent = await sendEmail(placementDirectorUpdateStatus.email, studentEmailSubject, studentEmailBody);
//       const emailSentToHod = await sendEmail(placementDirectorUpdateStatus.levelTwo, hodEmailSubject, hodEmailBody);
//       const emailSentToDpc = await sendEmail(placementDirectorUpdateStatus.levelOne, dpcEmailSubject, dpcEmailBody);
//       const emailSentTopd = await sendEmail(req.user.email, pdEmailSubject, pdEmailBody);
 
//       if (!emailSentToStudent || !emailSentToHod || !emailSentToDpc || !emailSentTopd) {
//         return res.status(500).json({
//           message: [{ key: "error", value: "Email sending failed" }],
//         });
//       }
//     }
 
//     return res.status(200).json({
//       message: [{ key: "success", value: "Status updated successfully" }],
//       placement_Director_Update_Status: placementDirectorUpdateStatus,
//     });
//   } catch (error) {
//     console.error("Error updating hodUpdateStatus:", error);
//     return res.status(500).json({ message: [{ key: "error", value: "Internal server error" }] });
//   }
// };
 
 
 
 
exports.getAllPlacementRegister= async (req, res) => {
  try {
    const placementRegister = await PlacementRegister.find();
 
    return res.status(200).json({
      message: [{ key: 'success', value: 'placement Register Data Retrieved successfully' }],
      getAllPlacementRegister: placementRegister,
    });
  } catch (error) {
    return res.status(500).json({ message: [{ key: 'error', value: 'Internal server error' }] });
  }
};
 
 
exports.getPlacementRegisterById = async (req, res) => {
  const { id } = req.params;
  try {
    const placementRegister = await PlacementRegister.findById(id);
 
    if (!placementRegister) {
      return res.status(404).json({ message: [{ key: 'error', value: 'Role not found' }] });
    }
    return res.status(200).json({
      message: [{ key: 'success', value: 'Placement Register retrieved Id Based successfully' }],
      placementRegisterById: placementRegister
    });
  } catch (error) {
    console.error("Error retrieving placementRegister by ID:", error);
    return res.status(500).json({ message: [{ key: 'error', value: 'Internal server error' }] });
  }
};
 

exports.updatePlacementRegister = async (req, res) => {
  try {
    const { id } = req.params;
    const {
      rollno,
      firstName,
      lastName,
      dob,
      gender,
      email,
      alternateEmail,
      phone,
      address,
      degree,
      department,
      year,
      educationalBackground,
      professionalExperience,
      certificationsCourses,
      projectExecution,
      achievements,
      socialMedias,
      verification,
      institution,
    } = req.body;

    const existingRegister = await PlacementRegister.findById(id);
    if (!existingRegister) {
      return res.status(404).json({
        message: [{ key: "error", value: "Placement register not found" }],
      });
    }

    let parsedEducationalBackground;
    try {
      parsedEducationalBackground = JSON.parse(educationalBackground);
      if (typeof parsedEducationalBackground !== "object" || Array.isArray(parsedEducationalBackground)) {
        throw new Error("Parsed educationalBackground is not an object");
      }
    } catch (parseError) {
      console.error("Error parsing educationalBackground:", parseError);
      return res.status(400).json({
        message: [{ key: "error", value: "Invalid educationalBackground format" }],
      });
    }

    let parsedProfessionalExperience;
    if (professionalExperience) {
      try {
        parsedProfessionalExperience = JSON.parse(professionalExperience);
      } catch (parseError) {
        console.error("Error parsing professionalExperience:", parseError);
        return res.status(400).json({
          message: [{ key: "error", value: "Invalid professionalExperience format" }],
        });
      }
    }

    let parsedProjectExecution;
    if (projectExecution) {
      try {
        parsedProjectExecution = JSON.parse(projectExecution);
      } catch (parseError) {
        console.error("Error parsing projectExecution:", parseError);
        return res.status(400).json({
          message: [{ key: "error", value: "Invalid projectExecution format" }],
        });
      }
    }

    let parsedCertificationsCourses;
    if (certificationsCourses) {
      try {
        parsedCertificationsCourses = JSON.parse(certificationsCourses);
      } catch (parseError) {
        console.error("Error parsing certificationsCourses:", parseError);
        return res.status(400).json({
          message: [{ key: "error", value: "Invalid certificationsCourses format" }],
        });
      }
    }

    let parsedAchievements;
    if (achievements) {
      try {
        parsedAchievements = JSON.parse(achievements);
      } catch (parseError) {
        console.error("Error parsing achievements:", parseError);
        return res.status(400).json({
          message: [{ key: "error", value: "Invalid achievements format" }],
        });
      }
    }

    let parsedSocialMedias;
    if (socialMedias) {
      try {
        parsedSocialMedias = JSON.parse(socialMedias);
      } catch (parseError) {
        console.error("Error parsing socialMedias:", parseError);
        return res.status(400).json({
          message: [{ key: "error", value: "Invalid socialMedias format" }],
        });
      }
    }

    const newResumeFile = req.files?.resume;

    if (newResumeFile) {
      // If there's an existing resume, remove it from Supabase
      if (existingRegister.resume) {
        const existingIconParts = existingRegister.resume.split("/");
        const existingIconName = existingIconParts[existingIconParts.length - 1];

        try {
          const { error } = await supabase.storage
            .from('Placement')
            .remove([`access_student/resume/${existingIconName}`]);
          if (error) {
            console.error("Error removing existing resume from Supabase storage:", error);
            return res.status(500).json({
              message: [{ key: "error", value: "Error removing existing resume from Supabase storage" }],
            });
          }
        } catch (error) {
          console.error("Error removing resume from Supabase storage:", error);
          return res.status(500).json({
            message: [{ key: "error", value: "Internal server error" }],
          });
        }
      }

      // Upload the new resume to Supabase
      const uniqueFileName = `${Date.now()}_${newResumeFile.name}`;

      try {
        const { data, error } = await supabase.storage
          .from("Placement/access_student/resume")
          .upload(uniqueFileName, newResumeFile.data);

        if (error) {
          console.error("Error uploading new resume to Supabase storage:", error);
          return res.status(500).json({
            message: [{ key: "error", value: "Error uploading new resume to Supabase storage" }],
          });
        }

        const resumeUrl = `${process.env.SUPABASE_URL}/storage/v1/object/public/Placement/access_student/resume/${uniqueFileName}`;
        existingRegister.resume = resumeUrl;
      } catch (error) {
        console.error("Error uploading new resume to Supabase storage:", error);
        return res.status(500).json({
          message: [{ key: "error", value: "Internal server error" }],
        });
      }
    }

    const newFile = req.files?.tenthMarksheet;
    let tenthmarksheetUrl = null;

    if (newFile) {
      if (existingRegister.educationalBackground?.sslc?.tenthMarksheet) {
        const existingIconParts = existingRegister.educationalBackground.sslc.tenthMarksheet.split("/");
        const existingIconName = existingIconParts[existingIconParts.length - 1];

        try {
          const { error } = await supabase.storage
            .from('Placement')
            .remove([`access_student/tenthmarksheet/${existingIconName}`]);
          if (error) {
            console.error("Error removing existing tenthMarksheet from Supabase storage:", error);
            return res.status(500).json({
              message: [{ key: "error", value: "Error removing existing tenthMarksheet from Supabase storage" }],
            });
          }
        } catch (error) {
          console.error("Error removing tenthMarksheet from Supabase storage:", error);
          return res.status(500).json({
            message: [{ key: "error", value: "Internal server error" }],
          });
        }
      }

      const uniqueFileName = `${Date.now()}_${newFile.name}`;

      try {
        const { data, error } = await supabase.storage
          .from("Placement/access_student/tenthmarksheet")
          .upload(uniqueFileName, newFile.data);

        if (error) {
          console.error("Error uploading new tenthMarksheet to Supabase storage:", error);
          return res.status(500).json({
            message: [{ key: "error", value: "Error uploading new tenthMarksheet to Supabase storage" }],
          });
        }

        tenthmarksheetUrl = `${process.env.SUPABASE_URL}/storage/v1/object/public/Placement/access_student/tenthmarksheet/${uniqueFileName}`;
      } catch (error) {
        console.error("Error uploading new tenthMarksheet to Supabase storage:", error);
        return res.status(500).json({
          message: [{ key: "error", value: "Internal server error" }],
        });
      }
    }


    const newtwelthFile = req.files?.twelfthMarksheet;
    let twelfthMarksheetUrl = null;

    if (newtwelthFile) {
      if (existingRegister.educationalBackground?.hslc?.twelfthMarksheet) {
        const existingFileParts = existingRegister.educationalBackground.hslc.twelfthMarksheet.split("/");
        const existingFileName = existingFileParts[existingFileParts.length - 1];

        try {
          const { error } = await supabase.storage
            .from('Placement')
            .remove([`access_student/twelfthmarksheet/${existingFileName}`]);
          if (error) {
            console.error("Error removing existing twelfthmarksheet from Supabase storage:", error);
            return res.status(500).json({
              message: [{ key: "error", value: "Error removing existing twelfthmarksheet from Supabase storage" }],
            });
          }
        } catch (error) {
          console.error("Error removing twelfthmarksheet from Supabase storage:", error);
          return res.status(500).json({
            message: [{ key: "error", value: "Internal server error" }],
          });
        }
      }

      const uniqueFileName = `${Date.now()}_${newtwelthFile.name}`;

      try {
        const { data, error } = await supabase.storage
          .from("Placement/access_student/twelfthmarksheet")
          .upload(uniqueFileName, newtwelthFile.data);

        if (error) {
          console.error("Error uploading new twelfthmarksheet to Supabase storage:", error);
          return res.status(500).json({
            message: [{ key: "error", value: "Error uploading new twelfthmarksheet to Supabase storage" }],
          });
        }

        twelfthMarksheetUrl = `${process.env.SUPABASE_URL}/storage/v1/object/public/Placement/access_student/twelfthmarksheet/${uniqueFileName}`;
      } catch (error) {
        console.error("Error uploading new twelfthmarksheet to Supabase storage:", error);
        return res.status(500).json({
          message: [{ key: "error", value: "Internal server error" }],
        });
      }
    }



    
    const fileFile = req.files?.ugSemMarksheets;
    const ugSemMarksheets = [];

    if (fileFile) {
      const fileFiles = Array.isArray(fileFile) ? fileFile : [fileFile]; // Handle single or multiple files

      // Check if educationalBackground and marksheet are defined before accessing them
      if (existingRegister.educationalBackground && existingRegister.educationalBackground.undergraduate && existingRegister.educationalBackground.undergraduate.marksheet) {
        // Delete existing semesterMarksheet from Supabase storage
        for (const mark of existingRegister.educationalBackground.undergraduate.marksheet) {
          if (mark.semesterMarksheet) {
            const fileParts = mark.semesterMarksheet.split("/");
            const fileName = fileParts[fileParts.length - 1];
            try {
              const { error } = await supabase.storage
                .from('Placement')
                .remove([`access_student/ugsemmarksheets/${fileName}`]);
              if (error) {
                console.error("Error removing existing course file from Supabase:", error);
              }
            } catch (err) {
              console.error("Error deleting existing course file from Supabase:", err);
            }
          }
        }
      }

      // Upload new file(s) to Supabase
      for (const file of fileFiles) {
        if (file.size > 3 * 1024 * 1024) {
          return res.status(400).json({ message: [{ key: "error", value: "Course file size exceeds the 3MB limit" }] });
        }

        const uniqueFileName = `${Date.now()}_${file.name}`;

        try {
          const { data, error } = await supabase.storage
            .from('Placement/access_student/ugsemmarksheets')
            .upload(uniqueFileName, file.data);

          if (error) {
            console.error("Error uploading file to Supabase:", error);
            return res.status(500).json({ message: [{ key: "error", value: "Error uploading file to Supabase" }] });
          }

          const fileUrl = `${process.env.SUPABASE_URL}/storage/v1/object/public/Placement/access_student/ugsemmarksheets/${uniqueFileName}`;
          ugSemMarksheets.push(fileUrl);
        } catch (err) {
          console.error("Error uploading course file:", err);
          return res.status(500).json({ message: [{ key: "error", value: "Internal server error" }] });
        }
      }
    }


    
    const pgFile = req.files?.pgSemMarksheets;
    const pgSemMarksheets = [];

    if (pgFile) {
      const pgFiles = Array.isArray(pgFile) ? pgFile : [pgFile]; // Handle single or multiple files

      // Check if educationalBackground and marksheet are defined before accessing them
      if (existingRegister.educationalBackground && existingRegister.educationalBackground.postgraduate && existingRegister.educationalBackground.postgraduate.marksheet) {
        // Delete existing semesterMarksheet from Supabase storage
        for (const mark of existingRegister.educationalBackground.postgraduate.marksheet) {
          if (mark.semesterMarksheet) {
            const fileParts = mark.semesterMarksheet.split("/");
            const fileName = fileParts[fileParts.length - 1];
            try {
              const { error } = await supabase.storage
                .from('Placement')
                .remove([`access_student/pgsemmarksheets/${fileName}`]);
              if (error) {
                console.error("Error removing existing course file from Supabase:", error);
              }
            } catch (err) {
              console.error("Error deleting existing course file from Supabase:", err);
            }
          }
        }
      }

      // Upload new file(s) to Supabase
      for (const file of pgFiles) {
        if (file.size > 5 * 1024 * 1024) {
          return res.status(400).json({ message: [{ key: "error", value: "Course file size exceeds the 3MB limit" }] });
        }

        const uniqueFileName = `${Date.now()}_${file.name}`;

        try {
          const { data, error } = await supabase.storage
            .from('Placement/access_student/pgsemmarksheets')
            .upload(uniqueFileName, file.data);

          if (error) {
            console.error("Error uploading file to Supabase:", error);
            return res.status(500).json({ message: [{ key: "error", value: "Error uploading file to Supabase" }] });
          }

          const fileUrl = `${process.env.SUPABASE_URL}/storage/v1/object/public/Placement/access_student/pgsemmarksheets/${uniqueFileName}`;
          pgSemMarksheets.push(fileUrl);
        } catch (err) {
          console.error("Error uploading course file:", err);
          return res.status(500).json({ message: [{ key: "error", value: "Internal server error" }] });
        }
      }
    }


    const diplomaFile = req.files?.diplomaMarksheets;
    const diplomaMarksheets = [];

    if (diplomaFile) {
      const diplomaFiles = Array.isArray(diplomaFile) ? diplomaFile : [diplomaFile]; // Handle single or multiple files

      // Check if educationalBackground and marksheet are defined before accessing them
      if (existingRegister.educationalBackground && existingRegister.educationalBackground.diploma && existingRegister.educationalBackground.diploma.marksheet) {
        // Delete existing semesterMarksheet from Supabase storage
        for (const mark of existingRegister.educationalBackground.diploma.marksheet) {
          if (mark.semesterMarksheet) {
            const fileParts = mark.semesterMarksheet.split("/");
            const fileName = fileParts[fileParts.length - 1];
            try {
              const { error } = await supabase.storage
                .from('Placement')
                .remove([`access_student/diplomamarksheets/${fileName}`]);
              if (error) {
                console.error("Error removing existing course file from Supabase:", error);
              }
            } catch (err) {
              console.error("Error deleting existing course file from Supabase:", err);
            }
          }
        }
      }

      // Upload new file(s) to Supabase
      for (const file of diplomaFiles) {
        if (file.size > 5 * 1024 * 1024) {
          return res.status(400).json({ message: [{ key: "error", value: "Course file size exceeds the 3MB limit" }] });
        }

        const uniqueFileName = `${Date.now()}_${file.name}`;

        try {
          const { data, error } = await supabase.storage
            .from('Placement/access_student/diplomamarksheets')
            .upload(uniqueFileName, file.data);

          if (error) {
            console.error("Error uploading file to Supabase:", error);
            return res.status(500).json({ message: [{ key: "error", value: "Error uploading file to Supabase" }] });
          }

          const fileUrl = `${process.env.SUPABASE_URL}/storage/v1/object/public/Placement/access_student/diplomamarksheets/${uniqueFileName}`;
          diplomaMarksheets.push(fileUrl);
        } catch (err) {
          console.error("Error uploading course file:", err);
          return res.status(500).json({ message: [{ key: "error", value: "Internal server error" }] });
        }
      }
    }


    

    existingRegister.firstName = firstName;
    existingRegister.rollno = rollno;

    existingRegister.lastName = lastName;
    existingRegister.dob = dob;
    existingRegister.gender = gender;
    existingRegister.email = email;
    existingRegister.alternateEmail = alternateEmail;
    existingRegister.phone = phone;
    existingRegister.address = address;
    existingRegister.degree = degree;
    existingRegister.department = department;
    existingRegister.year = year;
    existingRegister.educationalBackground = {
      hslc: {
        schoolName: parsedEducationalBackground.hslc.schoolName,
        yearOfPassing: parsedEducationalBackground.hslc.yearOfPassing,
        twelfthMarksheet: twelfthMarksheetUrl,
        percentage: parsedEducationalBackground.hslc.percentage,

      },
      sslc: {
        schoolName: parsedEducationalBackground.sslc.schoolName,
        yearOfPassing: parsedEducationalBackground.sslc.yearOfPassing,
        tenthMarksheet: tenthmarksheetUrl,
        percentage: parsedEducationalBackground.sslc.percentage,
      },
      undergraduate: {
        collegeName: parsedEducationalBackground.undergraduate.collegeName,
        degree: parsedEducationalBackground.undergraduate.degree,
        department: parsedEducationalBackground.undergraduate.department,
        graduationYear: parsedEducationalBackground.undergraduate.graduationYear,
        currentGpaPercentage: parsedEducationalBackground.undergraduate.currentGpaPercentage,
        marksheet: parsedEducationalBackground.undergraduate.marksheet.map((mark, index) => ({
          semesterMarksheet: ugSemMarksheets[index],
          gpa: mark.gpa,
        })),
        hasHistoryOfArrears: parsedEducationalBackground.undergraduate.hasHistoryOfArrears,
        currentArrears: parsedEducationalBackground.undergraduate.currentArrears,
        clearedArrears: parsedEducationalBackground.undergraduate.clearedArrears,
        totalArrears: parsedEducationalBackground.undergraduate.totalArrears,
      },
      postgraduate: {
        collegeName: parsedEducationalBackground.postgraduate.collegeName,
        degree: parsedEducationalBackground.postgraduate.degree,
        department: parsedEducationalBackground.postgraduate.department,
        graduationYear: parsedEducationalBackground.postgraduate.graduationYear,
        currentGpaPercentage: parsedEducationalBackground.postgraduate.currentGpaPercentage,
        marksheet: parsedEducationalBackground.postgraduate.marksheet.map((mark, index) => ({
          semesterMarksheet: pgSemMarksheets[index],
          gpa: mark.gpa,
        })),
        hasHistoryOfArrears: parsedEducationalBackground.postgraduate.hasHistoryOfArrears,
        currentArrears: parsedEducationalBackground.postgraduate.currentArrears,
        clearedArrears: parsedEducationalBackground.postgraduate.clearedArrears,
        totalArrears: parsedEducationalBackground.postgraduate.totalArrears,
      },
      diploma: {
        collegeName: parsedEducationalBackground.diploma.collegeName,
        degree: parsedEducationalBackground.diploma.degree,
        department: parsedEducationalBackground.diploma.department,
        graduationYear: parsedEducationalBackground.diploma.graduationYear,
        currentGpaPercentage: parsedEducationalBackground.diploma.currentGpaPercentage,
        marksheet: parsedEducationalBackground.diploma.marksheet.map((mark, index) => ({
          semesterMarksheet: diplomaMarksheets[index],
          gpa: mark.gpa,
        })),
        hasHistoryOfArrears: parsedEducationalBackground.diploma.hasHistoryOfArrears,
        currentArrears: parsedEducationalBackground.diploma.currentArrears,
        clearedArrears: parsedEducationalBackground.diploma.clearedArrears,
        totalArrears: parsedEducationalBackground.diploma.totalArrears,
      },
    };
    existingRegister.professionalExperience = parsedProfessionalExperience || {};
    existingRegister.certificationsCourses = parsedCertificationsCourses || [];
    existingRegister.projectExecution = parsedProjectExecution || [];
    existingRegister.achievements = parsedAchievements || [];
    existingRegister.socialMedias = parsedSocialMedias || {};
    existingRegister.verification = verification;
    existingRegister.institution = institution;

    const updatedRegister = await existingRegister.save();

    res.status(200).json({
      message: [{ key: "success", value: "Placement register updated successfully" }],
      data: updatedRegister,
    });
  } catch (error) {
    console.error("Error updating placement register:", error);
    res.status(500).json({
      message: [{ key: "error", value: "An error occurred while updating the placement register" }],
    });
  }
};



exports.deletePlacementRegister = async (req, res) => {
  try {
    const { id } = req.params;
    const placementRegister = await PlacementRegister.findById(id);

    if (!placementRegister) {
      return res.status(404).json({
        message: [{ key: "error", value: "Placement Register not found" }],
      });
    }

      // Remove associated tenth marksheet if it exists
      if (placementRegister.educationalBackground.sslc.tenthMarksheet) {
        const fileUrlParts = placementRegister.educationalBackground.sslc.tenthMarksheet.split('/');
        const fileName = fileUrlParts[fileUrlParts.length - 1];
  
        try {
          await supabase.storage
            .from('Placement')
            .remove(`access_student/tenthmarksheet/${[fileName]}`);
        } catch (error) {
          console.error("Error deleting tenth marksheet from Supabase:", error);
        }
      }
  
      // Remove associated twelfth marksheet if it exists
      if (placementRegister.educationalBackground.hslc.twelfthMarksheet) {
        const fileUrlParts = placementRegister.educationalBackground.hslc.twelfthMarksheet.split('/');
        const fileName = fileUrlParts[fileUrlParts.length - 1];
  
        try {
          await supabase.storage
            .from('Placement')
            .remove(`access_student/twelfthmarksheet/${[fileName]}`);
        } catch (error) {
          console.error("Error deleting twelfth marksheet from Supabase:", error);
        }
      }
  
  

    // Remove associated tenth marksheet if it exists
    if (placementRegister.educationalBackground.undergraduate.marksheet && placementRegister.educationalBackground.undergraduate.marksheet.length > 0) {
      for (const sheet of placementRegister.educationalBackground.undergraduate.marksheet) {
        const url = sheet.semesterMarksheet;
        const fileUrlParts = url.split('/');
        const fileName = fileUrlParts[fileUrlParts.length - 1];

        try {
          const { error } = await supabase.storage
            .from('Placement')
            .remove([`access_student/ugsemmarksheets/${fileName}`]);

          if (error) {
          } else {
          }
        } catch (error) {
          console.error(`Error deleting UG sem marksheet from Supabase: ${fileName}`, error);
        }
      }
    }


    if (placementRegister.educationalBackground.postgraduate.marksheet && placementRegister.educationalBackground.postgraduate.marksheet.length > 0) {
      for (const sheet of placementRegister.educationalBackground.postgraduate.marksheet) {
        const url = sheet.semesterMarksheet;
        const fileUrlParts = url.split('/');
        const fileName = fileUrlParts[fileUrlParts.length - 1];

        try {
          const { error } = await supabase.storage
            .from('Placement')
            .remove([`access_student/pgsemmarksheets/${fileName}`]);

          if (error) {
          } else {
          }
        } catch (error) {
          console.error(`Error deleting UG sem marksheet from Supabase: ${fileName}`, error);
        }
      }
    }


    if (placementRegister.educationalBackground.diploma.marksheet && placementRegister.educationalBackground.diploma.marksheet.length > 0) {
      for (const sheet of placementRegister.educationalBackground.diploma.marksheet) {
        const url = sheet.semesterMarksheet;
        const fileUrlParts = url.split('/');
        const fileName = fileUrlParts[fileUrlParts.length - 1];

        try {
          const { error } = await supabase.storage
            .from('Placement')
            .remove([`access_student/diplomamarksheets/${fileName}`]);

          if (error) {
            console.error(`Error deleting Diploma sem marksheet from Supabase: ${fileName}`, error);
          } else {
          }
        } catch (error) {
          console.error(`Error deleting Diploma sem marksheet from Supabase: ${fileName}`, error);
        }
      }
    }


    // Delete the placement register
    await PlacementRegister.findByIdAndDelete(id);

    return res.status(200).json({
      message: [{ key: "success", value: "Placement Register deleted successfully" }],
    });
  } catch (error) {
    console.error("Internal server error:", error);
    return res.status(500).json({
      message: [{ key: "error", value: "Internal server error" }],
    });
  }
};

exports.sendNotRegisterBasedEmail = async (req, res) => {
  try {
    const { id,body,subject } = req.body;
    const fromEmail = req.user.email; // Get the logged-in user's email dynamically

    if (!id || !Array.isArray(id)) {
      return res.status(400).json({
        message: [{ key: 'error', value: 'Invalid input. Please provide an array of IDs.' }],
      });
    }

    if (!fromEmail) {
      return res.status(400).json({
        message: [{ key: 'error', value: 'From email address is required.' }],
      });
    }

    const placementRegisters = await User_Access.find({
      _id: { $in: id },
    });

    if (placementRegisters.length === 0) {
      return res.status(404).json({
        message: [{ key: 'error', value: 'No records found for the given IDs' }],
      });
    }

    const emailPromises = placementRegisters.map(async (placementRegister) => {
      const receiverEmail = [placementRegister.email];
      const emailSubject = `${subject}: ${placementRegister.firstName}`;
      const emailBody = `${body}`;
    
      return sendEmail(fromEmail, receiverEmail, emailSubject, emailBody);
    });

    const results = await Promise.all(emailPromises);

    const allSent = results.every(result => result === true);

    if (!allSent) {
      return res.status(500).json({
        message: [{ key: 'error', value: 'Failed to send some emails' }],
      });
    }

    return res.status(200).json({
      message: [{ key: 'success', value: 'Emails sent successfully' }],
    });
  } catch (error) {
    console.error('Error sending emails:', error);
    return res.status(500).json({
      message: [{ key: 'error', value: 'Internal server error' }],
    });
  }
};