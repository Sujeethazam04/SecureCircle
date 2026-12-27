
const multer = require("multer");
const { Readable } = require("stream");
const { pipeline } = require("stream/promises");

const cloudinary = require("../config/cloudinary");

// ==========================================
// CONSTANTS
// ==========================================

const MAX_FILE_SIZE = 10 * 1024 * 1024;

const ALLOWED_MIME_TYPES = new Set([
    "image/jpeg",
    "image/png",
    "image/webp",
    "application/pdf",
    "video/mp4",
    "video/quicktime",
    "video/webm",
    "audio/mpeg",
    "audio/wav",
    "audio/x-wav",
    "audio/vnd.wave"
]);

const MIME_ALIASES = {
    "audio/vnd.wave": "audio/wav",
    "audio/x-wav": "audio/wav"
};

const ALLOWED_RESOURCE_TYPES = new Set([
    "image",
    "video",
    "raw"
]);

const CLOUDINARY_UPLOAD_OPTIONS = {
    folder: "securecircle/evidence",
    resource_type: "auto",
    type: "authenticated",
    allowed_formats: [
        "jpg",
        "jpeg",
        "png",
        "webp",
        "pdf",
        "mp4",
        "mov",
        "webm",
        "mp3",
        "wav"
    ]
};

// ==========================================
// MULTER MEMORY STORAGE
// ==========================================

const multerUpload = multer({
    storage: multer.memoryStorage(),
    limits: {
        fileSize: MAX_FILE_SIZE
    }
});

// ==========================================
// FILE SIGNATURE VALIDATION
// ==========================================

let fileTypeModulePromise;

const getFileTypeModule = () => {
    if (!fileTypeModulePromise) {
        fileTypeModulePromise = import("file-type");
    }

    return fileTypeModulePromise;
};

const validateFileSignature = async (file) => {
    const { fileTypeFromBuffer } = await getFileTypeModule();

    const detectedType = await fileTypeFromBuffer(file.buffer);

    if (!detectedType) {
        throw new Error(
            "Unable to verify file type. Upload a supported file."
        );
    }

    if (!ALLOWED_MIME_TYPES.has(detectedType.mime)) {
        throw new Error(
            "Unsupported file content. Allowed: images, PDF, video and audio."
        );
    }

    file.mimetype =
        MIME_ALIASES[detectedType.mime] || detectedType.mime;

    file.detectedExtension = detectedType.ext;

    return file;
};

// ==========================================
// CLOUDINARY UPLOAD
// ==========================================

const uploadToCloudinary = (file) => {
    return new Promise((resolve, reject) => {
        let settled = false;

        const resolveOnce = (value) => {
            if (settled) return;

            settled = true;
            resolve(value);
        };

        const rejectOnce = (error) => {
            if (settled) return;

            settled = true;
            reject(error);
        };

        const uploadStream = cloudinary.uploader.upload_stream(
            CLOUDINARY_UPLOAD_OPTIONS,
            (error, result) => {
                if (error) {
                    rejectOnce(error);
                    return;
                }

                if (
                    !result ||
                    !result.public_id ||
                    !ALLOWED_RESOURCE_TYPES.has(result.resource_type)
                ) {
                    rejectOnce(
                        new Error("Cloudinary returned invalid upload metadata.")
                    );
                    return;
                }

                file.path = result.secure_url;
                file.filename = result.public_id;

                file.public_id = result.public_id;
                file.publicId = result.public_id;

                file.format = result.format;
                file.resource_type = result.resource_type;
                file.resourceType = result.resource_type;

                resolveOnce(file);
            }
        );

        pipeline(
            Readable.from([file.buffer]),
            uploadStream
        ).catch(rejectOnce);
    });
};

// ==========================================
// CLOUDINARY CLEANUP
// ==========================================

const cleanupUploadedFiles = async (files = []) => {
    const uploadedFiles = files.filter((file) => {
        return (
            typeof file.public_id === "string" &&
            file.public_id.length > 0 &&
            ALLOWED_RESOURCE_TYPES.has(file.resource_type)
        );
    });

    const cleanupResults = await Promise.allSettled(
        uploadedFiles.map((file) =>
            cloudinary.uploader.destroy(file.public_id, {
                resource_type: file.resource_type,
                type: "authenticated",
                invalidate: true
            })
        )
    );

    cleanupResults.forEach((result, index) => {
        if (result.status === "rejected") {
            console.error(
                "CLOUDINARY CLEANUP FAILED:",
                uploadedFiles[index].public_id,
                result.reason
            );
        }
    });
};

// ==========================================
// GET UPLOADED FILES
// ==========================================

const getUploadedFiles = (req) => {
    if (req.file) {
        return [req.file];
    }

    if (Array.isArray(req.files)) {
        return req.files;
    }

    if (req.files && typeof req.files === "object") {
        return Object.values(req.files).flat();
    }

    return [];
};

// ==========================================
// PROCESS UPLOADS
// ==========================================

const processUploads = async (req) => {
    const files = getUploadedFiles(req);
    const uploadedFiles = [];

    try {
        // Validate every file before uploading any file.
        for (const file of files) {
            await validateFileSignature(file);
        }

        // Upload validated files sequentially.
        for (const file of files) {
            await uploadToCloudinary(file);
            uploadedFiles.push(file);
        }
    } catch (error) {
        // Remove assets uploaded before a later upload failed.
        await cleanupUploadedFiles(uploadedFiles);

        throw error;
    }
};

// ==========================================
// UPLOAD MIDDLEWARE WRAPPER
// ==========================================

const createUploadMiddleware = (multerMiddleware) => {
    return (req, res, next) => {
        multerMiddleware(req, res, async (error) => {
            if (error) {
                return next(error);
            }

            try {
                await processUploads(req);
                return next();
            } catch (uploadError) {
                return next(uploadError);
            }
        });
    };
};

// ==========================================
// EXPORT UPLOAD METHODS
// ==========================================

const upload = {
    single: (...args) =>
        createUploadMiddleware(multerUpload.single(...args)),

    array: (...args) =>
        createUploadMiddleware(multerUpload.array(...args)),

    fields: (...args) =>
        createUploadMiddleware(multerUpload.fields(...args)),

    any: (...args) =>
        createUploadMiddleware(multerUpload.any(...args)),

    none: (...args) =>
        createUploadMiddleware(multerUpload.none(...args)),

    cleanup: cleanupUploadedFiles
};

module.exports = upload;
