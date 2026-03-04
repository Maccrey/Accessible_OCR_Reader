import { render, screen, fireEvent, waitFor } from '@testing-library/react';
import Upload from './Upload';
import ko from '../locales/ko.json';

// Mock the Upload Service
jest.mock('../services/uploadService', () => ({
    validateFile: jest.fn().mockImplementation(async (file) => {
        if (file.size > 10 * 1024 * 1024) {
            return { isValid: false, error: 'upload_size_exceeded' };
        }
        return { isValid: true };
    })
}));

global.fetch = jest.fn(() =>
    Promise.resolve({
        ok: true,
        json: () => Promise.resolve({ docId: "mocked" }),
    })
) as jest.Mock;

describe('Upload Component', () => {
    it('renders upload button with i18n text', () => {
        render(<Upload />);
        expect(screen.getByText(ko.nav.upload)).toBeInTheDocument();
    });

    it('shows error state when file is invalid', async () => {
        render(<Upload />);
        const input = screen.getByLabelText(ko.nav.upload) as HTMLInputElement;
        const largeFile = new File(['a'.repeat(11 * 1024 * 1024)], 'test.pdf', { type: 'application/pdf' });
        fireEvent.change(input, { target: { files: [largeFile] } });

        await waitFor(() => {
            expect(screen.getByText(ko.error.upload_size_exceeded)).toBeInTheDocument();
        });
    });
});
