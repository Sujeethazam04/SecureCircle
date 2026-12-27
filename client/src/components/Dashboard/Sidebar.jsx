
import {
  LayoutDashboard,
  User,
  Siren,
  FileText,
  Phone,
  Hospital,
  LogOut,
  ShieldCheck,
} from "lucide-react";

import { useLocation, useNavigate } from "react-router-dom";

function Sidebar() {
  const navigate = useNavigate();
  const location = useLocation();

  const handleLogout = () => {
    localStorage.removeItem("token");
    localStorage.removeItem("user");

    navigate("/login", { replace: true });
  };

  const menuItems = [
    {
      name: "Dashboard",
      icon: LayoutDashboard,
      path: "/dashboard",
    },
    {
      name: "Profile",
      icon: User,
      path: "/profile",
    },
    {
      name: "SOS",
      icon: Siren,
      path: "/dashboard#sos",
    },
    {
      name: "Complaints",
      icon: FileText,
      path: "/my-complaints",
    },
    {
      name: "Hospital Cases",
      icon: Hospital,
      path: "/my-hospital-cases",
    },
    {
      name: "Contacts",
      icon: Phone,
      path: "/emergency-contacts",
    },
  ];

  const isActive = (path) => {
    if (path.includes("#")) {
      return (
        location.pathname === "/dashboard" &&
        location.hash === "#sos"
      );
    }

    if (path === "/dashboard") {
      return (
        location.pathname === "/dashboard" &&
        location.hash !== "#sos"
      );
    }

    return location.pathname === path;
  };

  const handleNavigation = (item) => {
    if (item.name === "SOS") {
      navigate("/dashboard#sos");

      window.setTimeout(() => {
        document
          .getElementById("sos-section")
          ?.scrollIntoView({
            behavior: "smooth",
            block: "center",
          });
      }, 100);

      return;
    }

    navigate(item.path);
  };

  return (
    <aside className="sticky top-0 z-40 flex min-h-screen w-20 shrink-0 flex-col border-r border-slate-800 bg-slate-950 transition-all duration-300 md:w-64">

      {/* LOGO */}

      <div className="flex h-20 items-center justify-center border-b border-slate-800 px-3 md:justify-start md:px-5">
        <button
          type="button"
          onClick={() => navigate("/dashboard")}
          aria-label="SecureCircle Dashboard"
          title="SecureCircle Dashboard"
          className="flex items-center gap-3"
        >
          <span className="flex h-11 w-11 shrink-0 items-center justify-center rounded-xl border border-red-500/20 bg-red-500/10">
            <ShieldCheck
              size={27}
              className="text-red-500"
            />
          </span>

          <span className="hidden text-xl font-bold tracking-tight md:inline">
            <span className="text-white">Secure</span>
            <span className="text-red-500">Circle</span>
          </span>
        </button>
      </div>

      {/* MENU */}

      <nav className="flex-1 space-y-2 p-3 md:p-4">
        {menuItems.map((item) => {
          const Icon = item.icon;
          const active = isActive(item.path);

          return (
            <button
              key={item.name}
              type="button"
              title={item.name}
              aria-current={active ? "page" : undefined}
              onClick={() => handleNavigation(item)}
              className={`flex w-full items-center justify-center gap-3 rounded-xl border px-3 py-3 text-left transition-all duration-200 md:justify-start md:px-4 ${
                active
                  ? "border-red-500/20 bg-red-500/10 text-red-400"
                  : "border-transparent text-slate-400 hover:bg-slate-900 hover:text-white"
              }`}
            >
              <Icon size={20} className="shrink-0" />

              <span className="hidden truncate font-medium md:inline">
                {item.name}
              </span>
            </button>
          );
        })}
      </nav>

      {/* LOGOUT */}

      <div className="border-t border-slate-800 p-3 md:p-4">
        <button
          type="button"
          onClick={handleLogout}
          title="Logout"
          className="flex w-full items-center justify-center gap-3 rounded-xl px-3 py-3 text-slate-400 transition hover:bg-red-500/10 hover:text-red-400 md:justify-start md:px-4"
        >
          <LogOut size={20} className="shrink-0" />

          <span className="hidden font-medium md:inline">
            Logout
          </span>
        </button>
      </div>
    </aside>
  );
}

export default Sidebar;
