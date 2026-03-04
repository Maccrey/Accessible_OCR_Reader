import { parseAccessibilityResult, getMockAccessibilityReport } from './accessibilityService';
import ko from '../locales/ko.json';

describe('Accessibility Service', () => {
    it('should return mock accessibility report with i18n messages', async () => {
        const report = await getMockAccessibilityReport('document-id-123');
        expect(report.score).toBeDefined();
        expect(report.issues.length).toBeGreaterThan(0);
        expect(report.issues[0].message).toBe(ko.validation.alt_text_missing);
    });

    it('should parse raw accessibility result correctly', () => {
        const mockRawData = {
            overallScore: 85,
            errors: [
                { type: 'alt-text', message: 'Missing alt text' }
            ]
        };

        const parsed = parseAccessibilityResult(mockRawData);
        expect(parsed.score).toBe(85);
        expect(parsed.issues[0].type).toBe('alt-text');
    });
});
