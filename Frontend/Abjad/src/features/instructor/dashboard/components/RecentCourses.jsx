import { useTranslation } from "react-i18next";

import { BookOpen, ChevronRight } from "lucide-react";

import ContentImage from "../../ContentImage";
import getImageUrl from "../../../../utils/getImageUrl";
import Card from "../../../../components/common/Card";

import Badge from "../../../../components/common/Badge";

import Button from "../../../../components/common/Button";

import EmptyState from "../../../../components/feedback/EmptyState";

import Skeleton from "../../../../components/feedback/Skeleton";

function RecentCourses({
    courses = [],
    loading = false,
    onViewAll,
    onViewCourse,
}) {

    const { t } = useTranslation("dashboard");

    // Match course statuses with badge colors
    const statusColors = {
        published: "success",
        draft: "warning",
        archived: "neutral",
    };

    return (

        <Card
            title={t("recentCourses")}
            actions={
                <Button
                    variant="ghost"
                    size="sm"
                    onClick={onViewAll}
                    disabled={!onViewAll}
                >
                    {t("viewAll")}
                </Button>
            }
        >

            {loading ? (

                <Skeleton lines={5} />

            ) : courses.length === 0 ? (

                <EmptyState
                    icon={<BookOpen size={32} />}
                    title={t("noCourses")}
                    description={t("noCoursesDescription")}
                />

            ) : (

                <div className="divide-y divide-border">

                    {courses.map((course) => (

                        <div
                            key={course.id}
                            className="flex flex-wrap items-center gap-3 py-4"
                        >

                            {/* Course thumbnail */}
                            <ContentImage src={getImageUrl(course.thumbnail)} className="h-14 w-20 shrink-0" />

                            {/* Course title */}
                            <div className="min-w-0 flex-1">

                                <h3
                                    dir="auto"
                                    className="break-words font-semibold text-heading"
                                >
                                    {course.title}
                                </h3>

                            </div>

                            {/* Course status */}
                            <Badge
                                tone={statusColors[course.status] ?? "neutral"}
                            >
                                {t(`common:${course.status}`, {
                                    defaultValue: course.status,
                                })}
                            </Badge>

                            {/* Course details */}
                            {onViewCourse && (

                                <Button
                                    variant="ghost"
                                    size="icon"
                                    aria-label={`${t("details")} ${course.title}`}
                                    onClick={() => onViewCourse(course.id)}
                                >

                                    <ChevronRight
                                        size={18}
                                        className="rtl:rotate-180"
                                    />

                                </Button>

                            )}

                        </div>

                    ))}

                </div>

            )}

        </Card>

    );

}

export default RecentCourses;