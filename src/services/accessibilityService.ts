import ko from '../locales/ko.json';

export interface AccessibilityIssue {
    type: string;
    message: string;
    page: number;
    location: string;
}

export interface AccessibilityReport {
    score: number;
    issues: AccessibilityIssue[];
}

export interface IAccessibilityService {
    getReport(docId: string): Promise<AccessibilityReport>;
}

export interface IOcrService {
    extractText(docId: string): Promise<string>;
}

// eslint-disable-next-line @typescript-eslint/no-unused-vars
export const getMockAccessibilityReport = async (docId: string): Promise<AccessibilityReport> => {
    return {
        score: 92,
        issues: [
            { type: 'alt-text', message: ko.validation.alt_text_missing, page: 1, location: '헤더 이미지' },
            { type: 'heading-order', message: ko.validation.heading_order, page: 2, location: '두 번째 문단' }
        ]
    };
};

// eslint-disable-next-line @typescript-eslint/no-explicit-any
export const parseAccessibilityResult = (rawData: any): AccessibilityReport => {
    return {
        score: rawData.overallScore || 0,
        issues: rawData.errors || []
    };
};

export class MockAccessibilityService implements IAccessibilityService {
    async getReport(docId: string): Promise<AccessibilityReport> {
        return getMockAccessibilityReport(docId);
    }
}

export class MockOcrService implements IOcrService {
    // eslint-disable-next-line @typescript-eslint/no-unused-vars
    async extractText(docId: string): Promise<string> {
        return ko.validation.mock_ocr_text;
    }
}
