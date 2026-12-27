import api from "../api/axios";

// ==========================================
// REGISTER USER
// ==========================================

export const registerUser = async (userData) => {
    const response = await api.post(
        "/auth/register",
        userData
    );

    return response.data;
};


// ==========================================
// LOGIN USER
// ==========================================

export const loginUser = async (userData) => {
    const response = await api.post(
        "/auth/login",
        userData
    );

    return response.data;
};


// ==========================================
// GOOGLE LOGIN
// ==========================================

export const googleLogin = async (userData) => {
    const response = await api.post(
        "/auth/google-login",
        userData
    );

    return response.data;
};


// ==========================================
// SEND EMAIL OTP
// ==========================================

export const sendEmailOTP = async (email) => {
    const response = await api.post(
        "/auth/send-email-otp",
        {
            email
        }
    );

    return response.data;
};


// ==========================================
// VERIFY EMAIL OTP
// ==========================================

export const verifyEmailOtp = async (
    email,
    otp
) => {
    const response = await api.post(
        "/auth/verify-email-otp",
        {
            email,
            otp
        }
    );

    return response.data;
};


// ==========================================
// FORGOT PASSWORD
// ==========================================

export const forgotPassword = async (email) => {
    const response = await api.post(
        "/auth/forgot-password",
        {
            email
        }
    );

    return response.data;
};


// ==========================================
// VERIFY FORGOT OTP
// ==========================================

export const verifyForgotOtp = async (
    email,
    otp
) => {
    const response = await api.post(
        "/auth/verify-forgot-otp",
        {
            email,
            otp
        }
    );

    return response.data;
};


// ==========================================
// RESET PASSWORD
// ==========================================

export const resetPassword = async (
    email,
    newPassword
) => {
    const response = await api.post(
        "/auth/reset-password",
        {
            email,
            newPassword
        }
    );

    return response.data;
};


// ==========================================
// UPDATE PROFILE
// ==========================================
export const updateProfile = async ({
    name,
    phone,
    profileImage,
    removeProfileImage
}) => {

    const formData = new FormData();

    formData.append(
        "name",
        name
    );

    formData.append(
        "phone",
        phone || ""
    );

    // Only send actual File
    if (
        profileImage instanceof File
    ) {
        formData.append(
            "profileImage",
            profileImage
        );
    }

    if (
        removeProfileImage === true
    ) {
        formData.append(
            "removeProfileImage",
            "true"
        );
    }

    console.log("========== PROFILE FORM DATA ==========");

    for (
        const [key, value]
        of formData.entries()
    ) {
        console.log(
            key,
            value
        );
    }

    console.log(
        "Profile image is File:",
        profileImage instanceof File
    );

    console.log(
        "=======================================",
    );

    const response = await api.put(
        "/auth/profile",
        formData
    );

    return response.data;
};