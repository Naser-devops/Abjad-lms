import { useForm } from "react-hook-form";
import { useTranslation } from "react-i18next";
import { Link, useNavigate } from "react-router-dom";
import { useDispatch } from "react-redux";
import { ArrowRight } from "lucide-react";
import toast from "react-hot-toast";

// Shared Components
import Input from "../../../../components/forms/Input";
import Button from "../../../../components/common/Button";
import ErrorMessage from "../../../../components/feedback/ErrorMessage";

// Authentication API
import {
    loginInstructor,
    getInstructor,
    loginWithGoogle,
} from "../instructorAuthApi";
// Redux Actions
import {
    setInstructor,
    setAuthLoading,
    setAuthError,
} from "../instructorAuthSlice";

function LoginPage() {

    const { t } = useTranslation("instructorAuth");

    const navigate = useNavigate();

    const dispatch = useDispatch();

    // Initialize React Hook Form
    const {
        register,
        handleSubmit,
        setError,
        formState: { errors, isSubmitting },
    } = useForm();

    // Handle instructor login
    async function onSubmit(data) {

        dispatch(setAuthLoading());

        try {

            // Authenticate instructor
            await loginInstructor(data);

            // Get authenticated instructor profile
            const instructor = await getInstructor();

            // Save instructor information in Redux
            dispatch(setInstructor(instructor));

            // Check dashboard access permission
            if (!instructor.can_access_dashboard) {

                setError("root", {
                    message: t("approvalRequired"),
                });

                return;

            }

            // Display success notification
            toast.success(t("loginSuccess"));

            // Redirect to instructor dashboard
            navigate("/instructor/dashboard", {
                replace: true,
            });

        } catch (error) {

            const status = error.response?.status;

            let message = t("loginError");

            // Handle invalid credentials
            if (status === 401) {

                message = t("invalidCredentials");

            } else if (status === 403) {

                message = t("accessDenied");

            } else if (status === 419) {

                message = t("sessionExpired");

            } else if (status === 429) {

                message = t("tooManyAttempts");

            }

            // Update authentication state
            dispatch(setAuthError(message));

            // Display Laravel validation errors
            if (status === 422 && error.response.data.errors) {

                Object.entries(error.response.data.errors)
                    .forEach(([field, messages]) => {

                        setError(field, {
                            type: "server",
                            message: messages[0],
                        });

                    });

                return;

            }

            // Display general login error
            setError("root", {
                message: message,
            });

        }

    }

    return (

        <div className="space-y-6">

            {/* Login Header */}
            <div className="space-y-2 text-center">

                <h1 className="text-3xl font-bold">

                    {t("loginTitle")}

                </h1>

                <p className="text-sm text-muted">

                    {t("loginDescription")}

                </p>

            </div>

            {/* Login Form */}
            <form
                noValidate
                onSubmit={handleSubmit(onSubmit)}
                className="space-y-4"
            >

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

                    autoComplete="current-password"

                    disabled={isSubmitting}

                    error={errors.password}

                    {...register("password", {

                        required: t("required"),

                    })}

                />

                {/* General Login Error */}
                {errors.root && (

                    <ErrorMessage>

                        {errors.root.message}

                    </ErrorMessage>

                )}

                {/* Login Button */}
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

                    {t("signIn")}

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

            {/* Google Login Button */}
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

            {/* Register Link */}
            <p className="text-center text-sm text-muted">

                {t("newAccount")}{" "}

                <Link
                    to="/instructor/register"
                    className="font-semibold text-primary hover:underline"
                >

                    {t("createAccount")}

                </Link>

            </p>

        </div>

    );

}

export default LoginPage;