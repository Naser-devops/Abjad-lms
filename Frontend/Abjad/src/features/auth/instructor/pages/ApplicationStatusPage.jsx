import { useTranslation } from "react-i18next";
import { Clock } from "lucide-react";

// Shared Components
import Button from "../../../../components/common/Button";

function ApplicationStatusPage({ onLogout }) {

    const { t } = useTranslation("instructorAuth");

    return (

        <div className="space-y-5 text-center">

            <Clock
                size={56}
                className="mx-auto text-primary"
            />

            <h1 className="text-2xl font-bold">

                {t("applicationTitle")}

            </h1>

            <p className="text-muted">

                {t("approvalRequired")}

            </p>

            <Button
                variant="outline"
                fullWidth
                onClick={onLogout}
            >

                {t("logout")}

            </Button>

        </div>

    );

}

export default ApplicationStatusPage;