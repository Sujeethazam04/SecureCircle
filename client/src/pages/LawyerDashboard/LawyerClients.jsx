import React, { useEffect, useState } from "react";

import {
    AlertCircle,
    BriefcaseBusiness,
    Loader2,
    Mail,
    Phone,
    Search,
    UserCircle
} from "lucide-react";

import { useNavigate } from "react-router-dom";

import { toast } from "react-hot-toast";

import api from "../../api/axios";


// =====================================================
// LAWYER CLIENTS
// =====================================================

const LawyerClients = () => {

    const navigate = useNavigate();


    // =================================================
    // STATES
    // =================================================

    const [cases, setCases] = useState([]);

    const [loading, setLoading] =
        useState(true);

    const [searchTerm, setSearchTerm] =
        useState("");

    const [error, setError] =
        useState("");


    // =================================================
    // FETCH LAWYER CASES
    // =================================================

    const fetchClients = async () => {

        try {

            setLoading(true);

            setError("");


            const response =
                await api.get(
                    "/lawyer-cases"
                );


            const data =
                response.data?.cases ||
                response.data ||
                [];


            setCases(
                Array.isArray(data)
                    ? data
                    : []
            );

        } catch (err) {

            console.error(
                "Clients fetch error:",
                err
            );


            const message =
                err.response?.data?.message ||
                "Unable to load clients.";


            setError(message);

            toast.error(message);

        } finally {

            setLoading(false);

        }

    };


    // =================================================
    // INITIAL LOAD
    // =================================================

    useEffect(() => {

        fetchClients();

    }, []);


    // =================================================
    // GET UNIQUE CLIENTS
    // =================================================

    const clientsMap = new Map();


    cases.forEach((caseItem) => {

        const user =
            caseItem.user ||
            caseItem.complainant;


        if (!user) {
            return;
        }


        const userId =
            user._id ||
            user.id;


        if (!userId) {
            return;
        }


        if (!clientsMap.has(userId)) {

            clientsMap.set(
                userId,
                {
                    ...user,
                    cases: []
                }
            );

        }


        clientsMap
            .get(userId)
            .cases
            .push(caseItem);

    });


    const clients =
        Array.from(
            clientsMap.values()
        );


    // =================================================
    // FILTER CLIENTS
    // =================================================

    const filteredClients =
        clients.filter((client) => {

            const name =
                client.name ||
                client.fullName ||
                "";

            const email =
                client.email ||
                "";

            const phone =
                client.phone ||
                client.mobile ||
                "";


            const search =
                searchTerm
                    .toLowerCase()
                    .trim();


            return (

                name
                    .toLowerCase()
                    .includes(search)

                ||

                email
                    .toLowerCase()
                    .includes(search)

                ||

                phone
                    .toLowerCase()
                    .includes(search)

            );

        });


    // =================================================
    // GET CLIENT NAME
    // =================================================

    const getClientName = (client) => {

        return (
            client.name ||
            client.fullName ||
            "Unknown Client"
        );

    };


    // =================================================
    // GET INITIAL
    // =================================================

    const getInitial = (client) => {

        const name =
            getClientName(client);

        return name
            .charAt(0)
            .toUpperCase();

    };


    // =================================================
    // MAIN UI
    // =================================================

    return (

        <div className="min-h-screen bg-[#080808] text-white">

            <div className="max-w-7xl mx-auto">


                {/* ===================================== */}
                {/* HEADER */}
                {/* ===================================== */}

                <div className="flex flex-col lg:flex-row lg:items-center lg:justify-between gap-5 mb-8">


                    <div>

                        <div className="flex items-center gap-2 mb-2">

                            <UserCircle
                                size={18}
                                className="text-red-500"
                            />

                            <span className="text-xs uppercase tracking-[0.2em] text-red-500 font-medium">
                                Lawyer Portal
                            </span>

                        </div>


                        <h1 className="text-2xl md:text-3xl font-bold">
                            Clients
                        </h1>


                        <p className="text-sm text-gray-500 mt-2">
                            View and manage clients associated with your legal cases.
                        </p>

                    </div>


                    {/* CLIENT COUNT */}

                    <div className="px-4 py-3 rounded-xl bg-[#111111] border border-white/10">

                        <p className="text-xs text-gray-500">
                            Total Clients
                        </p>

                        <p className="text-xl font-bold text-white mt-1">
                            {clients.length}
                        </p>

                    </div>

                </div>


                {/* ===================================== */}
                {/* ERROR */}
                {/* ===================================== */}

                {error && (

                    <div className="mb-6 p-4 rounded-2xl bg-red-500/10 border border-red-500/20 flex items-start gap-3">

                        <AlertCircle
                            size={20}
                            className="text-red-500 shrink-0"
                        />

                        <div>

                            <p className="text-sm font-medium text-red-400">
                                Unable to load clients
                            </p>

                            <p className="text-xs text-gray-500 mt-1">
                                {error}
                            </p>

                        </div>

                    </div>

                )}


                {/* ===================================== */}
                {/* SEARCH */}
                {/* ===================================== */}

                <div className="mb-6">

                    <div className="relative max-w-md">

                        <Search
                            size={18}
                            className="absolute left-4 top-1/2 -translate-y-1/2 text-gray-600"
                        />

                        <input
                            type="text"
                            value={searchTerm}
                            onChange={(event) =>
                                setSearchTerm(
                                    event.target.value
                                )
                            }
                            placeholder="Search client by name, email or phone..."
                            className="w-full pl-11 pr-4 py-3 rounded-xl bg-[#111111] border border-white/10 text-sm text-white placeholder:text-gray-600 outline-none focus:border-red-500/40 transition"
                        />

                    </div>

                </div>


                {/* ===================================== */}
                {/* LOADING */}
                {/* ===================================== */}

                {loading ? (

                    <div className="min-h-[350px] flex items-center justify-center">

                        <div className="text-center">

                            <Loader2
                                size={32}
                                className="mx-auto text-red-500 animate-spin"
                            />

                            <p className="text-sm text-gray-500 mt-3">
                                Loading clients...
                            </p>

                        </div>

                    </div>

                ) : filteredClients.length === 0 ? (

                    /* ================================= */
                    /* EMPTY STATE */
                    /* ================================= */

                    <div className="bg-[#111111] border border-white/10 rounded-2xl py-16 text-center">

                        <div className="w-14 h-14 mx-auto rounded-2xl bg-white/[0.04] border border-white/10 flex items-center justify-center">

                            <UsersIcon />

                        </div>


                        <h3 className="text-base font-semibold text-white mt-5">

                            {searchTerm
                                ? "No clients found"
                                : "No clients yet"}

                        </h3>


                        <p className="text-xs text-gray-500 mt-2 px-4">

                            {searchTerm
                                ? "Try searching with a different name, email or phone number."
                                : "Clients will appear here when legal cases are assigned to you."}

                        </p>

                    </div>

                ) : (

                    /* ================================= */
                    /* CLIENT GRID */
                    /* ================================= */

                    <div className="grid grid-cols-1 md:grid-cols-2 xl:grid-cols-3 gap-5">

                        {filteredClients.map(
                            (client) => {

                                const clientName =
                                    getClientName(
                                        client
                                    );


                                return (

                                    <div
                                        key={
                                            client._id ||
                                            client.id
                                        }
                                        className="bg-[#111111] border border-white/10 rounded-2xl p-5 hover:border-red-500/30 transition-all duration-300"
                                    >


                                        {/* ============================= */}
                                        {/* CLIENT HEADER */}
                                        {/* ============================= */}

                                        <div className="flex items-center gap-3">


                                            {/* AVATAR */}

                                            <div className="w-12 h-12 rounded-xl bg-red-500/10 border border-red-500/20 flex items-center justify-center">

                                                <span className="text-lg font-bold text-red-500">
                                                    {getInitial(
                                                        client
                                                    )}
                                                </span>

                                            </div>


                                            {/* NAME */}

                                            <div className="min-w-0">

                                                <h3 className="text-sm font-semibold text-white truncate">

                                                    {clientName}

                                                </h3>


                                                <p className="text-xs text-gray-600 mt-1">
                                                    Client
                                                </p>

                                            </div>

                                        </div>


                                        {/* ============================= */}
                                        {/* CONTACT */}
                                        {/* ============================= */}

                                        <div className="mt-5 space-y-3">


                                            {client.email && (

                                                <div className="flex items-center gap-3">

                                                    <Mail
                                                        size={15}
                                                        className="text-gray-600 shrink-0"
                                                    />

                                                    <span className="text-xs text-gray-400 truncate">
                                                        {client.email}
                                                    </span>

                                                </div>

                                            )}


                                            {(client.phone ||
                                                client.mobile) && (

                                                <div className="flex items-center gap-3">

                                                    <Phone
                                                        size={15}
                                                        className="text-gray-600 shrink-0"
                                                    />

                                                    <span className="text-xs text-gray-400">
                                                        {client.phone ||
                                                            client.mobile}
                                                    </span>

                                                </div>

                                            )}

                                        </div>


                                        {/* ============================= */}
                                        {/* CASE COUNT */}
                                        {/* ============================= */}

                                        <div className="mt-5 pt-4 border-t border-white/[0.06] flex items-center justify-between">


                                            <div className="flex items-center gap-2">

                                                <BriefcaseBusiness
                                                    size={15}
                                                    className="text-red-500"
                                                />

                                                <span className="text-xs text-gray-400">
                                                    Legal Cases
                                                </span>

                                            </div>


                                            <span className="text-sm font-semibold text-white">
                                                {
                                                    client
                                                        .cases
                                                        .length
                                                }
                                            </span>

                                        </div>


                                        {/* ============================= */}
                                        {/* VIEW CASES */}
                                        {/* ============================= */}

                                        <button
                                            type="button"
                                            onClick={() => {

                                                const firstCase =
                                                    client
                                                        .cases[0];

                                                if (
                                                    firstCase?._id
                                                ) {

                                                    navigate(
                                                        `/lawyer-dashboard/cases/${firstCase._id}`
                                                    );

                                                }

                                            }}
                                            className="w-full mt-4 py-2.5 rounded-xl bg-white/[0.04] border border-white/10 text-xs text-gray-300 hover:bg-red-500/10 hover:border-red-500/30 hover:text-red-400 transition-all duration-300"
                                        >

                                            View Client Cases →

                                        </button>

                                    </div>

                                );

                            }
                        )}

                    </div>

                )}

            </div>

        </div>

    );

};


// =====================================================
// EMPTY STATE ICON
// =====================================================

const UsersIcon = () => {

    return (

        <UserCircle
            size={28}
            className="text-gray-600"
        />

    );

};


export default LawyerClients;