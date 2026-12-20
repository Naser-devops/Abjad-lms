import { Outlet } from "react-router-dom";

// Shared Components
import Logo from "../../../components/common/Logo";
import LanguageSwitcher from "../../../components/common/LanguageSwitcher";
import ThemeToggle from "../../../components/common/ThemeToggle";

// Dashboard Preview Image
import dashboardPreview from "../../../assets/images/instructor-auth-preview.png";

function InstructorAuthLayout() {

    return (

        <main tabIndex={-1} className="min-h-dvh bg-background p-3 sm:p-6">

            <div className="mx-auto grid min-h-[calc(100dvh-3rem)] max-w-[1320px] overflow-hidden rounded-xl border border-border bg-surface shadow-card desk:grid-cols-[46%_54%]">

                {/* Left Section - Authentication Form */}
                <div className="flex min-w-0 flex-col p-5 sm:p-8">

                    {/* Authentication Header */}
                    <header className="flex flex-wrap items-center justify-between gap-2">

                        <Logo />

                        <div className="flex items-center">

                            <LanguageSwitcher />

                            <ThemeToggle />

                        </div>

                    </header>

                    {/* Login or Register Page */}
                    <div className="mx-auto grid w-full max-w-[420px] flex-1 content-center py-8">

                        <Outlet />

                    </div>

                </div>

                {/* Right Section - Visual Preview */}
                <div className="ink relative m-2 hidden min-h-[680px] overflow-hidden rounded-xl p-12 desk:block">

                    {/* Heading */}
                    <div className="relative z-10">

                        <h2 className="text-4xl font-bold leading-tight">

                            Teach Arabic. Inspire learners.

                        </h2>

                        <p className="mt-4 text-lg">

                            Build lessons, create quizzes and guide your students.

                        </p>

                    </div>

                    {/* Decorative Arabic Typography */}
                    <span
                        lang="ar"
                        aria-hidden="true"
                        className="absolute end-10 top-36 text-[140px] font-bold text-white/10"
                    >

                        أبجد

                    </span>

                    {/* Dashboard Preview */}
                    <img
                        src={dashboardPreview}
                        alt="Abjad instructor dashboard preview"
                        className="absolute start-[12%] top-[38%] w-[115%] max-w-none rotate-[-12deg] rounded-xl border-4 border-white/70 shadow-floating"
                    />

                </div>

            </div>

        </main>

    );
}

export default InstructorAuthLayout;
