import { render, screen, waitFor, fireEvent } from '@testing-library/react';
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

    it('triggers onIssueClick callback when an issue is clicked', async () => {
        const handleIssueClick = jest.fn();
        render(<AccessibilityReport docId="123" onIssueClick={handleIssueClick} />);

        await waitFor(() => {
            expect(screen.getByText('[1페이지 - 헤더 이미지] 대체 텍스트 누락')).toBeInTheDocument();
        });

        const targetItem = screen.getByText('[1페이지 - 헤더 이미지] 대체 텍스트 누락');
        fireEvent.click(targetItem);

        expect(handleIssueClick).toHaveBeenCalledTimes(1);
        expect(handleIssueClick).toHaveBeenCalledWith({
            type: 'alt-text',
            message: '대체 텍스트 누락',
            page: 1,
            location: '헤더 이미지'
        });
    });
});
