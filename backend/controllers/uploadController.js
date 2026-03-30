const XLSX = require("xlsx");
const fs = require("fs");
const asyncHandler = require("express-async-handler");
const generateSummary = require("../services/aiService");
const sendEmail = require("../services/emailService");
const File = require("../models/File");
const Summary = require("../models/Summary");

exports.uploadFile = asyncHandler(async (req, res) => {
    if (!req.file) {
      res.status(400);
      throw new Error("No file uploaded");
    }

    const filePath = req.file.path;
    const email = req.body.email;
    const userId = req.user ? req.user._id : null;

    try {
        // 1. Save File to DB
        const savedFile = await File.create({
            userId,
            originalName: req.file.originalname,
            storageUrl: filePath, // Saving local path for MVP
            mimeType: req.file.mimetype,
            sizeBytes: req.file.size
        });

        // 2. Parse data
        const workbook = XLSX.readFile(filePath);
        const sheet = workbook.Sheets[workbook.SheetNames[0]];
        const data = XLSX.utils.sheet_to_json(sheet);

        // 3. Generate summary
        const summaryText = await generateSummary(data);

        // 4. Save Summary to DB
        const savedSummary = await Summary.create({
            userId,
            fileId: savedFile._id,
            summaryText: summaryText,
            status: "COMPLETED"
        });

        // 5. Optionally email
        if (email) {
            try {
                await sendEmail(email, summaryText);
            } catch (err) {
                console.error("Failed to send email, but summary generated", err);
            }
        }

        // Send back successful response
        res.status(201).json({
            message: "Summary generated successfully",
            summary: savedSummary,
            file: savedFile
        });
    } catch(error){
        console.error("UPLOAD ERROR:", error);
        
        // If file exists, try to clean up if failed
        if (fs.existsSync(filePath)) {
            // Keep file for debug or clean up? Usually clean up on error, but handled in MVP
        }

        res.status(500);
        throw new Error(error.message || "Failed to process file");
    }
});