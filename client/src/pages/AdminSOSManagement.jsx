
import AdminNavbar from "../components/AdminNavbar";
import AdminSOSManagement from "../components/Admin/AdminSOSManagement";

function AdminSOSManagementPage() {
    return (
        <div className="min-h-screen bg-[#020617] text-white">
            <AdminNavbar />

            <main className="mx-auto max-w-7xl px-4 py-8 sm:px-6 lg:px-8">
                <div className="mb-8">
                    <p className="mb-2 text-sm font-medium text-red-400">
                        ADMINISTRATION
                    </p>

                    <h1 className="text-3xl font-bold sm:text-4xl">
                        SOS Management
                    </h1>

                    <p className="mt-2 text-gray-500">
                        Monitor emergency alerts, track locations and
                        assign or reassign police officers.
                    </p>
                </div>

                <AdminSOSManagement />
            </main>
        </div>
    );
}

export default AdminSOSManagementPage;
