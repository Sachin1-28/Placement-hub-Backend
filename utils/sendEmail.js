// const sgMail = require("@sendgrid/mail");
// require("dotenv").config();
// sgMail.setApiKey(process.env.SENDGRID_API_KEY);

// // Function to validate email addresses
// const isValidEmail = (email) => {
//   const emailRegex = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;
//   return emailRegex.test(email);
// };

// // Function to send an email using SendGrid
// const sendEmail = async (receiverEmail, emailSubject, emailBody, ccEmails = [], attachment) => {
//   try {
//     console.log("Received data:");
//     console.log("Receiver Email:", receiverEmail);
//     console.log("CC Emails:", ccEmails);
//     console.log("Email Subject:", emailSubject);
//     console.log("Email Body:", emailBody);

//     // Ensure ccEmails is an array
//     if (!Array.isArray(ccEmails)) {
//       ccEmails = [ccEmails];
//     }

//     // Validate receiverEmail and ccEmails
//     const validReceiverEmail = isValidEmail(receiverEmail) ? receiverEmail : null;
//     const validCcEmails = ccEmails.filter(isValidEmail);

//     if (!validReceiverEmail) {
//       console.error("No valid receiver email provided.");
//       return false;
//     }

//     if (validCcEmails.join(',').length > 1000) {
//       console.error("CC emails exceed the 1000 character limit.");
//       return false;
//     }

//     const msg = {
//       to: validReceiverEmail,
//       from: process.env.FORM_EMAIL,
//       subject: emailSubject,
//       html: emailBody,
//       cc: validCcEmails,
//       attachments: [],
//     };

//     if (attachment) {
//       msg.attachments.push({
//         content: attachment.toString("base64"),
//         filename: "placement_register.pdf",
//         type: "application/pdf",
//         disposition: "attachment",
//       });
//     }

//     await sgMail.send(msg);
//     console.log("Email sent successfully to:", validReceiverEmail);
//     return true;
//   } catch (error) {
//     console.error("Error sending email:", error);

//     if (error.response) {
//       console.error("SendGrid Response Error Body:", error.response.body);
//     }

//     return false;
//   }
// };

// module.exports = { sendEmail };




const nodemailer = require("nodemailer");
require("dotenv").config();

const transporter = nodemailer.createTransport({
  service: "gmail",
  auth: {
    user: process.env.NODEMAILER_FORM_EMAIL,
    pass: process.env.NODEMAILER_FORM_EMAIL_PASSWORD,
  },
});

const sendEmail = async (receiverEmails, emailSubject, emailBody, ccEmails = [], attachment) => {
  try {
    const mailOptions = {
      from: process.env.FORM_EMAIL,
      to: receiverEmails,
      cc: ccEmails,
      subject: emailSubject,
      html: emailBody,
      attachments: [],
    };

    if (attachment) {
      mailOptions.attachments.push({
        content: attachment,
        filename: "placement_register.pdf",
        type: "application/pdf",
        disposition: "attachment",
      });
    }

    await transporter.sendMail(mailOptions);
    console.log("Email sent successfully to:", receiverEmails);

    return true;
  } catch (error) {
    console.error("Error sending email to:", receiverEmails, error);
    return false;
  }
};

module.exports = { sendEmail };







// require('dotenv').config();
// const mailjet = require('node-mailjet').apiConnect(process.env.MAILJET_API_KEY, process.env.MAILJET_SECRET_KEY);


// const sendEmail = async (fromEmail, receiverEmail, emailSubject, emailBody, ccEmails = [], attachment) => {
//   try {
//     const request = mailjet.post('send', { version: 'v3.1' }).request({
//       Messages: [{
//         From: {
//           Email: fromEmail,
//         },
//         To: Array.isArray(receiverEmail)
//           ? receiverEmail.map(email => ({ Email: email }))
//           : [{ Email: receiverEmail }],
//         Cc: ccEmails.map(email => ({ Email: email })),
//         Subject: emailSubject,
//         HTMLPart: emailBody,
//         Attachments: attachment ? [{
//           ContentType: 'application/pdf',
//           Filename: 'placement_register.pdf',
//           Base64Content: attachment.toString('base64'),
//         }] : [],
//       }],
//     });

//     const result = await request;
//     console.log("Email sent successfully:", receiverEmail);

//     // Additional debug information
//     console.log("Full response:", JSON.stringify(result.body, null, 2));

//     return true;
//   } catch (error) {
//     console.error("Error sending email:", error.response ? error.response.data : error);
//     return false;
//   }
// };



// module.exports = { sendEmail };
// const SibApiV3Sdk = require('sib-api-v3-sdk');
// require('dotenv').config();

// // Initialize the API client and set the API key
// let defaultClient = SibApiV3Sdk.ApiClient.instance;
// let apiKeyAuth = defaultClient.authentications['api-key'];
// apiKeyAuth.apiKey = process.env.BREVO_API_KEY;

// const apiInstanceCampaigns = new SibApiV3Sdk.EmailCampaignsApi();
// const apiInstanceTransactional = new SibApiV3Sdk.TransactionalEmailsApi();
// console.log("BREVO_API_KEY:", process.env.BREVO_API_KEY);

// // Function to create an email campaign
// const createEmailCampaign = async (name, subject, senderEmail, htmlContent, listIds, scheduledAt) => {
//   try {
//     const emailCampaign = new SibApiV3Sdk.CreateEmailCampaign();
//     emailCampaign.name = name;
//     emailCampaign.subject = subject;
//     emailCampaign.sender = { email: senderEmail };
//     emailCampaign.type = "classic"; // or "trigger" based on your needs
//     emailCampaign.htmlContent = htmlContent;
//     emailCampaign.recipients = { listIds: listIds };
//     emailCampaign.scheduledAt = scheduledAt; // e.g., '2024-09-01 00:00:00'

//     const result = await apiInstanceCampaigns.createEmailCampaign(emailCampaign);
//     console.log("Campaign created successfully:", result);
//     return result;
//   } catch (error) {
//     console.error("Error creating email campaign:", error);
//     if (error.response) {
//       console.error("Brevo Response Error Body:", error.response.body);
//     }
//     return null;
//   }
// };

// // Function to send an email
// const sendEmail = async (fromEmail, receiverEmail, emailSubject, emailBody, ccEmails = [], attachment) => {
//   try {
//     const sendSmtpEmail = new SibApiV3Sdk.SendSmtpEmail({
//       subject: emailSubject,
//       htmlContent: emailBody,
//       sender: { email: 'roobankr3@gmail.com' },  // Explicitly setting the sender object
//       to: [{ email: receiverEmail }],
//       cc: ccEmails.map(email => ({ email })),
//       attachment: attachment ? [{
//         content: attachment.toString('base64'),
//         name: 'placement_register.pdf',
//         contentType: 'application/pdf'
//       }] : []
//     });
//     console.log("From Email:", fromEmail);

//     const result = await apiInstanceTransactional.sendTransacEmail(sendSmtpEmail);
//     console.log("Email sent successfully:", result);

//     return true;
//   } catch (error) {
//     console.error("Error sending email:", error);
//     if (error.response) {
//       console.error("Brevo Response Error Body:", error.response.body);
//     }
//     return false;
//   }
// };


// module.exports = { sendEmail,createEmailCampaign };
