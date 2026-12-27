
import { useEffect, useState } from "react";
import {
  AlertTriangle,
  FileText,
  CheckCircle,
  ShieldCheck,
} from "lucide-react";
import api from "../api/axios";

function StatsCard() {
  const [stats, setStats] = useState({
    sosRequests: null,
    complaints: null,
    resolvedCases: null,
  });

  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");

  useEffect(() => {
    let active = true;

    const fetchStats = async () => {
      try {
        setLoading(true);
        setError("");

        const response = await api.get("/stats/public");
        const data = response.data?.stats || response.data;

        if (!active) return;

        setStats({
          sosRequests: Number(data.sosRequests ?? 0),
          complaints: Number(data.complaints ?? 0),
          resolvedCases: Number(data.resolvedCases ?? 0),
        });
      } catch (err) {
        if (!active) return;

        console.error(
          "HOME STATS ERROR:",
          err.response?.data || err.message
        );

        setError("Statistics are temporarily unavailable.");
      } finally {
        if (active) setLoading(false);
      }
    };

    fetchStats();

    return () => {
      active = false;
    };
  }, []);

  const cards = [
    {
      id: "sos",
      title: "SOS Requests",
      value: stats.sosRequests,
      description: "Emergency alerts recorded",
      icon: AlertTriangle,
    },
    {
      id: "complaints",
      title: "Complaints",
      value: stats.complaints,
      description: "Cases registered",
      icon: FileText,
    },
    {
      id: "resolved",
      title: "Resolved Cases",
      value: stats.resolvedCases,
      description: "Cases marked resolved",
      icon: CheckCircle,
    },
    {
      id: "safety",
      title: "Safety Support",
      value: "24/7",
      description: "Access emergency support",
      icon: ShieldCheck,
    },
  ];

  return (
    <section className="bg-slate-950 px-4 py-16 text-white sm:px-6">
      <div className="mx-auto max-w-7xl">
        <div className="mb-10 text-center">
          <p className="mb-3 text-sm font-semibold uppercase tracking-[0.2em] text-red-400">
            SecureCircle Impact
          </p>

          <h2 className="text-3xl font-bold sm:text-4xl">
            Safety through action
          </h2>

          <p className="mx-auto mt-3 max-w-2xl text-sm leading-6 text-slate-400 sm:text-base">
            A snapshot of emergency requests and complaints recorded
            on the platform.
          </p>
        </div>

        {error && (
          <p
            role="status"
            className="mb-5 text-center text-sm text-amber-400"
          >
            {error}
          </p>
        )}

        <div className="grid grid-cols-1 gap-6 sm:grid-cols-2 lg:grid-cols-4">
          {cards.map((card) => {
            const Icon = card.icon;

            const value =
              loading && card.id !== "safety"
                ? "..."
                : card.value ?? "—";

            return (
              <article
                key={card.id}
                className="rounded-2xl border border-slate-800 bg-slate-900 p-6 transition duration-300 hover:-translate-y-1 hover:border-red-500/60"
              >
                <div className="flex items-center justify-between gap-4">
                  <div>
                    <p className="text-sm text-slate-400">
                      {card.title}
                    </p>

                    <h3 className="mt-2 text-3xl font-bold">
                      {value}
                    </h3>
                  </div>

                  <div className="rounded-xl bg-red-500/10 p-3">
                    <Icon
                      size={30}
                      className="text-red-500"
                      aria-hidden="true"
                    />
                  </div>
                </div>

                <p className="mt-4 text-sm text-slate-500">
                  {card.description}
                </p>
              </article>
            );
          })}
        </div>
      </div>
    </section>
  );
}

export default StatsCard;
