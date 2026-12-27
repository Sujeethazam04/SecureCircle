
import Sidebar from "../components/Dashboard/Sidebar";
import Navbar from "../components/Dashboard/Navbar";
import WelcomeCard from "../components/Dashboard/WelcomeCard";
import SOSCard from "../components/Dashboard/SOSCard";
import LocationCard from "../components/Dashboard/LocationCard";
import QuickActions from "../components/Dashboard/QuickActions";
import ActiveSOSCard from "../components/Dashboard/ActiveSOSCard";
import SOSActivity from "../components/Dashboard/SOSActivity";
import EmergencyContacts from "../components/Dashboard/EmergencyContacts";

function Dashboard() {
  return (
    <div className="min-h-screen bg-slate-950 text-white flex">
      <Sidebar />

      <main className="flex-1 min-w-0">
        <Navbar />

        <div className="px-4 py-5 sm:px-6 lg:px-8 space-y-6">
          <WelcomeCard />

          <ActiveSOSCard />

          <EmergencyContacts />

          <SOSActivity />

          <div className="grid grid-cols-1 lg:grid-cols-2 gap-5">
            <SOSCard />
            <LocationCard />
          </div>

          <QuickActions />
        </div>
      </main>
    </div>
  );
}

export default Dashboard;
