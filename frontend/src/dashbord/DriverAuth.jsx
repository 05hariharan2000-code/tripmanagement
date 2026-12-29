import React, { useState } from "react";
import "./DriverDashboard.css";

const API_URL = "http://localhost:5000";

const DriverAuth = ({ onLogin }) => {
    const [isLogin, setIsLogin] = useState(true);
    const [form, setForm] = useState({ name: "", email: "", password: "" });
    const [error, setError] = useState("");

    const handleChange = (e) => {
        setForm({ ...form, [e.target.name]: e.target.value });
    };

    const handleSubmit = async (e) => {
        e.preventDefault();
        setError("");

        const path = isLogin ? "/drivers/login" : "/drivers/register";

        try {
            const res = await fetch(API_URL + path, {
                method: "POST",
                headers: { "Content-Type": "application/json" },
                body: JSON.stringify(form)
            });
            const data = await res.json();

            if (!res.ok) {
                setError(data.message);
                return;
            }

            if (data.token) sessionStorage.setItem("driverToken", data.token);
onLogin(data.driver);
        } catch (err) {
            setError("Cannot connect to server");
        }
    };

    return (
        <div className="dashboard">
            <main className="container">
                <section className="drivers-card">
                    <h2>{isLogin ? "Driver Login" : "Driver Register"}</h2>
                    {error && <p className="auth-error">{error}</p>}

                    <form className="auth-form" onSubmit={handleSubmit}>
                        {!isLogin && (
                            <input name="name" placeholder="Name" value={form.name}
                                onChange={handleChange} required />
                        )}
                        <input type="email" name="email" placeholder="Email" value={form.email}
                            onChange={handleChange} required />
                        <input type="password" name="password" placeholder="Password" value={form.password}
                            onChange={handleChange} required />

                        <button type="submit" className="go-online-btn">
                            {isLogin ? "Login" : "Register"}
                        </button>
                    </form>

                    <button type="button" className="auth-switch"
                        onClick={() => { setIsLogin(!isLogin); setError(""); }}>
                        {isLogin ? "New driver? Register" : "Have an account? Login"}
                    </button>
                </section>
            </main>
        </div>
    );
};

export default DriverAuth;