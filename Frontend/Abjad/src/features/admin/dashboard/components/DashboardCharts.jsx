import {
    LineChart,
    Line,
    XAxis,
    YAxis,
    CartesianGrid,
    Tooltip,
    ResponsiveContainer,
} from 'recharts';

function DashboardCharts() {
    return (
        <div className="grid grid-cols-1 gap-6 xl:grid-cols-2">

            <div className="rounded-xl border border-border bg-card p-5">
                <h3 className="mb-4 text-lg font-semibold text-heading">
                    Student Registrations
                </h3>

                <div className="h-72">
                    <ResponsiveContainer width="100%" height="100%">
                        <LineChart data={[]}>
                            <CartesianGrid strokeDasharray="3 3" />
                            <XAxis dataKey="month" />
                            <YAxis />
                            <Tooltip />
                            <Line
                                type="monotone"
                                dataKey="total"
                                stroke="#6366f1"
                                strokeWidth={2}
                            />
                        </LineChart>
                    </ResponsiveContainer>
                </div>
            </div>

        </div>
    );
}

export default DashboardCharts;