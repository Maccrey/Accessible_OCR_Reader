import { validateFile } from './uploadService';

describe('Upload Service - File Validation', () => {
    it('should fail if file size exceeds 100MB', async () => {
        const largeFile = new File(['a'.repeat(101 * 1024 * 1024)], 'test.pdf', { type: 'application/pdf' });
        const result = await validateFile(largeFile);
        expect(result.isValid).toBe(false);
        expect(result.error).toBe('upload_size_exceeded');
    });

    it('should fail if file format is not PDF or Image', async () => {
        const txtFile = new File(['text'], 'test.txt', { type: 'text/plain' });
        const result = await validateFile(txtFile);
        expect(result.isValid).toBe(false);
        expect(result.error).toBe('upload_invalid_format');
    });

    it('should pass for a valid PDF file under 100MB', async () => {
        const validFile = new File(['dummy content'], 'test.pdf', { type: 'application/pdf' });
        const result = await validateFile(validFile);
        expect(result.isValid).toBe(true);
        expect(result.error).toBeUndefined();
    });
});
