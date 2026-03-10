import { render, screen, fireEvent } from '@testing-library/react';
import Reader from './Reader';
import ko from '../locales/ko.json';

describe('Reader Component', () => {
    it('renders play and pause controls', () => {
        render(<Reader isPlaying={false} speed={1.0} onPlay={jest.fn()} onPause={jest.fn()} onSpeedChange={jest.fn()} />);

        expect(screen.getByText(ko.reader.play)).toBeInTheDocument();
        expect(screen.getByText(ko.reader.pause)).toBeInTheDocument();
    });

    it('triggers play and pause callbacks', () => {
        const handlePlay = jest.fn();
        const handlePause = jest.fn();
        const { rerender } = render(<Reader isPlaying={false} speed={1.0} onPlay={handlePlay} onPause={handlePause} onSpeedChange={jest.fn()} />);

        const playBtn = screen.getByText(ko.reader.play);
        fireEvent.click(playBtn);
        expect(handlePlay).toHaveBeenCalledTimes(1);

        // Simulate state change passed down from parent
        rerender(<Reader isPlaying={true} speed={1.0} onPlay={handlePlay} onPause={handlePause} onSpeedChange={jest.fn()} />);

        const pauseBtn = screen.getByText(ko.reader.pause);
        fireEvent.click(pauseBtn);
        expect(handlePause).toHaveBeenCalledTimes(1);
    });
});
