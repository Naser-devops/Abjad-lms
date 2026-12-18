import { useTranslation } from 'react-i18next'
import PageHeader from '../../../../components/common/PageHeader'
import DashboardStats from '../components/DashboardStats';
import DashboardCharts from '../components/DashboardCharts';

function DashboardPage() {

    const { t } = useTranslation('navigation');


    return (
        <div className="space-y-6">

            <PageHeader title={t('dashboard')} />
            <DashboardStats data={null} loading={false} />  
                <DashboardCharts />

                  </div>
    );

}

export default DashboardPage;