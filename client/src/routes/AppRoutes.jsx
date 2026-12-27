
import { Routes, Route } from "react-router-dom";

import Home from "../pages/Home";
import Login from "../pages/Login";
import Register from "../pages/Register";
import ForgotPassword from "../pages/ForgotPassword";
import VerifyOTP from "../pages/VerifyOTP";
import ResetPassword from "../pages/ResetPassword";
import SosDetails from "../pages/SosDetails";

import Dashboard from "../pages/Dashboard";
import PoliceDashboard from "../pages/PoliceDashboard";
import CreateComplaint from "../pages/CreateComplaint";
import PoliceProfile from "../pages/PoliceProfile";

import Profile from "../pages/Profile";
import EmergencyContactsPage from "../pages/EmergencyContactsPage";
import Settings from "../pages/Settings";
import MyComplaints from "../pages/MyComplaints";
import ComplaintDetails from "../pages/ComplaintDetails";

import ProtectedRoute from "./ProtectedRoute";
import MyHospitalCases from "../pages/MyHospitalCases";

// Admin
import AdminDashboard from "../pages/AdminDashboard";
import AdminComplaints from "../pages/AdminComplaints";
import AdminProfile from "../pages/AdminProfile";
import AdminSOSManagementPage from "../pages/AdminSOSManagement";
import AdminPoliceManagement from "../pages/admin/AdminPoliceManagement";
import AdminLawyerManagement from "../pages/admin/AdminLawyerManagement";
// Hospital
import HospitalDashboard from "../pages/HospitalDashboard/HospitalDashboard";
import HospitalOverview from "../pages/HospitalDashboard/HospitalOverview";
import HospitalCases from "../pages/HospitalDashboard/HospitalCases";
import HospitalCaseDetail from "../pages/HospitalDashboard/HospitalCaseDetail";
import HospitalProfile from "../pages/HospitalDashboard/HospitalProfile";

// Lawyer
import LawyerDashboard from "../pages/LawyerDashboard/LawyerDashboard";
import LawyerOverview from "../pages/LawyerDashboard/LawyerOverview";
import LawyerCases from "../pages/LawyerDashboard/LawyerCases";
import LawyerCaseDetail from "../pages/LawyerDashboard/LawyerCaseDetail";
import LawyerProfile from "../pages/LawyerDashboard/LawyerProfile";
import LawyerClients from "../pages/LawyerDashboard/LawyerClients";
import LawyerReports from "../pages/LawyerDashboard/LawyerReports";

function AppRoutes() {
    return (
        <Routes>
            {/* Public Routes */}
            <Route path="/" element={<Home />} />
            <Route path="/login" element={<Login />} />
            <Route path="/register" element={<Register />} />
            <Route path="/forgot-password" element={<ForgotPassword />} />
            <Route path="/verify-otp" element={<VerifyOTP />} />
            <Route path="/reset-password" element={<ResetPassword />} />

            {/* User Dashboard */}
            <Route
                path="/dashboard"
                element={
                    <ProtectedRoute allowedRoles={["user"]}>
                        <Dashboard />
                    </ProtectedRoute>
                }
            />

            <Route
                path="/sos/:id"
                element={
                    <ProtectedRoute allowedRoles={["user"]}>
                        <SosDetails />
                    </ProtectedRoute>
                }
            />

            <Route
                path="/my-hospital-cases"
                element={
                    <ProtectedRoute allowedRoles={["user"]}>
                        <MyHospitalCases />
                    </ProtectedRoute>
                }
            />

            {/* Create Complaint */}
            <Route
                path="/create-complaint"
                element={
                    <ProtectedRoute allowedRoles={["user"]}>
                        <CreateComplaint />
                    </ProtectedRoute>
                }
            />

            {/* User Profile */}
            <Route
                path="/profile"
                element={
                    <ProtectedRoute allowedRoles={["user"]}>
                        <Profile />
                    </ProtectedRoute>
                }
            />

            {/* Emergency Contacts */}
            <Route
                path="/emergency-contacts"
                element={
                    <ProtectedRoute allowedRoles={["user"]}>
                        <EmergencyContactsPage />
                    </ProtectedRoute>
                }
            />

            {/* My Complaints */}
            <Route
                path="/my-complaints"
                element={
                    <ProtectedRoute allowedRoles={["user"]}>
                        <MyComplaints />
                    </ProtectedRoute>
                }
            />

            {/* Complaint Details */}
            <Route
                path="/complaints/:id"
                element={
                    <ProtectedRoute allowedRoles={["user", "police", "admin"]}>
                        <ComplaintDetails />
                    </ProtectedRoute>
                }
            />

            {/* Settings */}
            <Route
                path="/settings"
                element={
                    <ProtectedRoute allowedRoles={["user"]}>
                        <Settings />
                    </ProtectedRoute>
                }
            />

            {/* Police Dashboard */}
            <Route
                path="/police-dashboard"
                element={
                    <ProtectedRoute allowedRoles={["police"]}>
                        <PoliceDashboard />
                    </ProtectedRoute>
                }
            />

            <Route
                path="/police-dashboard/profile"
                element={
                    <ProtectedRoute allowedRoles={["police"]}>
                        <PoliceProfile />
                    </ProtectedRoute>
                }
            />

            {/* Hospital Dashboard */}
            <Route
                path="/hospital-dashboard"
                element={
                    <ProtectedRoute allowedRoles={["hospital"]}>
                        <HospitalDashboard />
                    </ProtectedRoute>
                }
            />

            <Route
                path="/hospital-dashboard/overview"
                element={
                    <ProtectedRoute allowedRoles={["hospital"]}>
                        <HospitalOverview />
                    </ProtectedRoute>
                }
            />

            <Route
                path="/hospital-dashboard/cases"
                element={
                    <ProtectedRoute allowedRoles={["hospital"]}>
                        <HospitalCases />
                    </ProtectedRoute>
                }
            />

            <Route
                path="/hospital-dashboard/cases/:id"
                element={
                    <ProtectedRoute allowedRoles={["hospital"]}>
                        <HospitalCaseDetail />
                    </ProtectedRoute>
                }
            />

            <Route
                path="/hospital-dashboard/profile"
                element={
                    <ProtectedRoute allowedRoles={["hospital"]}>
                        <HospitalProfile />
                    </ProtectedRoute>
                }
            />

            {/* Lawyer Dashboard */}
            <Route
                path="/lawyer-dashboard"
                element={
                    <ProtectedRoute allowedRoles={["lawyer"]}>
                        <LawyerDashboard />
                    </ProtectedRoute>
                }
            >
                <Route index element={<LawyerOverview />} />
                <Route path="cases" element={<LawyerCases />} />
                <Route path="cases/:id" element={<LawyerCaseDetail />} />
                <Route path="profile" element={<LawyerProfile />} />
                <Route path="clients" element={<LawyerClients />} />
                <Route path="reports" element={<LawyerReports />} />
            </Route>

            {/* Admin Dashboard */}
            <Route
                path="/admin-dashboard"
                element={
                    <ProtectedRoute allowedRoles={["admin"]}>
                        <AdminDashboard />
                    </ProtectedRoute>
                }
            />

            <Route
                path="/admin-dashboard/profile"
                element={
                    <ProtectedRoute allowedRoles={["admin"]}>
                        <AdminProfile />
                    </ProtectedRoute>
                }
            />

            {/* Admin SOS Management */}
            <Route
                path="/admin/sos-management"
                element={
                    <ProtectedRoute allowedRoles={["admin"]}>
                        <AdminSOSManagementPage />
                    </ProtectedRoute>
                }
            />

            {/* Admin Police Management */}
            <Route
                path="/admin/police-management"
                element={
                    <ProtectedRoute allowedRoles={["admin"]}>
                        <AdminPoliceManagement />
                    </ProtectedRoute>
                }
            />

            <Route
    path="/admin/lawyer-management"
    element={
        <ProtectedRoute allowedRoles={["admin"]}>
            <AdminLawyerManagement />
        </ProtectedRoute>
    }
/>

            {/* Admin Complaints */}
            <Route
                path="/admin/complaints"
                element={
                    <ProtectedRoute allowedRoles={["admin"]}>
                        <AdminComplaints />
                    </ProtectedRoute>
                }
            />
        </Routes>
    );
}

export default AppRoutes;
