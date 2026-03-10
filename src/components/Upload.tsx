"use client";

import React, { useState } from 'react';
import ko from '../locales/ko.json';
import { validateFile } from '../services/uploadService';

interface UploadProps {
    onUploadSuccess?: (docId: string, fileUrl: string) => void;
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
            const fileUrl = URL.createObjectURL(file);
            setStatusMsg({ type: 'success', text: ko.success.upload_complete });
            if (onUploadSuccess) onUploadSuccess(mockDocId, fileUrl);
        } catch (err) {
            setStatusMsg({ type: 'error', text: ko.error.upload_failed });
        }
    };

    return (
        <div className="p-8 border border-white/30 dark:border-white/10 rounded-2xl shadow-[0_8px_32px_rgba(0,0,0,0.1)] bg-white/40 dark:bg-black/40 backdrop-blur-xl transition hover:shadow-[0_8px_32px_rgba(0,0,0,0.15)]">
            <label htmlFor="file-upload" className="flex items-center justify-center w-full h-32 px-4 transition bg-white/50 dark:bg-black/50 border-2 border-zinc-300 dark:border-zinc-700 border-dashed rounded-xl appearance-none cursor-pointer hover:border-blue-400 focus:outline-none focus:ring-2 focus:ring-blue-500 focus:border-transparent">
                <span className="flex items-center space-x-2 text-zinc-600 dark:text-zinc-300 font-semibold transition-colors hover:text-blue-500">
                    <svg xmlns="http://www.w3.org/2000/svg" className="w-6 h-6 text-blue-500" fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth="2">
                        <path strokeLinecap="round" strokeLinejoin="round" d="M7 16a4 4 0 01-.88-7.903A5 5 0 1115.9 6L16 6a5 5 0 011 9.9M15 13l-3-3m0 0l-3 3m3-3v12" />
                    </svg>
                    <span>{ko.nav.upload}</span>
                </span>
            </label>
            <input
                id="file-upload"
                data-testid="file-upload"
                type="file"
                className="hidden"
                onChange={handleFileChange}
            />
            {statusMsg && (
                <div className={`mt-4 text-center font-medium px-4 py-2 rounded-lg ${statusMsg.type === 'error' ? 'bg-red-50/80 text-red-600 dark:bg-red-900/30 dark:text-red-400 border border-red-200/50' : 'bg-green-50/80 text-green-600 dark:bg-green-900/30 dark:text-green-400 border border-green-200/50'}`}>
                    {statusMsg.text}
                </div>
            )}
        </div>
    );
}
