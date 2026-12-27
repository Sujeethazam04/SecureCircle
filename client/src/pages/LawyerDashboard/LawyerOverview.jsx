import React, {
    useEffect,
    useState,
} from "react";

import {
    Briefcase,
    Clock3,
    CheckCircle2,
    Scale,
    ArrowRight,
} from "lucide-react";

import {
    Link,
} from "react-router-dom";

import {
    getLawyerComplaints,
} from "../../services/complaintService";


const LawyerOverview = () => {

    const [cases, setCases] = useState([]);

    const [loading, setLoading] = useState(true);


    const loadCases = async () => {

        try {

            setLoading(true);

            const response =
                await getLawyerComplaints();

            if (response?.success) {

                setCases(
                    response.complaints || []
                );

            }

        } catch (error) {

            console.error(
                "LAWYER OVERVIEW ERROR:",
                error
            );

        } finally {

            setLoading(false);

        }

    };


    useEffect(() => {

        loadCases();

    }, []);


    const totalCases =
        cases.length;


    const pendingCases =
        cases.filter(
            (item) =>
                item.status === "Pending"
        ).length;


    const activeCases =
        cases.filter(
            (item) =>
                item.status === "Accepted" ||
                item.status === "Under Investigation"
        ).length;


    const resolvedCases =
        cases.filter(
            (item) =>
                item.status === "Resolved"
        ).length;


    const stats = [
        {
            title: "Assigned Cases",
            value: totalCases,
            icon: Briefcase,
        },
        {
            title: "Pending",
            value: pendingCases,
            icon: Clock3,
        },
        {
            title: "Active",
            value: activeCases,
            icon: Scale,
        },
        {
            title: "Resolved",
            value: resolvedCases,
            icon: CheckCircle2,
        },
    ];


    return (
        <div className="space-y-8">


            {/* ================================================= */}
            {/* HEADER */}
            {/* ================================================= */}

            <div>

                <p className="text-sm text-red-400 mb-2">
                    Legal Workspace
                </p>

                <h1 className="text-3xl md:text-4xl font-semibold">
                    Lawyer Overview
                </h1>

                <p className="text-gray-500 mt-2">
                    Manage your assigned cases and
                    provide legal assistance.
                </p>

            </div>


            {/* ================================================= */}
            {/* STATS */}
            {/* ================================================= */}

            <div className="grid grid-cols-1 sm:grid-cols-2 xl:grid-cols-4 gap-5">

                {stats.map((stat) => {

                    const Icon = stat.icon;

                    return (
                        <div
                            key={stat.title}
                            className="
                            bg-[#111111]
                            border border-white/10
                            rounded-2xl
                            p-5
                            "
                        >

                            <div className="flex items-center justify-between">

                                <div>

                                    <p className="text-sm text-gray-500">
                                        {stat.title}
                                    </p>

                                    <p className="text-3xl font-semibold mt-2">
                                        {loading
                                            ? "..."
                                            : stat.value}
                                    </p>

                                </div>


                                <div className="w-11 h-11 rounded-xl bg-red-500/10 flex items-center justify-center">

                                    <Icon
                                        size={21}
                                        className="text-red-400"
                                    />

                                </div>

                            </div>

                        </div>
                    );

                })}

            </div>


            {/* ================================================= */}
            {/* RECENT CASES */}
            {/* ================================================= */}

            <div className="bg-[#111111] border border-white/10 rounded-2xl">

                <div className="flex items-center justify-between px-6 py-5 border-b border-white/10">

                    <div>

                        <h2 className="text-lg font-semibold">
                            Recent Assigned Cases
                        </h2>

                        <p className="text-sm text-gray-500 mt-1">
                            Cases recently assigned to you.
                        </p>

                    </div>


                    <Link
                        to="/lawyer-dashboard/cases"
                        className="
                        flex
                        items-center
                        gap-2
                        text-sm
                        text-red-400
                        hover:text-red-300
                        "
                    >

                        View All

                        <ArrowRight size={16} />

                    </Link>

                </div>


                <div className="p-6">

                    {loading ? (

                        <div className="text-center py-10 text-gray-500">
                            Loading cases...
                        </div>

                    ) : cases.length === 0 ? (

                        <div className="text-center py-10">

                            <Briefcase
                                size={35}
                                className="mx-auto text-gray-600"
                            />

                            <p className="text-gray-400 mt-3">
                                No cases assigned yet.
                            </p>

                        </div>

                    ) : (

                        <div className="space-y-3">

                            {cases
                                .slice(0, 5)
                                .map((complaint) => (

                                    <Link
                                        key={complaint._id}
                                        to={`/lawyer-dashboard/cases/${complaint._id}`}
                                        className="
                                        block
                                        p-4
                                        rounded-xl
                                        border
                                        border-white/10
                                        hover:border-red-500/30
                                        hover:bg-white/[0.02]
                                        transition
                                        "
                                    >

                                        <div className="flex items-center justify-between gap-4">

                                            <div className="min-w-0">

                                                <h3 className="font-medium truncate">
                                                    {complaint.title}
                                                </h3>

                                                <p className="text-sm text-gray-500 mt-1">
                                                    {complaint.category}
                                                </p>

                                            </div>


                                            <span
                                                className="
                                                shrink-0
                                                px-3
                                                py-1
                                                rounded-full
                                                text-xs
                                                bg-white/5
                                                text-gray-300
                                                "
                                            >
                                                {complaint.status}
                                            </span>

                                        </div>

                                    </Link>

                                ))}

                        </div>

                    )}

                </div>

            </div>

        </div>
    );
};


export default LawyerOverview;