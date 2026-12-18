import { useTranslation } from "react-i18next";

import {
    AreaChart,
    Area,
    XAxis,
    YAxis,
    CartesianGrid,
    Tooltip,
    ResponsiveContainer,
} from "recharts";

import { ChartNoAxesCombined } from "lucide-react";

import Card from "../../../../components/common/Card";

import EmptyState from "../../../../components/feedback/EmptyState";

import Skeleton from "../../../../components/feedback/Skeleton";

function EnrollmentChart({ enrollments = [], loading = false }) {

    const { t } = useTranslation("dashboard");

    return (

        <Card title={t("monthlyEnrollments")}>

            {/* Loading state */}
            {loading ? (

                <Skeleton lines={6} />

            ) : enrollments.length === 0 ? (

                <EmptyState
                    icon={<ChartNoAxesCombined size={32} />}
                    title={t("noEnrollments")}
                    description={t("noEnrollmentsDescription")}
                />

            ) : (

                <div
                    className="h-72 w-full min-w-0"
                    dir="ltr"
                >

                    <ResponsiveContainer width="100%" height="100%">

                        <AreaChart data={enrollments}>

                            <CartesianGrid
                                stroke="var(--color-border)"
                                strokeDasharray="3 3"
                                vertical={false}
                            />

                            <XAxis
                                dataKey="month"
                                tick={{
                                    fill: "var(--color-muted)",
                                    fontSize: 12,
                                }}
                                axisLine={false}
                                tickLine={false}
                            />

                            <YAxis
                                allowDecimals={false}
                                width={36}
                                tick={{
                                    fill: "var(--color-muted)",
                                    fontSize: 12,
                                }}
                                axisLine={false}
                                tickLine={false}
                            />

                            <Tooltip
                                contentStyle={{
                                    backgroundColor: "var(--color-surface)",
                                    border: "1px solid var(--color-border)",
                                    borderRadius: "12px",
                                    color: "var(--color-text)",
                                }}
                            />

                            <Area
                                type="monotone"
                                dataKey="total"
                                name={t("enrollments")}
                                stroke="var(--color-primary)"
                                fill="var(--color-primary)"
                                fillOpacity={0.12}
                                strokeWidth={3}
                                dot={{ r: 4 }}
                                isAnimationActive={false}
                            />

                        </AreaChart>

                    </ResponsiveContainer>

                </div>

            )}

        </Card>

    );

}

export default EnrollmentChart;