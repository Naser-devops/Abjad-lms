import i18n from "i18next";
import { initReactI18next } from "react-i18next";

// English translations
import enCommon from "../locales/en/common.json";
import enNavigation from "../locales/en/navigation.json";
import enValidation from "../locales/en/validation.json";
import enDashboard from "../locales/en/dashboard.json";
import enPublic from "../features/public/locales/en.json";
import enAuth from "../features/auth/locales/en.json";

// Arabic translations
import arCommon from "../locales/ar/common.json";
import arNavigation from "../locales/ar/navigation.json";
import arValidation from "../locales/ar/validation.json";
import arDashboard from "../locales/ar/dashboard.json";
import arPublic from "../features/public/locales/ar.json";
import arAuth from "../features/auth/locales/ar.json";
import arPlacement from "../features/student/placement/locales/ar.json";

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
            public: enPublic,
            auth: enAuth,
        },

        ar: {
            common: arCommon,
            navigation: arNavigation,
            validation: arValidation,
            dashboard: arDashboard,
            public: arPublic,
            auth: arAuth,
            placement: arPlacement,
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
