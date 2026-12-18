import { useForm } from "react-hook-form";
import { useTranslation } from "react-i18next";
import { Link, useNavigate } from "react-router-dom";
import { ArrowRight } from "lucide-react";
import toast from "react-hot-toast";

// Shared Components
import Input from "../../../../components/forms/Input";
import Button from "../../../../components/common/Button";
import ErrorMessage from "../../../../components/feedback/ErrorMessage";

// Instructor Authentication API
import {
    registerInstructor,
    loginWithGoogle,
} from "../instructorAuthApi";

function RegisterPage() {

    const { t } = useTranslation("instructorAuth");

    const navigate = useNavigate();

    // Initialize React Hook Form
    const {
        register,
        handleSubmit,
        getValues,
        setError,
        formState: { errors, isSubmitting },
    } = useForm();

    // Submit instructor registration
    async function onSubmit(data) {

        try {

            // Create instructor account
            await registerInstructor(data);

            // Display success notification
            toast.success(t("registerSuccess"));

            // Redirect to login page
            navigate("/instructor/login", {
                replace: true,
            });

        } catch (error) {

            const status = error.response?.status;

            // Handle Laravel validation errors
            if (status === 422 && error.response.data.errors) {

                const validationErrors = error.response.data.errors;

                Object.entries(validationErrors).forEach(

                    ([field, messages]) => {

                        setError(field, {
                            type: "server",
                            message: messages[0],
                        });

                    }

                );

                return;

            }

            // Handle other server errors
            let message = t("registerError");

            if (status === 419) {

                message = t("sessionExpired");

            } else if (status === 429) {

                message = t("tooManyAttempts");

            }

            setError("root", {

                message: message,

            });

        }

    }

    return (

        <div className="space-y-6">

            {/* Register Header */}
            <div className="space-y-2 text-center">

                <h1 className="text-3xl font-bold">

                    {t("registerTitle")}

                </h1>

                <p className="text-sm text-muted">

                    {t("registerDescription")}

                </p>

            </div>

            {/* Register Form */}
            <form
                noValidate
                onSubmit={handleSubmit(onSubmit)}
                className="space-y-4"
            >

                {/* Full Name */}
                <Input

                    label={t("fullName")}

                    type="text"

                    autoComplete="name"

                    disabled={isSubmitting}

                    error={errors.name}

                    {...register("name", {

                        required: t("required"),

                        maxLength: {
                            value: 100,
                            message: t("nameLength"),
                        },

                    })}

                />

                {/* Email Address */}
                <Input

                    label={t("email")}

                    type="email"

                    autoComplete="email"

                    disabled={isSubmitting}

                    error={errors.email}

                    {...register("email", {

                        required: t("required"),

                        pattern: {
                            value: /^[^\s@]+@[^\s@]+\.[^\s@]+$/,
                            message: t("invalidEmail"),
                        },

                    })}

                />

                {/* Password */}
                <Input

                    label={t("password")}

                    type="password"

                    autoComplete="new-password"

                    disabled={isSubmitting}

                    error={errors.password}

                    {...register("password", {

                        required: t("required"),

                        minLength: {
                            value: 8,
                            message: t("passwordLength"),
                        },

                    })}

                />

                {/* Confirm Password */}
                <Input

                    label={t("confirmPassword")}

                    type="password"

                    autoComplete="new-password"

                    disabled={isSubmitting}

                    error={errors.password_confirmation}

                    {...register("password_confirmation", {

                        required: t("required"),

                        validate: (value) =>
                            value === getValues("password")
                            || t("passwordMismatch"),

                    })}

                />

                {/* General Server Error */}
                {errors.root && (

                    <ErrorMessage>

                        {errors.root.message}

                    </ErrorMessage>

                )}

                {/* Register Button */}
                <Button

                    type="submit"

                    fullWidth

                    loading={isSubmitting}

                    endIcon={
                        <ArrowRight
                            size={18}
                            className="rtl:rotate-180"
                        />
                    }

                >

                    {t("createAccount")}

                </Button>

            </form>

            {/* Google Authentication Separator */}
            <div className="flex items-center gap-3">

                <div className="h-px flex-1 bg-border" />

                <span className="text-sm text-muted">

                    {t("or")}

                </span>

                <div className="h-px flex-1 bg-border" />

            </div>

            {/* Google Register Button */}
            <Button

                variant="outline"

                fullWidth

                disabled={isSubmitting}

                onClick={loginWithGoogle}

                startIcon={
                    <span className="text-lg font-bold">
                        G
                    </span>
                }

            >

                {t("google")}

            </Button>

            {/* Login Link */}
            <p className="text-center text-sm text-muted">

                {t("haveAccount")}{" "}

                <Link
                    to="/instructor/login"
                    className="font-semibold text-primary hover:underline"
                >

                    {t("signIn")}

                </Link>

            </p>

        </div>

    );
}

export default RegisterPage;