"use client";

import React, { useState } from 'react';
import ko from '../locales/ko.json';

export default function Reader() {
    const [isPlaying, setIsPlaying] = useState(false);

    const handlePlay = () => setIsPlaying(true);
    const handlePause = () => setIsPlaying(false);

    return (
        <div className="fixed bottom-6 left-1/2 -translate-x-1/2 w-[90%] max-w-2xl bg-white/70 dark:bg-zinc-900/70 border border-white/30 dark:border-zinc-700/50 p-4 flex justify-between items-center rounded-2xl shadow-[0_8px_32px_rgba(0,0,0,0.2)] backdrop-blur-xl z-50">
            <div className="flex items-center gap-4">
                <button
                    onClick={handlePlay}
                    disabled={isPlaying}
                    className="px-6 py-2.5 bg-gradient-to-r from-blue-600 to-indigo-600 text-white font-bold rounded-xl hover:from-blue-500 hover:to-indigo-500 disabled:opacity-50 disabled:grayscale transition shadow-md hover:shadow-lg"
                >
                    {ko.reader.play}
                </button>
                <button
                    onClick={handlePause}
                    disabled={!isPlaying}
                    className="px-6 py-2.5 bg-gradient-to-r from-red-500 to-rose-600 text-white font-bold rounded-xl hover:from-red-400 hover:to-rose-500 disabled:opacity-50 disabled:grayscale transition shadow-md hover:shadow-lg"
                >
                    {ko.reader.pause}
                </button>
            </div>

            <div className={`px-4 py-2 rounded-lg text-sm font-semibold transition-colors duration-300 ${isPlaying ? 'bg-green-100/50 text-green-700 dark:bg-green-900/30 dark:text-green-400' : 'bg-zinc-200/50 text-zinc-600 dark:bg-zinc-800/50 dark:text-zinc-400'}`}>
                {isPlaying ? "Reading Status: Active" : "Reading Status: Paused"}
            </div>
        </div>
    );
}
