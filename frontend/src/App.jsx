
import React, { useState } from "react";

import DriverDashboard from "./dashbord/DriverDashboard";
import PassengerDashboard from "./dashbord/PassengerDashboard";

const App = () => {
    const [portal, setPortal] = useState("driver");

    return (
        <div>
            <nav style={{ padding: "15px", display: "flex", gap: "10px" }}>
                <button onClick={() => setPortal("driver")}>
                    Driver Portal
                </button>

                <button onClick={() => setPortal("passenger")}>
                    Passenger Portal
                </button>
            </nav>

            {portal === "driver" ? (
                <DriverDashboard />
            ) : (
                <PassengerDashboard />
            )}
        </div>
    );
};

export default App;
