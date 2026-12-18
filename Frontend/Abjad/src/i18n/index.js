import i18n from "i18next";
import { initReactI18next } from "react-i18next";

// English translations
import enCommon from "../locales/en/common.json";
import enNavigation from "../locales/en/navigation.json";
import enValidation from "../locales/en/validation.json";
import enDashboard from "../locales/en/dashboard.json";
import enAdminDashboard from "../locales/en/adminDashboard.json";
import enPublic from "../features/public/locales/en.json";

// Arabic translations
import arCommon from "../locales/ar/common.json";
import arNavigation from "../locales/ar/navigation.json";
import arValidation from "../locales/ar/validation.json";
import arDashboard from "../locales/ar/dashboard.json";
import arAdminDashboard from "../locales/ar/adminDashboard.json";
import arPublic from "../features/public/locales/ar.json";

const root = document.documentElement;

// Update language and page direction
i18n.on("languageChanged", (language) => {

    root.lang = language;
    root.dir = i18n.dir(language);

    try {
        localStorage.setItem("abjad-language", language);
    } catch {
        // Keep the language for the current session
    }

});

// Initialize translations
i18n.use(initReactI18next).init({

    resources: {

        en: {
            common: enCommon,
            navigation: enNavigation,
            validation: enValidation,
            dashboard: enDashboard,
            adminDashboard: enAdminDashboard,
            public: enPublic,
        },

        ar: {
            common: arCommon,
            navigation: arNavigation,
            validation: arValidation,
            dashboard: arDashboard,
            adminDashboard: arAdminDashboard,
            public: arPublic,
        },

    },

    supportedLngs: ["en", "ar"],

    lng: root.lang,

    fallbackLng: "en",

    defaultNS: "common",

    interpolation: {
        escapeValue: false,
    },

});

export default i18n;
