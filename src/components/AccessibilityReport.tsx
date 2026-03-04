"use client";

import React, { useEffect, useState } from 'react';
import { MockAccessibilityService, AccessibilityReport as IReport } from '../services/accessibilityService';
import ko from '../locales/ko.json';

interface AccessibilityReportProps {
    docId: string;
}

export default function AccessibilityReport({ docId }: AccessibilityReportProps) {
    const [report, setReport] = useState<IReport | null>(null);

    useEffect(() => {
        const fetchReport = async () => {
            const service = new MockAccessibilityService();
            const result = await service.getReport(docId);
            setReport(result);
        };
        fetchReport();
    }, [docId]);

    if (!report) return <div aria-live="polite">Loading...</div>;

    return (
        <div className="p-6 border border-white/20 rounded-xl shadow-[0_8px_32px_rgba(0,0,0,0.1)] bg-white/30 backdrop-blur-md">
            <h2 className="text-xl font-bold mb-4 text-zinc-900 dark:text-zinc-100">Accessibility Report</h2>
            <div className="mb-4">
                <span className="text-3xl font-extrabold text-blue-600">{report.score}</span>
                <span className="text-gray-500 ml-2">/ 100</span>
            </div>
            <ul className="space-y-3 mt-4">
                {report.issues.map((issue, idx) => {
                    const formattedMessage = ko.validation.issue_format
                        .replace('{page}', String(issue.page ?? '?'))
                        .replace('{location}', issue.location ?? '알 수 없음')
                        .replace('{message}', issue.message);

                    return (
                        <li key={idx} className="p-3 bg-red-50/50 dark:bg-red-900/20 border border-red-200/50 dark:border-red-800/50 rounded text-red-600 dark:text-red-400 font-medium shadow-sm hover:shadow transition">
                            {formattedMessage}
                        </li>
                    );
                })}
            </ul>
        </div>
    );
}
