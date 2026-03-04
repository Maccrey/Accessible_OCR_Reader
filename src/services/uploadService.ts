export interface ValidationResult {
    isValid: boolean;
    error?: string;
}

export const validateFile = async (file: File): Promise<ValidationResult> => {
    const maxSize = 10 * 1024 * 1024; // 10MB
    if (file.size > maxSize) {
        return { isValid: false, error: 'File size exceeds the 10MB limit.' };
    }

    const allowedTypes = ['application/pdf', 'image/jpeg', 'image/png', 'image/webp'];
    if (!allowedTypes.includes(file.type)) {
        return { isValid: false, error: 'Unsupported file format. Only PDF and images are allowed.' };
    }

    return { isValid: true };
};
