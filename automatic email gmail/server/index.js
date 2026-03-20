import express from "express";
import nodemailer from "nodemailer";
import multer from "multer";
import cors from "cors";
import dotenv from "dotenv";
import path from "path";
import { fileURLToPath } from "url";

dotenv.config({ path: path.join(path.dirname(fileURLToPath(import.meta.url)), ".env") });

const app = express();
const PORT = 3001;
const upload = multer({ storage: multer.memoryStorage() });

app.use(cors());
app.use(express.json());

const transporter = nodemailer.createTransport({
  host: "smtp.gmail.com",
  port: 587,
  secure: false,
  auth: {
    user: process.env.GMAIL_USER,
    pass: process.env.GMAIL_APP_PASSWORD,
  },
});

// Verify SMTP connection on startup
transporter.verify().then(() => {
  console.log("SMTP connection verified — ready to send emails");
}).catch((err) => {
  console.error("SMTP connection failed:", err.message);
});

app.post("/api/send-email", upload.single("resume"), async (req, res) => {
  const { to, subject, body } = req.body;

  if (!to || !subject || !body) {
    return res.status(400).json({ error: "Missing required fields: to, subject, body" });
  }

  const mailOptions = {
    from: process.env.GMAIL_USER,
    to,
    subject,
    text: body,
    attachments: [],
  };

  // Use uploaded resume if provided, otherwise use default bundled PDF
  if (req.file) {
    mailOptions.attachments.push({
      filename: req.file.originalname,
      content: req.file.buffer,
    });
  } else {
    const __dirname = path.dirname(fileURLToPath(import.meta.url));
    const defaultResume = path.join(__dirname, "..", "NagaPavithraLagisetty.pdf");
    mailOptions.attachments.push({
      filename: "NagaPavithraLagisetty.pdf",
      path: defaultResume,
    });
  }

  try {
    const info = await transporter.sendMail(mailOptions);
    console.log(`Email sent to ${to} — messageId: ${info.messageId}`);
    res.json({ success: true, messageId: info.messageId });
  } catch (err) {
    console.error("Send failed:", err.message);
    res.status(500).json({ error: err.message });
  }
});

app.listen(PORT, () => {
  console.log(`Server running on http://localhost:${PORT}`);
});
