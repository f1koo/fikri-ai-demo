import dotenv from "dotenv";
dotenv.config();
console.log("🔥 SERVER FILE LOADED");


import express from "express";
import OpenAI from "openai";

const app = express();
app.use(express.json());
app.use(express.static("public"));

const client = new OpenAI({
  apiKey: process.env.OPENAI_API_KEY
});

const allowedLanguages = {
  python: "Python",
  javascript: "JavaScript",
  java: "Java",
  cpp: "C++",
  php: "PHP",
  csharp: "C#",
  go: "Go",
  flutter: "Flutter (Dart)",
  html: "HTML",
  css: "CSS"
};

function detectLanguageFromCode(code) {
  if (code.includes("def ") && code.includes("print(")) return "python";
  if (code.includes("<?php")) return "php";
  if (code.includes("#include")) return "cpp";
  if (code.includes("public static void main")) return "java";
  if (code.includes("console.log")) return "javascript";
  if (code.includes("void main()") && code.includes("print(")) return "flutter"; // Dart
  if (code.includes("<html")) return "html";
  if (code.includes("{") && code.includes("color:")) return "css";
  return "unknown";
}

app.post("/analyze", async (req, res) => {
  let { code, error, language } = req.body;
  
language = typeof language === "string" ? language.toLowerCase() : "";

  console.log("===== DEBUG START =====");
  console.log("LANGUAGE FROM FRONTEND:", language);
  console.log("DETECTED FROM CODE:", detectLanguageFromCode(code));
  console.log("===== DEBUG END =====");

  if (!allowedLanguages[language]) {
    return res.status(400).json({
      error: "Language tidak disokong. Sila pilih dari senarai yang disediakan."
    });
  }

  const detectedLanguage = detectLanguageFromCode(code);

  if (
    detectedLanguage !== "unknown" &&
    detectedLanguage !== language
  ) {
    return res.status(400).json({
      error: `Language mismatch detected. Anda pilih ${allowedLanguages[language]}, tetapi kod kelihatan seperti ${allowedLanguages[detectedLanguage]}.`
    });
  }

  const prompt = `
You are a friendly programming tutor.

IMPORTANT:
- Respond in ENGLISH only.
- Use very simple words that a beginner can understand.

TASK:
1. Explain why the error happens in a simple way.
2. Provide the FULL corrected code.
3. CLEARLY mark every line that was changed.
4. Add a comment marker at the end of each changed line:
   - Use "# CHANGED" for Python
   - Use "// CHANGED" for JavaScript, Java, C++, Dart
5. Do NOT mark unchanged lines.

RULES:
- Show the full fixed code.
- Do NOT show the original code again.
- Make sure changed lines are very easy to spot.


Language: ${allowedLanguages[language]}

Code:
${code}

Error Message:
${error}

OUTPUT FORMAT (STRICT MUST FOLLOW):

1) Simple Explanation:

- <explain in simple beginner-friendly english words>

2) Fixed Code (changed lines are marked):

<full corrected code with CHANGED markers>

`;

  try {
    const response = await client.responses.create({
      model: "gpt-5-nano",
      input: prompt
    });

    res.json({
      result: response.output_text,
      detectedLanguage:
        detectedLanguage === "unknown"
          ? "Unable to confidently detect language"
          : allowedLanguages[detectedLanguage]
    });
  } catch (err) {
    res.status(500).json({
      error: "AI processing failed",
      detail: err.message
    });
  }
});


app.post("/convert", async (req, res) => {
  const { fromLanguage, toLanguage, code } = req.body;

  if (!fromLanguage || !toLanguage || !code) {
    return res.status(400).json({
      error: "Missing required fields"
    });
  }

  if (!allowedLanguages[fromLanguage] || !allowedLanguages[toLanguage]) {
    return res.status(400).json({
      error: "Selected language is not supported"
    });
  }

  if (fromLanguage === toLanguage) {
    return res.status(400).json({
      error: "Source and target languages must be different"
    });
  }

  const prompt = `
You are a professional programming language translator.

Convert this ${allowedLanguages[fromLanguage]} code into ${allowedLanguages[toLanguage]}.

Rules:
- Keep logic exactly the same
- Output ONLY the converted code
- No explanation
- No markdown

Code:
${code}
`;

  try {
    const response = await client.responses.create({
      model: "gpt-5-nano",
      input: prompt
    });

    res.json({
      result: response.output_text
    });
  } catch (err) {
    res.status(500).json({
      error: "Code conversion failed",
      detail: err.message
    });
  }
});


app.listen(3000, () => {
  console.log("✅ Server running at http://localhost:3000");
});
