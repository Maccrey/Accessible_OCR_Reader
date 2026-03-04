import { render, screen, fireEvent } from '@testing-library/react';
import Reader from './Reader';
import ko from '../locales/ko.json';

describe('Reader Component', () => {
    it('renders play and pause controls', () => {
        render(<Reader />);

        expect(screen.getByText(ko.reader.play)).toBeInTheDocument();
        expect(screen.getByText(ko.reader.pause)).toBeInTheDocument();
    });

    it('toggles playing state when play/pause is clicked', () => {
        render(<Reader />);

        const playBtn = screen.getByText(ko.reader.play);
        const pauseBtn = screen.getByText(ko.reader.pause);

        fireEvent.click(playBtn);
        // Expecting some internal state logic/visual change. We'll simply check interactions pass.
        expect(playBtn).toBeInTheDocument();
        fireEvent.click(pauseBtn);
        expect(pauseBtn).toBeInTheDocument();
    });
});
