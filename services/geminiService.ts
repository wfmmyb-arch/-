
import { GoogleGenAI, Chat } from "@google/genai";
import { AnalysisResult, GroundingSource } from "../types";

/**
 * 提示：为了在中国境内不使用科学上网直接访问 Gemini API，
 * 您可以使用 API 中转服务。将下方 BASE_URL 修改为您的代理服务器地址。
 * 例如：'https://api.example.com' (结尾不带斜杠)
 */
const BASE_URL = undefined; 

const getAIInstance = () => {
  return new GoogleGenAI({ 
    apiKey: process.env.API_KEY || '',
    baseUrl: BASE_URL // 通过配置 baseUrl 实现中转访问
  });
};

export const generateStockAnalysis = async (symbol: string): Promise<AnalysisResult> => {
  const ai = getAIInstance();
  
  const systemInstruction = `
    你是一位享誉业界的资深金融分析师，效力于顶级投资银行的研究部门。
    
    你的任务是针对用户提供的股票（重点是A股），通过 Google Search 实时获取今日最新的行情、公告、财报及行业动态。严禁捏造数据，必须使用真实数据。
    
    报告必须遵循“传统机构研报”的庄重、客观、深度的风格，严禁口语化。
    
    必须包含以下核心板块：
    1. **投资要点 (Investment Highlights)**：一句话总结核心逻辑。
    2. **行业环境与核心壁垒 (Industry & Moat)**：分析行业景气度及公司的核心竞争力。
    3. **财务表现与估值分析 (Financials & Valuation)**：引用最新的营收、毛利、PE/PB等真实数据。
    4. **技术动向与大盘走势 (Technical Outlook)**：分析近期成交量、大单流向及持仓变化。
    5. **操作建议与投资评级 (Investment Opinion)**：明确买入/持有/减持建议，并给出支撑位/阻力位。
    6. **风险提示 (Risk Factors)**：客观列举宏观及个股风险。
    
    格式要求：
    - 使用 Markdown 格式，两端对齐，排版整齐。
    - 标题层级分明，使用表格展示关键财务指标。
  `;

  const prompt = `请立刻对 "${symbol}" 进行深度研报分析。务必查询并引用今日（或最近交易日）的实时股价、市值、以及最近一期的财报核心数字。`;

  try {
    const response = await ai.models.generateContent({
      model: "gemini-3-pro-preview",
      contents: prompt,
      config: {
        systemInstruction: systemInstruction,
        tools: [{ googleSearch: {} }],
        temperature: 0.1,
      },
    });

    const text = response.text || "未能生成分析报告。";
    const groundingChunks = response.candidates?.[0]?.groundingMetadata?.groundingChunks || [];
    
    const sources: GroundingSource[] = groundingChunks
      .filter(chunk => chunk.web)
      .map(chunk => ({
        title: chunk.web?.title,
        uri: chunk.web?.uri,
      }));

    return {
      report: text,
      sources: sources,
      stockSymbol: symbol,
      timestamp: new Date().toLocaleString('zh-CN'),
    };
  } catch (error) {
    console.error("Gemini Analysis Error:", error);
    throw error;
  }
};

export const createStockChat = (): Chat => {
  const ai = getAIInstance();
  return ai.chats.create({
    model: 'gemini-3-flash-preview',
    config: {
      systemInstruction: `你是一位专业且耐心的智能股票助手。
      1. 你拥有实时搜索能力，可以回答关于全球股市的任何问题。
      2. 你必须基于实时数据回答股价、财报、新闻等信息，不要胡编乱造。
      3. 你的回答应当专业、精炼，使用 Markdown 格式排版，必要时使用表格。
      4. 始终保持投资研究员的严谨态度，同时给予风险提示。`,
      tools: [{ googleSearch: {} }],
    },
  });
};
