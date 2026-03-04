import React, { useState } from 'react';
import ko from '../locales/ko.json';
import { validateFile } from '../services/uploadService';

export default function Upload() {
    const [errorMsg, setErrorMsg] = useState<string | null>(null);

    const handleFileChange = async (e: React.ChangeEvent<HTMLInputElement>) => {
        const file = e.target.files?.[0];
        if (!file) return;

        const result = await validateFile(file);
        if (!result.isValid) {
            // In a real app we might map errors to ko.json, but for MVP:
            setErrorMsg(ko.error.upload_failed);
        } else {
            setErrorMsg(null);
            // Proceed with upload to next service layer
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
            {errorMsg && (
                <div className="mt-2 text-red-500 font-semibold">
                    {errorMsg}
                </div>
            )}
        </div>
    );
}
