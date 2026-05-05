import { GoogleGenAI, Type } from "@google/genai";

const ai = new GoogleGenAI({ apiKey: process.env.GEMINI_API_KEY });

export async function parseWhatsAppOrder(text: string) {
  const response = await ai.models.generateContent({
    model: "gemini-3-flash-preview",
    contents: `Extract order details from this WhatsApp message. Return a JSON object with:
    - customerName (string)
    - customerPhone (string or null)
    - items (array of objects with productName, quantity, approxPrice)
    
    Message: "${text}"`,
    config: {
      responseMimeType: "application/json",
      responseSchema: {
        type: Type.OBJECT,
        properties: {
          customerName: { type: Type.STRING },
          customerPhone: { type: Type.STRING, nullable: true },
          items: {
            type: Type.ARRAY,
            items: {
              type: Type.OBJECT,
              properties: {
                productName: { type: Type.STRING },
                quantity: { type: Type.NUMBER },
                approxPrice: { type: Type.NUMBER }
              },
              required: ["productName", "quantity"]
            }
          }
        },
        required: ["customerName", "items"]
      }
    }
  });

  return JSON.parse(response.text || "{}");
}
