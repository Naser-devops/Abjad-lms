import { useTranslation } from "react-i18next";

import { Sparkles, ArrowUpRight } from "lucide-react";

import Button from "../../../../components/common/Button";

function AIShortcut({ onGenerate }) {

    const { t } = useTranslation("dashboard");

    return (

        <section
            className="
                relative overflow-hidden
                rounded-lg bg-primary
                p-6 text-on-primary
                shadow-card
            "
        >

            {/* Decorative background icon */}
            <Sparkles
                size={150}
                aria-hidden="true"
                className="
                    pointer-events-none
                    absolute -bottom-8 -end-8
                    opacity-10
                "
            />

            <div className="relative space-y-4">

                <div className="inline-flex rounded-md bg-white/10 p-3">

                    <Sparkles size={26} />

                </div>

                <h2 className="text-xl font-bold text-inherit">

                    {t("aiAssistant")}

                </h2>

                <p className="text-sm leading-7 text-inherit">

                    {t("aiDescription")}

                </p>

                <Button
                    variant="secondary"
                    onClick={onGenerate}
                    disabled={!onGenerate}
                    endIcon={
                        <ArrowUpRight
                            size={18}
                            className="rtl:-scale-x-100"
                        />
                    }
                >

                    {t("generateQuestions")}

                </Button>

            </div>

        </section>

    );

}

export default AIShortcut;