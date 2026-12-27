
const EmergencyContact = require("../models/EmergencyContact");

// ==========================================
// VALIDATION HELPERS
// ==========================================

const isValidObjectId = (id) => {
    return /^[0-9a-fA-F]{24}$/.test(id);
};

const validateContactFields = (data, isUpdate = false) => {
    const allowedFields = ["name", "phone", "relation", "email"];

    const fields = {};

    for (const field of allowedFields) {
        if (data[field] !== undefined) {
            if (typeof data[field] !== "string") {
                return {
                    error: `${field} must be a valid string`
                };
            }

            fields[field] = data[field].trim();
        }
    }

    if (!isUpdate) {
        if (!fields.name || !fields.phone || !fields.relation) {
            return {
                error: "Name, phone and relation are required"
            };
        }
    }

    if (isUpdate && Object.keys(fields).length === 0) {
        return {
            error: "At least one field is required for update"
        };
    }

    if (fields.name !== undefined) {
        if (fields.name.length < 2 || fields.name.length > 100) {
            return {
                error: "Name must be between 2 and 100 characters"
            };
        }
    }

    if (fields.phone !== undefined) {
        if (
            fields.phone.length < 7 ||
            fields.phone.length > 20 ||
            !/^[0-9+()\-\s]+$/.test(fields.phone)
        ) {
            return {
                error: "Please provide a valid phone number"
            };
        }
    }

    if (fields.relation !== undefined) {
        if (
            fields.relation.length < 2 ||
            fields.relation.length > 50
        ) {
            return {
                error: "Relation must be between 2 and 50 characters"
            };
        }
    }

    if (fields.email !== undefined && fields.email !== "") {
        if (
            fields.email.length > 254 ||
            !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(fields.email)
        ) {
            return {
                error: "Please provide a valid email address"
            };
        }

        fields.email = fields.email.toLowerCase();
    }

    return { fields };
};

// ==========================================
// ADD EMERGENCY CONTACT
// ==========================================

const addEmergencyContact = async (req, res) => {
    try {
        const validation = validateContactFields(req.body || {});

        if (validation.error) {
            return res.status(400).json({
                success: false,
                message: validation.error
            });
        }

        const { name, phone, relation, email } = validation.fields;

        const existingContact = await EmergencyContact.findOne({
            user: req.user._id,
            phone
        });

        if (existingContact) {
            return res.status(409).json({
                success: false,
                message: "This contact already exists"
            });
        }

        const contact = await EmergencyContact.create({
            user: req.user._id,
            name,
            phone,
            relation,
            email
        });

        return res.status(201).json({
            success: true,
            message: "Emergency contact added successfully",
            contact
        });
    } catch (error) {
        console.error("ADD EMERGENCY CONTACT ERROR:", error);

        return res.status(500).json({
            success: false,
            message: "Failed to add emergency contact"
        });
    }
};

// ==========================================
// GET MY EMERGENCY CONTACTS
// ==========================================

const getMyEmergencyContacts = async (req, res) => {
    try {
        const contacts = await EmergencyContact.find({
            user: req.user._id
        }).sort({
            createdAt: -1
        });

        return res.status(200).json({
            success: true,
            count: contacts.length,
            contacts
        });
    } catch (error) {
        console.error("GET EMERGENCY CONTACTS ERROR:", error);

        return res.status(500).json({
            success: false,
            message: "Failed to fetch emergency contacts"
        });
    }
};

// ==========================================
// UPDATE EMERGENCY CONTACT
// ==========================================

const updateEmergencyContact = async (req, res) => {
    try {
        const { id } = req.params;

        if (!isValidObjectId(id)) {
            return res.status(400).json({
                success: false,
                message: "Invalid emergency contact ID"
            });
        }

        const validation = validateContactFields(
            req.body || {},
            true
        );

        if (validation.error) {
            return res.status(400).json({
                success: false,
                message: validation.error
            });
        }

        const updateFields = validation.fields;

        if (updateFields.phone) {
            const existingContact = await EmergencyContact.findOne({
                user: req.user._id,
                phone: updateFields.phone,
                _id: { $ne: id }
            });

            if (existingContact) {
                return res.status(409).json({
                    success: false,
                    message: "This phone number already exists in your contacts"
                });
            }
        }

        const updatedContact = await EmergencyContact.findOneAndUpdate(
            {
                _id: id,
                user: req.user._id
            },
            {
                $set: updateFields
            },
            {
                new: true,
                runValidators: true
            }
        );

        if (!updatedContact) {
            return res.status(404).json({
                success: false,
                message: "Contact not found"
            });
        }

        return res.status(200).json({
            success: true,
            message: "Contact updated successfully",
            contact: updatedContact
        });
    } catch (error) {
        console.error("UPDATE EMERGENCY CONTACT ERROR:", error);

        return res.status(500).json({
            success: false,
            message: "Failed to update emergency contact"
        });
    }
};

// ==========================================
// DELETE EMERGENCY CONTACT
// ==========================================

const deleteEmergencyContact = async (req, res) => {
    try {
        const { id } = req.params;

        if (!isValidObjectId(id)) {
            return res.status(400).json({
                success: false,
                message: "Invalid emergency contact ID"
            });
        }

        const contact = await EmergencyContact.findOneAndDelete({
            _id: id,
            user: req.user._id
        });

        if (!contact) {
            return res.status(404).json({
                success: false,
                message: "Contact not found"
            });
        }

        return res.status(200).json({
            success: true,
            message: "Emergency contact deleted successfully"
        });
    } catch (error) {
        console.error("DELETE EMERGENCY CONTACT ERROR:", error);

        return res.status(500).json({
            success: false,
            message: "Failed to delete emergency contact"
        });
    }
};

// ==========================================
// EXPORT
// ==========================================

module.exports = {
    addEmergencyContact,
    getMyEmergencyContacts,
    updateEmergencyContact,
    deleteEmergencyContact
};
