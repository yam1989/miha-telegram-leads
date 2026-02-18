import express from "express";
import cors from "cors";

const app = express();
app.use(express.json({ limit: "256kb" }));
app.use(cors());

app.get("/health", (_req, res) => res.json({ ok: true }));

app.post("/lead", async (req, res) => {
  try {
    const { firstName, lastName, phone, lang, pageUrl, secret } = req.body || {};

    const expectedSecret = process.env.LEAD_SECRET;
    if (expectedSecret && secret !== expectedSecret) {
      return res.status(401).json({ ok: false, error: "unauthorized" });
    }

    if (!firstName || !phone) {
      return res.status(400).json({ ok: false, error: "firstName and phone are required" });
    }

    const token = process.env.TELEGRAM_BOT_TOKEN;
    const chatId = process.env.TELEGRAM_CHAT_ID;

    if (!token || !chatId) {
      return res.status(500).json({ ok: false, error: "missing TELEGRAM_BOT_TOKEN or TELEGRAM_CHAT_ID" });
    }

    const message = `📝 Новая заявка с сайта MIHA
👤 Имя: ${firstName} ${lastName || ""}
📞 Телефон: ${phone}
🌐 Язык: ${lang || "unknown"}
🔗 Страница: ${pageUrl || "unknown"}`;

    const tgRes = await fetch(`https://api.telegram.org/bot${token}/sendMessage`, {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({
        chat_id: chatId,
        text: message
      })
    });

    const tgJson = await tgRes.json();

    if (!tgRes.ok || !tgJson.ok) {
      return res.status(502).json({ ok: false, error: "telegram_failed", details: tgJson });
    }

    return res.json({ ok: true });
  } catch (e) {
    return res.status(500).json({ ok: false, error: "server_error" });
  }
});

const port = Number(process.env.PORT || 8080);
app.listen(port, () => console.log(`Server listening on ${port}`));
