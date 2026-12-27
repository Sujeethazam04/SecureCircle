import { useAuth } from "../../context/AuthContext";

function WelcomeCard() {

  const { user } = useAuth();

  return (
    <div className="bg-slate-900 rounded-2xl p-8">

      <h1 className="text-4xl font-bold">
        Welcome,
        <span className="text-red-500">
          {" "}
          {user?.name || "User"}
        </span>
        👋
      </h1>

      <p className="text-slate-400 mt-2">
        Stay connected and stay safe with SecureCircle.
      </p>

    </div>
  );
}

export default WelcomeCard;