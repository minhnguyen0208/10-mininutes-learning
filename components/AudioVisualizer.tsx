import React from 'react';

interface AudioVisualizerProps {
    isActive: boolean;
    analyser?: AnalyserNode | null;
    color?: string;
}

const AudioVisualizer: React.FC<AudioVisualizerProps> = ({ isActive, analyser, color = 'bg-primary' }) => {
    const [localVolume, setLocalVolume] = React.useState(0);
    const bars = 5;
    const maxHeight = 48; // px

    React.useEffect(() => {
        if (!isActive || !analyser) {
            setLocalVolume(0);
            return;
        }

        let animationFrame: number;
        const dataArray = new Uint8Array(analyser.frequencyBinCount);

        const update = () => {
            analyser.getByteFrequencyData(dataArray);
            let sum = 0;
            for (let i = 0; i < dataArray.length; i++) sum += dataArray[i];
            const avg = sum / dataArray.length;
            setLocalVolume(avg / 100);
            animationFrame = requestAnimationFrame(update);
        };

        animationFrame = requestAnimationFrame(update);
        return () => cancelAnimationFrame(animationFrame);
    }, [isActive, analyser]);

    return (
        <div className="flex items-end justify-center gap-1 h-12">
            {Array.from({ length: bars }).map((_, i) => {
                let height = 4;
                if (isActive) {
                    const variance = Math.sin(Date.now() / 100 + i) * 0.2 + 0.8;
                    height = Math.max(4, Math.min(maxHeight, localVolume * maxHeight * variance * (i === 2 ? 1.5 : 1)));
                }

                return (
                    <div
                        key={i}
                        className={`w-2 rounded-full transition-all duration-75 ${color}`}
                        style={{ height: `${height}px`, opacity: isActive ? 1 : 0.3 }}
                    />
                );
            })}
        </div>
    );
};

export default AudioVisualizer;
