"use client";

import React, { useState } from 'react';
import ko from '../locales/ko.json';

export default function Reader() {
    const [isPlaying, setIsPlaying] = useState(false);

    const handlePlay = () => setIsPlaying(true);
    const handlePause = () => setIsPlaying(false);

    return (
        <div className="fixed bottom-0 left-0 w-full bg-zinc-900 border-t border-zinc-700 p-4 flex justify-center items-center gap-4 z-50">
            <button
                onClick={handlePlay}
                disabled={isPlaying}
                className="px-6 py-2 bg-blue-600 text-white font-bold rounded hover:bg-blue-500 disabled:opacity-50"
            >
                {ko.reader.play}
            </button>
            <button
                onClick={handlePause}
                disabled={!isPlaying}
                className="px-6 py-2 bg-red-600 text-white font-bold rounded hover:bg-red-500 disabled:opacity-50"
            >
                {ko.reader.pause}
            </button>

            <div className={`ml-4 text-sm font-semibold ${isPlaying ? 'text-green-400' : 'text-zinc-500'}`}>
                {isPlaying ? "Reading Status: Active" : "Reading Status: Paused"}
            </div>
        </div>
    );
}
