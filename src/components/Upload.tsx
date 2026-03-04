"use client";

import React, { useState } from 'react';
import ko from '../locales/ko.json';
import { validateFile } from '../services/uploadService';

interface UploadProps {
    onUploadSuccess?: (docId: string) => void;
}

export default function Upload({ onUploadSuccess }: UploadProps) {
    const [statusMsg, setStatusMsg] = useState<{ type: 'error' | 'success', text: string } | null>(null);

    const handleFileChange = async (e: React.ChangeEvent<HTMLInputElement>) => {
        const file = e.target.files?.[0];
        if (!file) return;

        setStatusMsg(null);

        // 1. Validation
        const result = await validateFile(file);
        if (!result.isValid) {
            const errorKey = (result.error as keyof typeof ko.error) || 'upload_failed';
            setStatusMsg({ type: 'error', text: ko.error[errorKey] });
            return;
        }

        // 2. Upload to Server (MVP mock endpoint)
        try {
            const formData = new FormData();
            formData.append('file', file);

            const res = await fetch('/api/upload', {
                method: 'POST',
                body: formData,
            });

            if (!res.ok) throw new Error('Upload failed');

            const mockDocId = "mock-doc-12345";
            setStatusMsg({ type: 'success', text: ko.success.upload_complete });
            if (onUploadSuccess) onUploadSuccess(mockDocId);
        } catch (err) {
            setStatusMsg({ type: 'error', text: ko.error.upload_failed });
        }
    };

    return (
        <div className="p-4 border rounded shadow">
            <label htmlFor="file-upload" className="block mb-2 font-bold cursor-pointer text-blue-600">
                {ko.nav.upload}
            </label>
            <input
                id="file-upload"
                data-testid="file-upload"
                type="file"
                className="hidden"
                onChange={handleFileChange}
            />
            {statusMsg && (
                <div className={`mt-2 font-semibold ${statusMsg.type === 'error' ? 'text-red-500' : 'text-green-500'}`}>
                    {statusMsg.text}
                </div>
            )}
        </div>
    );
}
