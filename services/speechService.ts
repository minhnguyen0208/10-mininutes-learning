export type VoiceGender = 'male' | 'female';

export class SpeechService {
    private static synth = typeof window !== 'undefined' ? window.speechSynthesis : null;
    private static currentUtterance: SpeechSynthesisUtterance | null = null;
    private static speakerGenders: Record<string, VoiceGender> = {};
    private static lastDetectedGender: VoiceGender = 'male';
    private static voices: SpeechSynthesisVoice[] = [];
    private static isInitialized = false;

    static init() {
        if (!this.synth || this.isInitialized) return;

        const loadVoices = () => {
            this.voices = this.synth!.getVoices();
            if (this.voices.length > 0) {
                this.isInitialized = true;
                console.log('SpeechService: Voices loaded', this.voices.length);
            }
        };

        loadVoices();
        if (this.synth.onvoiceschanged !== undefined) {
            this.synth.onvoiceschanged = loadVoices;
        }
    }

    private static getBestVoice(gender?: VoiceGender): SpeechSynthesisVoice | null {
        if (!this.synth) return null;
        if (this.voices.length === 0) this.voices = this.synth.getVoices();

        const englishVoices = this.voices.filter(v => v.lang.startsWith('en'));
        if (englishVoices.length === 0) return null;

        let filteredVoices = englishVoices;

        if (gender) {
            const maleNames = ['Alex', 'Daniel', 'Fred', 'Nathan', 'Evan', 'Nicky', 'Oliver', 'James', 'Eddy', 'Aaron', 'Mark', 'Paul', 'Google US English'];
            const femaleNames = [
                'Samantha', 'Ava', 'Victoria', 'Vicki', 'Karen', 'Moira', 'Tessa', 'Mai', 'Susan', 'Zoe', 'Alice',
                'Google US English', 'Siri', 'Catherine', 'Stephanie', 'Martha', 'Aria', 'Jenny', 'Joanna', 'Kimberly'
            ];

            filteredVoices = englishVoices.filter(v => {
                const isMale = maleNames.some(n => v.name.includes(n));
                const isFemale = femaleNames.some(n => v.name.includes(n));
                return gender === 'male' ? isMale : isFemale;
            });
        }

        // If gender filtering results in no voices, fallback to all English voices
        const targetList = filteredVoices.length > 0 ? filteredVoices : englishVoices;

        // Sort by quality scores
        const sorted = targetList.sort((a, b) => {
            const score = (name: string) => {
                let s = 0;
                if (name.includes('Enhanced')) s += 100;
                if (name.includes('Premium')) s += 90;
                if (name.includes('Siri')) s += 80;
                if (name.includes('Google')) s += 70;
                return s;
            };
            return score(b.name) - score(a.name);
        });

        // Add a bit of variety: Pick from top 2 if they are close in score
        if (sorted.length > 1) {
            const topScore = (name: string) => {
                let s = 0;
                if (name.includes('Enhanced')) s += 100;
                if (name.includes('Premium')) s += 90;
                if (name.includes('Siri')) s += 80;
                if (name.includes('Google')) s += 70;
                return s;
            };
            if (topScore(sorted[0].name) === topScore(sorted[1].name)) {
                return Math.random() > 0.5 ? sorted[0] : sorted[1];
            }
        }

        return sorted[0];
    }

    static speak(text: string, onEnd?: () => void, rate: number = 0.9, onBoundary?: (charIndex: number) => void, gender?: VoiceGender, speakerName?: string) {
        if (!this.synth) return;

        // Ensure voices are loaded
        if (!this.isInitialized) {
            this.init();
        }

        // Stop current speech if any
        this.synth.cancel();

        // Resolve gender from speakerName if provided
        let resolvedGender = gender;
        if (speakerName && !resolvedGender) {
            const name = speakerName.trim();
            if (this.speakerGenders[name]) {
                resolvedGender = this.speakerGenders[name];
            } else {
                const maleNames = ['Alex', 'Daniel', 'Fred', 'Nathan', 'Evan', 'Nicky', 'Oliver', 'Speaker 1', 'Interviewer', 'Manager', 'Tom', 'Kevin', 'Team Lead'];
                const femaleNames = ['Samantha', 'Ava', 'Victoria', 'Vicki', 'Karen', 'Moira', 'Tessa', 'Mai', 'Speaker 2', 'Candidate', 'Assistant', 'Emily', 'Sarah', 'Dev'];

                if (maleNames.some(n => name.includes(n))) {
                    resolvedGender = 'male';
                } else if (femaleNames.some(n => name.includes(n))) {
                    resolvedGender = 'female';
                }

                if (resolvedGender) {
                    this.speakerGenders[name] = resolvedGender;
                    console.log(`SpeechService: Assigned ${resolvedGender} to ${name}`);
                }
            }
        }

        const bestVoice = this.getBestVoice(resolvedGender || this.lastDetectedGender);

        // Split text into architectural chunks (sentences) for varied intonation
        const sentences = text.match(/[^.!?]+[.!?]+|\s*[^.!?]+$/g) || [text];

        // Track cumulative character offset
        let cumulativeOffset = 0;

        // Initial voice for the narrative if no speaker detected yet
        let currentVoice = bestVoice;
        let currentGender = resolvedGender || this.lastDetectedGender;

        sentences.forEach((sentence, index) => {
            if (!sentence.trim()) {
                cumulativeOffset += sentence.length;
                return;
            }

            // Speaker detection: Look for "Name:" or "Name (Type):"
            const speakerMatch = sentence.trim().match(/^([^:]{1,20}):/);
            let textToSpeak = sentence;

            if (speakerMatch) {
                const name = speakerMatch[1].trim();
                // Determine gender for this name if not already known
                if (!this.speakerGenders[name]) {
                    const maleNames = ['Alex', 'Daniel', 'Fred', 'Nathan', 'Evan', 'Nicky', 'Oliver', 'Speaker 1', 'Interviewer', 'Manager', 'Tom', 'Kevin'];
                    const femaleNames = ['Samantha', 'Ava', 'Victoria', 'Vicki', 'Karen', 'Moira', 'Tessa', 'Mai', 'Speaker 2', 'Candidate', 'Assistant', 'Emily', 'Sarah'];

                    if (maleNames.some(n => name.includes(n))) {
                        this.speakerGenders[name] = 'male';
                    } else if (femaleNames.some(n => name.includes(n))) {
                        this.speakerGenders[name] = 'female';
                    } else {
                        // Toggle for variety if unknown
                        this.speakerGenders[name] = this.lastDetectedGender === 'male' ? 'female' : 'male';
                    }
                }

                currentGender = this.speakerGenders[name];
                this.lastDetectedGender = currentGender;
                currentVoice = this.getBestVoice(currentGender);

                // Optional: Strip the name from speech for more natural flow? 
                // Usually it's better to keep it if it's a script.
                // textToSpeak = sentence.replace(/^[^:]{1,20}:/, '').trim();
            }

            const utterance = new SpeechSynthesisUtterance(textToSpeak);
            if (currentVoice) utterance.voice = currentVoice;

            // Use the absolute offset for this utterance
            const utteranceOffset = cumulativeOffset;

            utterance.pitch = currentGender === 'male' ? 0.95 : 1.1;
            utterance.rate = rate;
            utterance.volume = 1.0;
            utterance.lang = 'en-US';

            // Immediate highlight for the start of the chunk
            utterance.onstart = () => {
                if (onBoundary) onBoundary(utteranceOffset);
            };

            utterance.onboundary = (event) => {
                // We only care about word boundaries
                if (onBoundary && (event.name === 'word' || !event.name)) {
                    // console.log('Boundary:', event.name, utteranceOffset + event.charIndex);
                    onBoundary(utteranceOffset + event.charIndex);
                }
            };

            // Ensure the callback only triggers after the very last chunk
            if (index === sentences.length - 1 && onEnd) {
                utterance.onend = onEnd;
            }

            this.synth!.speak(utterance);

            // Update cumulative offset
            cumulativeOffset += sentence.length;
        });
    }

    static pause() {
        if (this.synth) {
            this.synth.pause();
        }
    }

    static resume() {
        if (this.synth) {
            this.synth.resume();
        }
    }

    static stop() {
        if (this.synth) {
            this.synth.cancel();
        }
    }

    static isPaused() {
        return this.synth?.paused ?? false;
    }

    static isSpeaking() {
        return this.synth?.speaking ?? false;
    }
}
