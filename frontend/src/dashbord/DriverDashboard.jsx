import React, { useState, useEffect } from "react";
import "./DriverDashboard.css";
import DriverAuth from "./DriverAuth";

const API_URL = "http://localhost:5000";

const money = (value) => Number(value || 0).toFixed(2);

async function request(path, method = "GET", body) {
    const res = await fetch(API_URL + path, {
        method,
                headers: {
            "Content-Type": "application/json",
            Authorization: `Bearer ${sessionStorage.getItem("driverToken")}`
        },
        body: body ? JSON.stringify(body) : undefined
    });
        if (res.status === 401) {
        sessionStorage.clear();
        window.location.reload();
    }
    const data = await res.json();

    if (!res.ok) throw new Error(data.message);
    return data;
}

const DriverDashboard = () => {
   
       const [driver, setDriver] = useState(() =>
        sessionStorage.getItem("driverToken")
            ? JSON.parse(sessionStorage.getItem("driver"))
            : null
    );
    const [isLive, setIsLive] = useState(false);
    const [requests, setRequests] = useState([]);
    const [activeTrip, setActiveTrip] = useState(null);
    const [busyOffer, setBusyOffer] = useState(null);
    const [completing, setCompleting] = useState(false);

    const driverId = driver ? String(driver.id) : "";
    const status = driver?.status || "OFFLINE";

    const updateStatus = (id, newStatus) => {
        setDriver((d) =>
            d && String(d.id) === String(id) ? { ...d, status: newStatus } : d
        );
    };

    const logout = () => {
             sessionStorage.removeItem("driverToken");
        setDriver(null);
    };

    const loadRequests = async (id) => {
        try {
            const data = await request(`/drivers/${id}/new-trips`);
            setRequests(data.trips);
        } catch (err) {
            console.log(err);
        }
    };

    const loadActiveTrip = async (id) => {
        try {
            const data = await request(`/drivers/${id}/active-trip`);
            setActiveTrip(data.trip);
        } catch (err) {
            console.log(err);
        }
    };

    useEffect(() => {
        if (driver) sessionStorage.setItem("driver", JSON.stringify(driver));
    }, [driver]);


    useEffect(() => {
        if (!driverId) return;

        request("/drivers")
            .then((data) => {
                const latest = data.drivers.find((d) => String(d.id) === driverId);
                if (latest) setDriver((current) => (current ? latest : null));
            })
            .catch((err) => console.log(err));
    }, [driverId]);

     useEffect(() => {
        setRequests([]);
        setActiveTrip(null);
        setIsLive(false);

        if (!driverId) return;

        let socket;
        let retryTimer;
        let stopped = false;

        const connect = () => {
            socket = new WebSocket("ws://localhost:5000");

            socket.onopen = () => {
                setIsLive(true);
               socket.send(JSON.stringify({ type: "driverLogin", token: sessionStorage.getItem("driverToken") }));
               
                loadRequests(driverId);
                loadActiveTrip(driverId);
            };

            socket.onmessage = (event) => {
                const data = JSON.parse(event.data);
                console.log("Message from server:", data);

                if (data.type === "newTrip") {
                    setRequests((list) => {
                        const exists = list.some((t) => t.offer_id === data.trip.offer_id);
                        return exists ? list : [...list, data.trip];
                    });
                }

                if (data.type === "tripTaken") {
                    setRequests((list) => list.filter((t) => t.trip_id !== data.tripId));
                }
            };

            socket.onclose = () => {
                setIsLive(false);
                if (!stopped) retryTimer = setTimeout(connect, 2000);
            };
        };

        loadRequests(driverId);
        loadActiveTrip(driverId);
        connect();

        return () => {
            stopped = true;
            clearTimeout(retryTimer);
            socket.close();
        };
    }, [driverId]);

    const toggleStatus = async () => {
        const newStatus = status === "AVAILABLE" ? "OFFLINE" : "AVAILABLE";

        try {
            await request(`/drivers/${driverId}/status`, "PATCH", { status: newStatus });
            updateStatus(driverId, newStatus);
            setRequests([]);

            if (newStatus === "AVAILABLE") loadRequests(driverId);
        } catch (err) {
            alert(err.message);
        }
    };

    const respond = async (offerId, answer) => {
        setBusyOffer(offerId);

        try {
            const data = await request(`/offers/${offerId}/respond`, "PATCH", { status: answer });

            if (answer === "ACCEPTED") {
                updateStatus(driverId, "BUSY");
                setRequests([]);
                await loadActiveTrip(driverId);
            } else {
                setRequests((list) => list.filter((t) => t.offer_id !== offerId));
            }

            alert(data.message);
        } catch (err) {
            alert(err.message);
        } finally {
            setBusyOffer(null);
        }
    };

    const completeTrip = async () => {
        setCompleting(true);

        try {
            const data = await request(`/trips/${activeTrip.id}/complete`, "PATCH");

            setActiveTrip(null);
            updateStatus(data.driverId, "AVAILABLE");
            await loadRequests(driverId);
            alert(data.message);
        } catch (err) {
            alert(err.message);
        } finally {
            setCompleting(false);
        }
    };

    
    if (!driver) return <DriverAuth onLogin={setDriver} />;

    return (
        <div className="dashboard">
            <header className="header">
                <div>
                    <h1>Driver Portal</h1>
                    <p>Manage your trips easily</p>
                </div>

                <span className={isLive ? "live" : "disconnected"}>
                    <span className="live-dot"></span>
                    {isLive ? "LIVE" : "DISCONNECTED"}
                </span>
            </header>

            <main className="container">
                <section className="profile-card">
                    <div>
                        <h2>Welcome, {driver.name}!</h2>
                        <p>Ready for your next trip?</p>
                    </div>

                    <div className="availability-area">
                        <div className={`status ${status.toLowerCase()}`}>
                            <span className="status-dot"></span>
                            {status}
                        </div>

                        {status !== "BUSY" && (
                            <button
                                className={status === "AVAILABLE" ? "go-offline-btn" : "go-online-btn"}
                                onClick={toggleStatus}
                            >
                                {status === "AVAILABLE" ? "GO OFFLINE" : "GO ONLINE"}
                            </button>
                        )}
                    </div>
                </section>

                <section className="drivers-card">
                    <h2>My Account</h2>

                    <div className="driver-details">
                        <p>Name: <strong>{driver.name}</strong></p>
                        <p>Email: <strong>{driver.email}</strong></p>
                        <p>Driver ID: <strong>{driver.id}</strong></p>
                    </div>

                    <button className="go-offline-btn" onClick={logout}>Logout</button>
                </section>

                {activeTrip && (
                    <section className="trip-requests">
                        <h2>Active Trip</h2>

                        <div className="trip-card">
                            <h3>{activeTrip.trip_code}</h3>
                            <p><strong>Status:</strong> {activeTrip.status}</p>
                            <p><strong>Passenger:</strong> {activeTrip.passenger_name}</p>
                            <p><strong>Pickup:</strong> {activeTrip.pickup_location}</p>
                            <p><strong>Destination:</strong> {activeTrip.destination}</p>
                            <p><strong>Distance:</strong> {activeTrip.distance_km} km</p>
                            <p><strong>Final Fare:</strong> ₹{activeTrip.final_fare}</p>

                            <div className="trip-actions">
                                <button className="accept-btn" onClick={completeTrip} disabled={completing}>
                                    {completing ? "Completing..." : "Complete Trip"}
                                </button>
                            </div>
                        </div>
                    </section>
                )}

                <section className="trip-requests">
                    <h2>New Trip Requests</h2>

                    {requests.length === 0 && <p>No new trip requests</p>}

                    {requests.map((trip) => (
                        <div className="trip-card" key={trip.offer_id}>
                            <h3>{trip.trip_code}</h3>
                            <p><strong>Pickup:</strong> {trip.pickup_location}</p>
                            <p><strong>Destination:</strong> {trip.destination}</p>
                            <p><strong>Passenger:</strong> {trip.passenger_name || trip.passenger_id}</p>

                            <div className="distance-info">
                                <p><strong>Distance:</strong> {trip.distance_km ?? "N/A"} km</p>
                            </div>

                            <div className="fare-details">
                                <h4>Fare Breakdown</h4>

                                {[
                                    ["Base Fare", trip.base_fare],
                                    ["Per KM Rate", trip.per_km_rate],
                                    ["Total Fare", trip.total_fare],
                                    ["GST (5%)", trip.gst_amount]
                                ].map(([label, value]) => (
                                    <div className="fare-row" key={label}>
                                        <span>{label}</span>
                                        <span>₹{money(value)}</span>
                                    </div>
                                ))}

                                <div className="fare-total">
                                    <span>Final Amount</span>
                                    <strong>₹{money(trip.final_fare)}</strong>
                                </div>
                            </div>

                            <div className="trip-actions">
                                <button
                                    className="accept-btn"
                                    disabled={busyOffer !== null}
                                    onClick={() => respond(trip.offer_id, "ACCEPTED")}
                                >
                                    {busyOffer === trip.offer_id ? "Processing..." : "Accept"}
                                </button>

                                <button
                                    className="reject-btn"
                                    disabled={busyOffer !== null}
                                    onClick={() => respond(trip.offer_id, "REJECTED")}
                                >
                                    Reject
                                </button>
                            </div>
                        </div>
                    ))}
                </section>
            </main>
        </div>
    );
};

export default DriverDashboard;