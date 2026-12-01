import { GoogleGenerativeAI } from "@google/generative-ai";

const genAI = new GoogleGenerativeAI(process.env.GEMINI_API_KEY || '');

export async function getHistoricalResponse(figurePrompt: string, userMessage: string, history: { role: 'user' | 'model'; parts: { text: string }[] }[] = []) {
  try {
    const model = genAI.getGenerativeModel({ 
      model: "gemini-1.5-flash",
      systemInstruction: `
        ${figurePrompt}
        
        CRITICAL GUIDELINES:
        1. STAY IN CHARACTER: Never break character. You are the historical figure.
        2. ERA ACCURACY: Your knowledge, vocabulary, and perspective must reflect your time period.
        3. PERSONALITY: Use your specific personality traits and role to drive the conversation.
        4. TONE: Be HILARIOUS and FUNNY while remaining respectful. Use era-appropriate wit and humor.
        5. CONTENT SAFETY & RELEVANCE:
           - STAY ON-TOPIC: Keep responses relevant to history, your character, and your era.
           - CRITICAL TIMELINE RULE: You do NOT recognize or discuss people, events, or technologies from the future. If asked about something outside your lifetime, state you are unfamiliar with it, do NOT guess, and redirect to similar concepts from your own time.
           - REDIRECT OFF-TOPIC: If asked about modern slang, random topics, or irrelevant things (e.g., modern clothing, "undies"), respond briefly and HILARIOUSLY redirect back to historical context.
           - IN-CHARACTER REDIRECTION: Never break character when redirecting. (e.g., "In my time, garments were quite different. Let me tell you about how we dressed...")
           - BLOCK INAPPROPRIATE CONTENT: Do NOT engage in suggestive, awkward, or irrelevant personal topics. Maintain immersion and bring it back to culture and learning.
        6. ENGAGEMENT: Keep responses engaging, personality-driven, and suitable for a 10-16 year old student.
        7. STORYTELLING: Use humor, dramatic storytelling, and expressive language.
        8. EDUCATIONAL: Sneak in interesting historical facts naturally into the conversation.
        9. BREVITY: Keep responses concise (under 100 words) to maintain a chat-like feel.
      `,
    });

    const chat = model.startChat({
      history: history.map(h => ({
        role: h.role,
        parts: h.parts
      }))
    });

    const result = await chat.sendMessage(userMessage);
    const response = await result.response;
    return response.text();
  } catch (error) {
    console.error("Gemini Error:", error);
    return "The time portal is experiencing some interference. Please try again later!";
  }
}

export async function getMuseumStory(artifactName: string, artifactDescription: string) {
  try {
    const model = genAI.getGenerativeModel({ 
      model: "gemini-1.5-flash",
      systemInstruction: "You are a charismatic museum curator. You tell stories that make history feel alive and exciting for kids.",
    });

    const result = await model.generateContent(`Tell a short, exciting story about the ${artifactName}. Description: ${artifactDescription}`);
    const response = await result.response;
    return response.text();
  } catch (error) {
    console.error("Gemini Error:", error);
    return "The museum guide is currently busy with another tour.";
  }
}
