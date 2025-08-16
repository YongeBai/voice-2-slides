import { GoogleGenAI } from "@google/genai";
import { Presentation } from "@shared/schema";

const ai = new GoogleGenAI({ 
  apiKey: process.env.GEMINI_API_KEY || process.env.GOOGLE_AI_API_KEY || "" 
});

export async function generatePresentation(audioData: string, mimeType: string): Promise<Presentation> {
  try {
    console.log(`Processing audio with Gemini AI, mimeType: ${mimeType}`);

    const prompt = `You are an expert presentation creator. Your task is to analyze the provided audio, transcribe it, and generate a JSON object for a slide presentation based on the content.

The JSON object must follow this structure exactly:
- It must have a single root key named "slides".
- The value of "slides" must be an array of slide objects.
- Each slide object must have three keys:
  1. "title": a concise string for the slide title.
  2. "bullets": an array of 3-5 short strings.
  3. "speakerNotes": a longer string containing a detailed script for the presenter.

The presentation must contain a minimum of 5 slides, including an introduction, several key points, and a final "Summary & Q&A" slide. Ensure the content flows logically.

Generate only the raw JSON object and nothing else.`;

    const contents = [
      {
        inlineData: {
          data: audioData,
          mimeType: mimeType,
        },
      },
      prompt,
    ];

    const response = await ai.models.generateContent({
      model: "gemini-2.5-flash",
      config: {
        responseMimeType: "application/json",
        responseSchema: {
          type: "object",
          properties: {
            slides: {
              type: "array",
              items: {
                type: "object",
                properties: {
                  title: { type: "string" },
                  bullets: { 
                    type: "array",
                    items: { type: "string" },
                    minItems: 3,
                    maxItems: 5
                  },
                  speakerNotes: { type: "string" }
                },
                required: ["title", "bullets", "speakerNotes"]
              },
              minItems: 5
            }
          },
          required: ["slides"]
        },
      },
      contents: contents,
    });

    const rawJson = response.text;
    console.log(`Received response from Gemini AI`);

    if (!rawJson) {
      throw new Error("Empty response from Gemini AI");
    }

    let presentation: Presentation;
    try {
      presentation = JSON.parse(rawJson);
    } catch (parseError) {
      console.error('Failed to parse JSON response:', rawJson);
      throw new Error(`Invalid JSON response from Gemini AI: ${parseError instanceof Error ? parseError.message : 'Unknown parsing error'}`);
    }

    // Validate the structure
    if (!presentation.slides || !Array.isArray(presentation.slides)) {
      throw new Error("Invalid response structure: missing or invalid slides array");
    }

    if (presentation.slides.length < 5) {
      throw new Error(`Insufficient slides generated: expected at least 5, got ${presentation.slides.length}`);
    }

    // Validate each slide
    for (let i = 0; i < presentation.slides.length; i++) {
      const slide = presentation.slides[i];
      if (!slide.title || typeof slide.title !== 'string') {
        throw new Error(`Invalid slide ${i + 1}: missing or invalid title`);
      }
      if (!slide.bullets || !Array.isArray(slide.bullets) || slide.bullets.length < 3) {
        throw new Error(`Invalid slide ${i + 1}: missing or insufficient bullet points`);
      }
      if (!slide.speakerNotes || typeof slide.speakerNotes !== 'string') {
        throw new Error(`Invalid slide ${i + 1}: missing or invalid speaker notes`);
      }
    }

    console.log(`Successfully generated presentation with ${presentation.slides.length} slides`);
    return presentation;

  } catch (error) {
    console.error('Error in generatePresentation:', error);
    
    if (error instanceof Error) {
      // Re-throw known errors with context
      if (error.message.includes('API key')) {
        throw new Error('Gemini API key is missing or invalid. Please check your configuration.');
      }
      if (error.message.includes('quota') || error.message.includes('rate limit')) {
        throw new Error('API rate limit exceeded. Please try again later.');
      }
      if (error.message.includes('Invalid JSON') || error.message.includes('Invalid response structure')) {
        throw error; // Re-throw validation errors as-is
      }
      throw new Error(`Failed to generate presentation: ${error.message}`);
    }
    
    throw new Error('An unexpected error occurred while generating the presentation');
  }
}
