import i18n from "i18next";
import { initReactI18next } from "react-i18next";

// English translations
import enCommon from "../locales/en/common.json";
import enNavigation from "../locales/en/navigation.json";
import enValidation from "../locales/en/validation.json";
import enDashboard from "../locales/en/dashboard.json";
import enInstructorAuth from "../locales/en/instructorAuth.json";
import enCategories from "../locales/en/categories.json";
import enCourses from "../locales/en/courses.json";
import enManagement from "../locales/en/management.json";
import enLessons from "../locales/en/lessons.json";
import enExercises from "../locales/en/exercises.json";
import enPublic from "../features/public/locales/en.json";

// Arabic translations
import arCommon from "../locales/ar/common.json";
import arNavigation from "../locales/ar/navigation.json";
import arValidation from "../locales/ar/validation.json";
import arDashboard from "../locales/ar/dashboard.json";
import arInstructorAuth from "../locales/ar/instructorAuth.json";
import arCategories from "../locales/ar/categories.json";
import arCourses from "../locales/ar/courses.json";
import arManagement from "../locales/ar/management.json";
import arLessons from "../locales/ar/lessons.json";
import arExercises from "../locales/ar/exercises.json";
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
            instructorAuth: enInstructorAuth,
            categories: enCategories,
            courses: enCourses,
            management: enManagement,
            public: enPublic,
            lessons: enLessons,
            exercises: enExercises,
        },

        ar: {
            common: arCommon,
            navigation: arNavigation,
            validation: arValidation,
            dashboard: arDashboard,
            instructorAuth: arInstructorAuth,
            categories: arCategories,
            courses: arCourses,
            management: arManagement,
            public: arPublic,
            lessons: arLessons,
            exercises: arExercises,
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
