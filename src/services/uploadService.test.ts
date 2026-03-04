import { validateFile } from './uploadService';

describe('Upload Service - File Validation', () => {
    it('should fail if file size exceeds 10MB', async () => {
        const largeFile = new File(['a'.repeat(11 * 1024 * 1024)], 'test.pdf', { type: 'application/pdf' });
        const result = await validateFile(largeFile);
        expect(result.isValid).toBe(false);
        expect(result.error).toBe('File size exceeds the 10MB limit.');
    });

    it('should fail if file format is not PDF or Image', async () => {
        const txtFile = new File(['text'], 'test.txt', { type: 'text/plain' });
        const result = await validateFile(txtFile);
        expect(result.isValid).toBe(false);
        expect(result.error).toBe('Unsupported file format. Only PDF and images are allowed.');
    });

    it('should pass for a valid PDF file under 10MB', async () => {
        const validFile = new File(['dummy content'], 'test.pdf', { type: 'application/pdf' });
        const result = await validateFile(validFile);
        expect(result.isValid).toBe(true);
        expect(result.error).toBeUndefined();
    });
});
