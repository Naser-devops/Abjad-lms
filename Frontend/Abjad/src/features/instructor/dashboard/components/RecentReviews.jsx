import { useTranslation } from "react-i18next";

import { Star, MessageSquare } from "lucide-react";

import Card from "../../../../components/common/Card";

import EmptyState from "../../../../components/feedback/EmptyState";

import Skeleton from "../../../../components/feedback/Skeleton";

function RecentReviews({ reviews = [], loading = false }) {

    const { t } = useTranslation("dashboard");

    return (

        <Card title={t("recentReviews")}>

            {loading ? (

                <Skeleton lines={5} />

            ) : reviews.length === 0 ? (

                <EmptyState
                    icon={<MessageSquare size={32} />}
                    title={t("noReviews")}
                    description={t("noReviewsDescription")}
                />

            ) : (

                <div className="divide-y divide-border">

                    {reviews.map((review) => (

                        <div
                            key={review.id}
                            className="space-y-3 py-4"
                        >

                            {/* Course rating */}
                            <div className="flex items-center gap-2">

                                <Star
                                    size={20}
                                    className="fill-current text-warning"
                                />

                                <span
                                    className="font-semibold text-heading"
                                    dir="ltr"
                                >
                                    {review.course_rating != null
                                        ? `${review.course_rating} / 5`
                                        : "—"}
                                </span>

                            </div>

                            {/* Student comment */}
                            <p
                                dir="auto"
                                className="break-words text-sm leading-7 text-text"
                            >
                                {review.comment || t("noComment")}
                            </p>

                        </div>

                    ))}

                </div>

            )}

        </Card>

    );

}

export default RecentReviews;