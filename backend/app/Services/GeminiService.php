<?php

namespace App\Services;

use Illuminate\Support\Facades\Http;
use Illuminate\Support\Facades\Log;

class GeminiService
{
    protected $apiKey;
    protected $baseUrl = 'https://generativelanguage.googleapis.com/v1beta/models/gemini-flash-latest:generateContent';

    public function __construct()
    {
        $this->apiKey = config('services.gemini.key');
    }

    public function generateEnglishDialogue(string $level, string $stack)
    {
        $systemPrompt = "Bạn là một giảng viên tiếng Anh chuyên ngành IT (Tech English Coach). Nhiệm vụ của bạn là tạo ra nội dung học tập dựa trên cấp độ ($level) và Stack ($stack) của người dùng.

Yêu cầu nội dung:
- Dialogue (Hội thoại): Tạo một đoạn hội thoại phỏng vấn hoặc họp Team (Daily Standup) thực tế. Tập trung vào cách dùng từ tự nhiên, không quá trang trọng nhưng chuyên nghiệp.
- Flashcards: Trích xuất 3-5 từ vựng/thuật ngữ quan trọng nhất từ đoạn hội thoại.

Định dạng trả về (JSON duy nhất): {
  \"topic\": \"Tên chủ đề\",
  \"dialogue\": [
    {\"role\": \"Interviewer\", \"text\": \"...\", \"vi_sub\": \"Dịch tiếng Việt\"},
    {\"role\": \"Candidate\", \"text\": \"...\", \"vi_sub\": \"Dịch tiếng Việt\"}
  ],
  \"flashcards\": [
    {\"term\": \"Từ vựng\", \"phonetic\": \"Phiên âm\", \"definition\": \"Định nghĩa chuyên ngành\", \"example\": \"Ví dụ thực tế\", \"synonyms\": [\"syn1\", \"syn2\"]}
  ],
  \"expert_tips\": \"Lời khuyên nhỏ để giao tiếp tốt hơn trong bối cảnh này.\"
}";

        return $this->callGemini($systemPrompt);
    }

    public function generateImage(string $prompt)
    {
        $model = 'gemini-flash-latest'; // Text model used for SVG generation
        $url = "https://generativelanguage.googleapis.com/v1beta/models/{$model}:generateContent";
        
        // Request SVG code specifically
        $promptText = "Generate a single, high-quality SVG icon representing: \"$prompt\". 
                       
                       Requirements:
                       1. STYLE: Flat, minimalist vector art. Solid colors (no gradients).
                       2. VIEWBOX: Must use viewBox=\"0 0 512 512\".
                       3. CONTENT: A literal, clear visual representation of the concept (e.g., for 'Book', draw a book; for 'Server', draw a server rack). Do NOT use abstract lines or text.
                       4. COLORS: Use a limited palette suitable for a dark, cyberpunk-themed UI (think neon blue/purple accents on dark, or high contrast white/grey).
                       5. FORMAT: Return ONLY the raw <svg>...</svg> code. No markdown, no explanations.";

        try {
            $response = Http::withHeaders([
                'x-goog-api-key' => $this->apiKey,
                'Content-Type' => 'application/json',
            ])->post($url, [
                'contents' => [['parts' => [['text' => $promptText]]]]
            ]);

            if ($response->successful()) {
                $data = $response->json();
                
                // Extract text content (which should be SVG)
                $textData = $data['candidates'][0]['content']['parts'][0]['text'] ?? null;
                
                if ($textData) {
                    // Clean up markdown if present
                    $svg = preg_replace('/^```xml\\s*|^```svg\\s*|^```\\s*/i', '', $textData);
                    $svg = preg_replace('/```$/', '', $svg);
                    $svg = trim($svg);

                    // Ensure it starts with <svg
                    if (strpos($svg, '<svg') !== false) {
                        $base64Svg = base64_encode($svg);
                        return 'data:image/svg+xml;base64,' . $base64Svg;
                    }
                }
            }

            $body = $response->body();
            Log::error("Gemini Image API Error ({$model}): " . $response->status() . " - " . $body);
        } catch (\Exception $e) {
            Log::error("Gemini Image Service Exception ({$model}): " . $e->getMessage());
        }

        return null;
    }

    public function generateLeetCodeProblem(string $level, string $stack)
    {
        $systemPrompt = "You are a Senior Software Engineer at Google conducting a technical interview. Your task is to provide a popular LeetCode problem suitable for the user's experience level ($level) and primary tech stack ($stack).

Requirements:
- All content (title, description, examples, constraints, complexity, explanation) MUST be in English.
- Problem Description: Provide a clear and concise description of the problem.
- Examples: Provide clear Input/Output examples.
- Constraints: List time and space constraints.
- Solutions: Provide optimal implementations in four languages: PHP, Go, Python, and JavaScript.
- Complexity: Provide Big O notation for time and space complexity.

Return format (JSON ONLY):
{
  \"title\": \"Problem Title (e.g., Two Sum)\",
  \"difficulty\": \"Easy/Medium/Hard\",
  \"pattern\": \"Problem Pattern (e.g., Two Pointers, Sliding Window)\",
  \"description\": \"Detailed problem description in English\",
  \"examples\": \"Input/Output examples with explanations if necessary\",
  \"constraints\": [\"Constraint 1\", \"Constraint 2\"],
  \"solution\": {
    \"explanation\": \"Step-by-step logic explanation in English\",
    \"codes\": {
      \"php\": \"<?php ... ?>\",
      \"go\": \"func ...\",
      \"python\": \"def ...\",
      \"javascript\": \"function ...\"
    },
    \"complexity\": \"Time: O(...), Space: O(...)\"
  }
}";

        return $this->callGemini($systemPrompt);
    }

    public function generatePatternLesson(string $pattern)
    {
        $systemPrompt = "You are a World-Class Algorithms Instructor. Your task is to provide a comprehensive, deep-dive lesson on the algorithm pattern: \"$pattern\".

The lesson must be high-quality, professional, and targeted at software engineers preparing for top-tier tech interviews.

Requirements:
- All content MUST be in English.
- Concept: Explain the core logic of the pattern, when to use it, and why it's efficient.
- Approach: Provide a step-by-step strategy for identifying and solving problems using this pattern.
- Examples: Provide 1-2 clear code examples in JavaScript or Python that demonstrate the pattern in action.
- Complexity Analysis: Explain the typical Time and Space complexity associated with this pattern.
- Tips: Provide 3-5 expert tips or common pitfalls to watch out for.

Return format (JSON ONLY):
{
  \"pattern\": \"$pattern\",
  \"concept\": \"Deep explanation of the concept...\",
  \"approach\": \"Step-by-step strategy...\",
  \"examples\": [
    {\"language\": \"JavaScript\", \"code\": \"// Code example...\"}
  ],
  \"complexity_analysis\": \"Detailed complexity explanation...\",
  \"tips\": [
    \"Expert tip 1\",
    \"Expert tip 2\"
  ]
}";

        return $this->callGemini($systemPrompt);
    }

    public function generateDailyLesson(string $level, string $stack)
    {
        $systemPrompt = "You are a Master English Linguist and Tech Career Coach. Your task is to generate a comprehensive 'Daily Todo' English lesson for a developer at the $level level specializing in $stack.

Requirements:
- Topic: A relevant and engaging technical or professional topic.
- Vocab List: Exactly 10 high-impact vocabulary words or phrases related to the topic.
    - Each item MUST include: 'term', 'definition', 'phrase' (a natural usage example), and 'phrase_vi' (Vietnamese translation of the phrase).
- Grammar Point: Provide one specific, high-impact grammar rule or structure that is commonly used when discussing this topic.
    - It MUST include: 'point' (the name of the rule), 'explanation' (how and why it's used), and 'examples' (2 clear, natural sentences demonstrating the rule).
- Narrative Context: A cohesive, immersive dialogue script between two professional characters (e.g., \"Alex\" and \"Mai\") discussing the topic (approx. 500-600 words). This dialogue MUST naturally incorporate ALL 10 vocabulary words from the list. Use speaker tags (e.g., \"Alex:\", \"Mai:\") at the start of each turn to distinguish the voices.
- Vietnamese Translation: Provide a full, accurate Vietnamese translation of the Narrative Context dialogue.
- All content EXCEPT 'phrase_vi' and 'narrative_context_vi' MUST be in high-quality English.

Return format (JSON ONLY):
{
  \"topic\": \"The main theme of the day\",
  \"vocab_list\": [
    {
      \"term\": \"Vocabulary Term\",
      \"definition\": \"Professional definition in English\",
      \"phrase\": \"A natural example sentence using the term\",
      \"phrase_vi\": \"Bản dịch tiếng Việt của câu ví dụ\"
    }
  ],
  \"grammar_point\": {
    \"point\": \"The grammar rule name\",
    \"explanation\": \"Clear explanation in English\",
    \"examples\": [\"Example sentence 1\", \"Example sentence 2\"]
  },
  \"narrative_context\": \"A long, immersive narrative script that weaves together all 10 terms...\",
  \"narrative_context_vi\": \"Bản dịch tiếng Việt đầy đủ và chính xác của đoạn script trên...\"
}";

        return $this->callGemini($systemPrompt);
    }

    public function lookupVocabulary(string $word)
    {
        $systemPrompt = "You are a Master English Linguist. Create a comprehensive lookup for the English word: \"$word\".
        
        Requirements:
        - Word: The word itself.
        - Phonetic: IPA phonetic spelling.
        - Part of Speech: noun, verb, adjective, etc.
        - Definition: A clear, easy-to-understand definition for an English learner.
        - Example: A natural, modern sentence using the word.
        - Synonyms: 3-5 high-frequency synonyms.
        
        Return format (JSON ONLY):
        {
          \"word\": \"$word\",
          \"phonetic\": \"/.../\",
          \"part_of_speech\": \"...\",
          \"definition\": \"...\",
          \"example\": \"...\",
          \"synonyms\": [\"syn1\", \"syn2\", \"syn3\"]
        }";

        return $this->callGemini($systemPrompt);
    }

    public function summarizeSpeechSession(array $turns, string $topic)
    {
        $transcript = "";
        foreach ($turns as $turn) {
            $role = $turn['role'] === 'user' ? 'Student' : 'Tutor';
            $transcript .= "{$role}: {$turn['text']}\n";
        }

        $systemPrompt = "You are a specialized Language Learning Analyst. Your task is to provide a concise, high-impact summary of a recent English speaking session.
        
        Topic: $topic
        Transcript: 
        $transcript

        Requirements:
        1. Summarize WHAT was discussed or practiced.
        2. Identify SPECIFIC strengths or well-pronounced words.
        3. Identify SPECIFIC areas for improvement (grammar, particular sounds, vocabulary gaps).
        4. The summary MUST be concise (max 100 words) and encouraging.
        
        Return ONLY the summary text.";

        try {
            $response = Http::withHeaders([
                'x-goog-api-key' => $this->apiKey,
                'Content-Type' => 'application/json',
            ])->post($this->baseUrl, [
                'contents' => [['parts' => [['text' => $systemPrompt]]]]
            ]);

            if ($response->successful()) {
                $data = $response->json();
                return $data['candidates'][0]['content']['parts'][0]['text'] ?? "Session completed: $topic.";
            }
        } catch (\Exception $e) {
            Log::error('Summarize Session Error: ' . $e->getMessage());
        }

        return "Session completed: $topic.";
    }

    protected function callGemini(string $prompt)
    {
        try {
            $response = Http::withHeaders([
                'x-goog-api-key' => $this->apiKey,
                'Content-Type' => 'application/json',
            ])->post($this->baseUrl, [
                'contents' => [
                    [
                        'parts' => [
                            ['text' => $prompt]
                        ]
                    ]
                ],
                'generationConfig' => [
                    'responseMimeType' => 'application/json'
                ]
            ]);

            if ($response->failed()) {
                Log::error('Gemini API Error Status: ' . $response->status());
                Log::error('Gemini API Error Body: ' . $response->body());
                return null;
            }

            $data = $response->json();
            $content = $data['candidates'][0]['content']['parts'][0]['text'] ?? null;

            return $content ? json_decode($content, true) : null;
        } catch (\Exception $e) {
            Log::error('Gemini Service Exception: ' . $e->getMessage());
            return null;
        }
    }

}
