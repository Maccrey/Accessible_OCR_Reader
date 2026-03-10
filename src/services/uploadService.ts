export interface ValidationResult {
    isValid: boolean;
    error?: string;
}

export const validateFile = async (file: File): Promise<ValidationResult> => {
    const maxSize = 100 * 1024 * 1024; // 100MB
    if (file.size > maxSize) {
        return { isValid: false, error: 'upload_size_exceeded' };
    }

    const allowedTypes = ['application/pdf', 'image/jpeg', 'image/png', 'image/webp'];
    if (!allowedTypes.includes(file.type)) {
        return { isValid: false, error: 'upload_invalid_format' };
    }

    return { isValid: true };
};
