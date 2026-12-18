import { StrictMode } from "react";
import { createRoot } from "react-dom/client";

// Redux
import { Provider } from "react-redux";
import { store } from "./app/store";

// Global Styles
import "./index.css";

// Localization
import "./i18n";

// Main App
import App from "./App.jsx";

createRoot(document.getElementById("root")).render(

    <StrictMode>

        <Provider store={store}>

            <App />

        </Provider>

    </StrictMode>

);
