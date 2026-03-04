"use client";

import React, { useEffect, useState } from 'react';
import { MockAccessibilityService, AccessibilityReport as IReport } from '../services/accessibilityService';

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
        <div className="p-4 border rounded shadow bg-white">
            <h2 className="text-xl font-bold mb-4">Accessibility Report</h2>
            <div className="mb-4">
                <span className="text-3xl font-extrabold text-blue-600">{report.score}</span>
                <span className="text-gray-500 ml-2">/ 100</span>
            </div>
            <ul className="space-y-2">
                {report.issues.map((issue, idx) => (
                    <li key={idx} className="text-red-500 font-medium">
                        • {issue.message}
                    </li>
                ))}
            </ul>
        </div>
    );
}
