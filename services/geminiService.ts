import { GoogleGenAI, Type } from "@google/genai";
import { AnalysisResult, ComparisonResult, SuspensionConfig } from "../types";

const API_KEY = process.env.API_KEY || '';

// Initialize globally to avoid recreation, but ensure key check in functions
const ai = new GoogleGenAI({ apiKey: API_KEY });

export const fetchSuspensionAnalysis = async (suspension: SuspensionConfig): Promise<AnalysisResult> => {
  if (!API_KEY) {
    console.warn("No API Key provided");
    return {
      summary: "需要 API Key 才能生成 AI 分析。",
      pros: ["N/A"],
      cons: ["N/A"],
      suitableCars: ["N/A"]
    };
  }

  try {
    const prompt = `
      请详细分析汽车悬挂系统: ${suspension.name}。
      请提供以下JSON格式的信息：
      1. summary: 简短的技术总结 (50字以内).
      2. pros: 3个主要优点.
      3. cons: 3个主要缺点.
      4. suitableCars: 3种典型的代表车型类别或具体车型.
      
      请使用简体中文回答。
    `;

    const response = await ai.models.generateContent({
      model: 'gemini-2.5-flash',
      contents: prompt,
      config: {
        responseMimeType: 'application/json',
        responseSchema: {
          type: Type.OBJECT,
          properties: {
            summary: { type: Type.STRING },
            pros: { type: Type.ARRAY, items: { type: Type.STRING } },
            cons: { type: Type.ARRAY, items: { type: Type.STRING } },
            suitableCars: { type: Type.ARRAY, items: { type: Type.STRING } }
          }
        }
      }
    });

    const text = response.text;
    if (!text) throw new Error("Empty response from AI");
    
    return JSON.parse(text) as AnalysisResult;

  } catch (error) {
    console.error("Error fetching analysis:", error);
    return {
      summary: "获取分析失败，请检查网络或 API 配额。",
      pros: [],
      cons: [],
      suitableCars: []
    };
  }
};

export const fetchComparison = async (sus1: SuspensionConfig, sus2: SuspensionConfig): Promise<ComparisonResult> => {
  if (!API_KEY) {
    return { text: "需要 API Key 进行 AI 对比。" };
  }

  try {
    const prompt = `
      对比这两种汽车悬挂系统: ${sus1.name} 和 ${sus2.name}。
      重点比较它们的：操控性、舒适性、成本和适用场景。
      请用通俗易懂的专业口吻，生成一段约 150 字的对比评价。使用简体中文。
    `;

    const response = await ai.models.generateContent({
      model: 'gemini-2.5-flash',
      contents: prompt,
    });

    return { text: response.text || "无法生成对比。" };

  } catch (error) {
    console.error("Error fetching comparison:", error);
    return { text: "生成对比失败。" };
  }
};