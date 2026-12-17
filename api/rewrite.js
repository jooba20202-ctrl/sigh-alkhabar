export default async function handler(req, res) {
  if (req.method !== "POST") {
    return res.status(405).json({ error: "Method not allowed" });
  }

  try {
    const { text, type } = req.body || {};

    if (!text || !text.trim()) {
      return res.status(400).json({
        error: "اكتب معلومات الخبر أولاً"
      });
    }

    const prompt = `
أنت محرر أخبار عربي محترف.

مهمتك تحويل المعلومات الخام التي يكتبها المستخدم إلى خبر عربي واضح واحترافي.

القواعد:
- لا تخترع أي معلومة غير موجودة في النص.
- لا تضف أسماء أو أرقام أو تفاصيل من عندك.
- حافظ على الحقائق كما وردت.
- استخدم لغة صحفية واضحة ومختصرة.
- إذا كانت المعلومة غير مؤكدة، لا تجعلها مؤكدة.
- أخرج العنوان أولاً ثم نص الخبر.
- لا تستخدم مقدمات مثل "بالطبع" أو "إليك الخبر".

نوع الصياغة:
${type || "خبر عادي"}

المعلومات الخام:
${text}
`;

    const response = await fetch("https://api.openai.com/v1/responses", {
      method: "POST",
      headers: {
        "Content-Type": "application/json",
        "Authorization": `Bearer ${process.env.OPENAI_API_KEY}`
      },
      body: JSON.stringify({
        model: "gpt-6.3-astra",
        input: prompt
      })
    });

    const data = await response.json();

    if (!response.ok) {
      return res.status(response.status).json({
        error: data?.error?.message || "حدث خطأ في خدمة الذكاء الاصطناعي"
      });
    }

    let result = "";

    if (data.output_text) {
      result = data.output_text;
    } else if (Array.isArray(data.output)) {
      result = data.output
        .flatMap(item => item.content || [])
        .filter(item => item.type === "output_text")
        .map(item => item.text)
        .join("\n");
    }

    if (!result) {
      return res.status(500).json({
        error: "لم يتم الحصول على نتيجة"
      });
    }

    return res.status(200).json({
      result
    });

  } catch (error) {
    return res.status(500).json({
      error: "حدث خطأ في الخادم"
    });
  }
}
