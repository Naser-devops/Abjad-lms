import { useTranslation } from "react-i18next";
import PageHeader from "../../../../components/common/PageHeader";

function DashboardPage() {

    // Get translations from navigation.json
    const { t } = useTranslation("navigation");

    return (
        <div className="space-y-6">

            {/* Dashboard page title */}
            <PageHeader title={t("dashboard")} />

        </div>
    );
}

export default DashboardPage;