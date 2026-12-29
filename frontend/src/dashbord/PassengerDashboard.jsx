import React, { useState, useEffect, useCallback } from "react";
import "./PassengerDashboard.css";

const API_URL = "http://localhost:5000";
const emptyForm = { name: "", email: "", phone: "", password: "" };

const formatCurrency = (amount) => `₹${Number(amount || 0).toFixed(2)}`;

const authFetch = (path, options = {}) =>
    fetch(API_URL + path, {
        ...options,
        headers: {
            "Content-Type": "application/json",
            Authorization: `Bearer ${localStorage.getItem("passengerToken")}`
        }
    }).then((res) => {
    
        if (res.status === 401) {
            localStorage.removeItem("passengerToken");
            window.location.reload();
        }
        return res;
    });
const PassengerDashboard = () => {

    const [passenger, setPassenger] = useState(() =>
        localStorage.getItem("passengerToken")
            ? JSON.parse(localStorage.getItem("passenger"))
            : null
    );
    const [isLogin, setIsLogin] = useState(true);
    const [registerData, setRegisterData] = useState(emptyForm);
    const [pickup, setPickup] = useState("");
    const [destination, setDestination] = useState("");
    const [trip, setTrip] = useState(() => JSON.parse(localStorage.getItem("trip")));
    const [loading, setLoading] = useState(false);
    const [error, setError] = useState("");
    const [success, setSuccess] = useState("");
    const [history, setHistory] = useState([]);
    const [historyLoading, setHistoryLoading] = useState(false);
    const [historyError, setHistoryError] = useState("");

    useEffect(() => {
        if (trip) localStorage.setItem("trip", JSON.stringify(trip));
        else localStorage.removeItem("trip");
    }, [trip]);

    const loadHistory = useCallback(async () => {
        if (!passenger?.id) return;

        setHistoryLoading(true);
        setHistoryError("");

        try {
            const res = await authFetch(`/passengers/${passenger.id}/trips/completed`);
            if (!res.ok) throw new Error("Could not load trip history");

            const data = await res.json();
            setHistory(data.trips);
        } catch (err) {
            setHistoryError(err.message);
        } finally {
            setHistoryLoading(false);
        }
    }, [passenger?.id]);

    useEffect(() => {
        loadHistory();
    }, [loadHistory]);

    // live trip status from the server
    useEffect(() => {
        if (!passenger?.id) return;

        const socket = new WebSocket("ws://localhost:5000");

        socket.onopen = async () => {
           socket.send(JSON.stringify({ type: "passengerLogin", token: localStorage.getItem("passengerToken") }));

           
            const saved = JSON.parse(localStorage.getItem("trip"));
            if (!saved) return;

            try {
                const res = await authFetch(`/trips/${saved.id}`);
                if (res.ok) setTrip((await res.json()).trip);
            } catch (err) {
                console.log(err);
            }
        };

        socket.onmessage = (event) => {
            const data = JSON.parse(event.data);
            if (data.type !== "tripStatus") return;

            setTrip((current) =>
                current && Number(current.id) === data.tripId
                    ? { ...current, status: data.status }
                    : current
            );

            if (data.status === "COMPLETED") loadHistory();
        };

        return () => socket.close();
    }, [passenger?.id, loadHistory]);

    const handleRegisterChange = (e) => {
        setRegisterData({ ...registerData, [e.target.name]: e.target.value });
    };

    // used for both login and register
    const handleRegister = async (e) => {
        e.preventDefault();
        setLoading(true);
        setError("");
        setSuccess("");

        try {
            const res = await fetch(`${API_URL}/passengers${isLogin ? "/login" : ""}`, {
                method: "POST",
                headers: { "Content-Type": "application/json" },
                body: JSON.stringify(registerData)
            });
            const data = await res.json();

            if (!res.ok) throw new Error(data.message || "Something went wrong");

            localStorage.setItem("passengerToken", data.token);
            localStorage.setItem("passenger", JSON.stringify(data.passenger));
            setPassenger(data.passenger);
            setRegisterData(emptyForm);
            setSuccess(`Welcome, ${data.passenger.name}!`);
        } catch (err) {
            setError(err.message);
        } finally {
            setLoading(false);
        }
    };

    const handleBookTrip = async (e) => {
        e.preventDefault();

        if (pickup.trim().toLowerCase() === destination.trim().toLowerCase()) {
            setError("Pickup and destination cannot be the same.");
            return;
        }

        setLoading(true);
        setError("");
        setSuccess("");
        setTrip(null);

        try {
            const res = await authFetch("/trips", {
                method: "POST",
                body: JSON.stringify({
                    trip_code: `TRIP-${Date.now()}`,
                    pickup: pickup.trim(),
                    destination: destination.trim(),
                    passenger_id: passenger.id
                })
            });
            const data = await res.json();

            if (!res.ok) throw new Error(data.message || "Trip booking failed");

            setTrip(data.trip);
            setSuccess("Your trip has been booked successfully!");
            setPickup("");
            setDestination("");
        } catch (err) {
            setError(err.message);
        } finally {
            setLoading(false);
        }
    };

    const handleLogout = () => {
        localStorage.removeItem("passenger");
        localStorage.removeItem("passengerToken");
        setPassenger(null);
        setTrip(null);
        setHistory([]);
        setHistoryError("");
        setError("");
        setSuccess("");
    };

    return (
        <div className="passenger-page">
            <header className="passenger-header">
                <div>
                    <h1>passenger<span>portal</span></h1>
                    <p>Your journey, made simple.</p>
                </div>

                {passenger && (
                    <button className="logout-btn" onClick={handleLogout}>Logout</button>
                )}
            </header>

            <main className="passenger-container">
                {error && <div className="message error-message">{error}</div>}
                {success && <div className="message success-message">{success}</div>}

                {!passenger ? (
                    <section className="passenger-card">
                        <h2>{isLogin ? "Passenger Login" : "Passenger Registration"}</h2>
                        <p className="section-description">
                            {isLogin ? "Login to book a trip." : "Create your passenger account."}
                        </p>

                        <form onSubmit={handleRegister}>
                            {!isLogin && (
                                <>
                                    <label>Full Name</label>
                                    <input type="text" name="name" placeholder="Enter your name"
                                        value={registerData.name} onChange={handleRegisterChange} required />

                                    <label>Phone Number</label>
                                    <input type="tel" name="phone" placeholder="Enter your phone number"
                                        value={registerData.phone} onChange={handleRegisterChange} required />
                                </>
                            )}

                            <label>Email Address</label>
                            <input type="email" name="email" placeholder="Enter your email"
                                value={registerData.email} onChange={handleRegisterChange} required />

                            <label>Password</label>
                            <input type="password" name="password" placeholder="Enter your password"
                                value={registerData.password} onChange={handleRegisterChange} required />

                            <button type="submit" className="primary-btn" disabled={loading}>
                                {loading ? "Please wait..." : isLogin ? "Login" : "Register"}
                            </button>
                        </form>

                        <button type="button" className="refresh-btn" style={{ marginTop: 16 }}
                            onClick={() => { setIsLogin(!isLogin); setError(""); }}>
                            {isLogin ? "New passenger? Register" : "Have an account? Login"}
                        </button>
                    </section>
                ) : (
                    <>
                        <section className="welcome-card">
                            <h2>Welcome, {passenger.name}!</h2>
                            <p>Passenger ID: {passenger.id}</p>
                            <p>Email: {passenger.email}</p>
                            <p>Phone: {passenger.phone}</p>
                        </section>

                        <section className="passenger-card">
                            <h2>Book Your Trip</h2>
                            <p className="section-description">Enter your pickup and destination.</p>

                            <form onSubmit={handleBookTrip}>
                                <label>Pickup Location</label>
                                <input type="text" placeholder="Example: Coimbatore"
                                    value={pickup} onChange={(e) => setPickup(e.target.value)} required />

                                <label>Destination</label>
                                <input type="text" placeholder="Example: Chennai"
                                    value={destination} onChange={(e) => setDestination(e.target.value)} required />

                                <button type="submit" className="primary-btn" disabled={loading}>
                                    {loading ? "Booking..." : "Book My Trip"}
                                </button>
                            </form>
                        </section>

                        {trip && (
                            <section className="passenger-card trip-result">
                                <div className="trip-result-header">
                                    <h2>Trip Details</h2>
                                    <span className="trip-status">{trip.status}</span>
                                </div>

                                <h3>{trip.trip_code}</h3>

                                <div className="trip-route">
                                    <div>
                                        <span>Pickup</span>
                                        <strong>{trip.pickup_location}</strong>
                                    </div>
                                    <div>
                                        <span>Destination</span>
                                        <strong>{trip.destination}</strong>
                                    </div>
                                </div>

                                <div className="trip-distance">Distance: {trip.distance_km} km</div>

                                <div className="passenger-fare">
                                    <h3>Fare Breakdown</h3>

                                    {[
                                        ["Base Fare", trip.base_fare],
                                        ["Per KM Rate", trip.per_km_rate],
                                        ["Total Fare", trip.total_fare],
                                        ["GST (5%)", trip.gst_amount]
                                    ].map(([label, value]) => (
                                        <div className="fare-line" key={label}>
                                            <span>{label}</span>
                                            <span>{formatCurrency(value)}</span>
                                        </div>
                                    ))}

                                    <div className="fare-final">
                                        <strong>Final Amount</strong>
                                        <strong>{formatCurrency(trip.final_fare)}</strong>
                                    </div>
                                </div>
                            </section>
                        )}

                        <section className="passenger-card">
                            <div className="history-header">
                                <h2>Completed Trips</h2>
                                <button type="button" className="refresh-btn"
                                    onClick={loadHistory} disabled={historyLoading}>
                                    {historyLoading ? "Loading..." : "Refresh"}
                                </button>
                            </div>

                            {historyError && (
                                <div className="message error-message">{historyError}</div>
                            )}

                            {!historyLoading && !historyError && history.length === 0 && (
                                <p className="section-description">No completed trips yet.</p>
                            )}

                            <ul className="history-list">
                                {history.map((item) => (
                                    <li key={item.id} className="history-item">
                                        <div className="fare-line">
                                            <strong>{item.pickup_location} to {item.destination}</strong>
                                            <strong>{formatCurrency(item.final_fare)}</strong>
                                        </div>
                                        <div className="history-meta">
                                            {item.trip_code}, booked on{" "}
                                            {new Date(item.created_at).toLocaleDateString("en-IN")}
                                        </div>
                                        <div className="history-meta">
                                            Driver: {item.driver_name || "Not available"},
                                            distance: {item.distance_km} km,
                                            GST: {formatCurrency(item.gst_amount)}
                                        </div>
                                    </li>
                                ))}
                            </ul>
                        </section>
                    </>
                )}
            </main>

            <footer className="passenger-footer">
                <p>Passenger Portal</p>
            </footer>
        </div>
    );
};

export default PassengerDashboard;