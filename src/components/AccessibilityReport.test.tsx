import { render, screen, waitFor } from '@testing-library/react';
import AccessibilityReport from './AccessibilityReport';
import ko from '../locales/ko.json';

// Mock the Service
jest.mock('../services/accessibilityService', () => {
    return {
        MockAccessibilityService: jest.fn().mockImplementation(() => {
            return {
                getReport: jest.fn().mockResolvedValue({
                    score: 92,
                    issues: [
                        { type: 'alt-text', message: '대체 텍스트 누락', page: 1, location: '헤더 이미지' }
                    ]
                })
            };
        })
    };
});

describe('AccessibilityReport Component', () => {
    it('renders the accessibility score and mapped issues', async () => {
        render(<AccessibilityReport docId="123" />);

        await waitFor(() => {
            expect(screen.getByText('92')).toBeInTheDocument();
            expect(screen.getByText('[1페이지 - 헤더 이미지] 대체 텍스트 누락')).toBeInTheDocument();
        });
    });
});
