
import { useCallback, useContext, useEffect } from "react";
import { useParams } from "react-router-dom";

import { getAllInterviewReports,generateInterviewReport,getInterviewReportById,generateResumePdf,} from "../services/interview.api.js";

import { InterviewContext } from "../interview.context.jsx";

export const useInterview = () => {
    const context = useContext(InterviewContext);
    const { interviewId } = useParams();

    if (!context) {
        throw new Error(
            "useInterview must be used within an InterviewProvider"
        );
    }

    const {
        loading,
        setLoading,
        report,
        setReport,
        reports,
        setReports,
    } = context;

    // Generate a new interview report
    const generateReport = useCallback(
        async ({ jobDescription, selfDescription, resumeFile }) => {
            setLoading(true);

            try {
                const response = await generateInterviewReport({
                    jobDescription,
                    selfDescription,
                    resumeFile,
                });

                setReport(response.interviewReport);

                return response.interviewReport;
            } catch (error) {
                console.error("Generate report error:", error);
                throw error;
            } finally {
                setLoading(false);
            }
        },
        [setLoading, setReport]
    );

    // Fetch one report by ID
    const getReportById = useCallback(
        async (id) => {
            if (!id) {
                return null;
            }

            setLoading(true);

            try {
                const response = await getInterviewReportById(id);
                const interviewReport = response.interviewReport;

                if (!interviewReport) {
                    throw new Error(
                        "Interview report was not found in the API response."
                    );
                }

                setReport(interviewReport);

                return interviewReport;
            } catch (error) {
                console.error("Get report error:", error);
                throw error;
            } finally {
                setLoading(false);
            }
        },
        [setLoading, setReport]
    );

    // Fetch all reports
    const getReports = useCallback(async () => {
        setLoading(true);

        try {
            const response = await getAllInterviewReports();
            const interviewReports = response.interviewReports || [];

            setReports(interviewReports);

            return interviewReports;
        } catch (error) {
            console.error("Get all reports error:", error);
            setReports([]);
            return [];
        } finally {
            setLoading(false);
        }
    }, [setLoading, setReports]);

    // Download a resume PDF
    const getResumePdf = useCallback(
        async (interviewReportId) => {
            if (!interviewReportId) {
                console.error("Interview report ID is missing.");
                return;
            }

            setLoading(true);

            let objectUrl;

            try {
                const response = await generateResumePdf({
                    interviewReportId,
                });

                const pdfBlob =
                    response instanceof Blob
                        ? response
                        : new Blob([response], {
                              type: "application/pdf",
                          });

                objectUrl = window.URL.createObjectURL(pdfBlob);

                const link = document.createElement("a");
                link.href = objectUrl;
                link.download = `resume_${interviewReportId}.pdf`;

                document.body.appendChild(link);
                link.click();
                link.remove();
            } catch (error) {
                console.error("PDF generation error:", error);
            } finally {
                if (objectUrl) {
                    window.setTimeout(() => {
                        window.URL.revokeObjectURL(objectUrl);
                    }, 1000);
                }

                setLoading(false);
            }
        },
        [setLoading]
    );

    // Single owner for automatic report loading
    useEffect(() => {
        if (interviewId) {
            getReportById(interviewId).catch(() => {
                // Error has already been logged by getReportById.
            });
        } else {
            getReports();
        }
    }, [interviewId, getReportById, getReports]);

    return {
        loading,
        report,
        reports: reports || [],
        generateReport,
        getReportById,
        getReports,
        getResumePdf,
    };
};
