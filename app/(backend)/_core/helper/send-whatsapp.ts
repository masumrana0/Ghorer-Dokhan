type WhatsAppPayload = {
  to: string;
  message: string;
};

const normalizeWhatsAppNumber = (value: string) => {
  const raw = value.replace(/\s+/g, "");

  if (raw.startsWith("+")) return raw;
  if (raw.startsWith("05")) return `+966${raw.slice(1)}`;
  if (raw.startsWith("966")) return `+${raw}`;

  return raw;
};

const sendViaTwilio = async ({ to, message }: WhatsAppPayload) => {
  const accountSid = process.env.TWILIO_ACCOUNT_SID;
  const authToken = process.env.TWILIO_AUTH_TOKEN;
  const from = process.env.TWILIO_WHATSAPP_FROM;

  if (!accountSid || !authToken || !from) {
    console.error("Twilio WhatsApp config missing");
    return false;
  }

  const normalized = normalizeWhatsAppNumber(to);
  if (!normalized.startsWith("+")) {
    console.error("Invalid WhatsApp number", to);
    return false;
  }

  const url = `https://api.twilio.com/2010-04-01/Accounts/${accountSid}/Messages.json`;
  const body = new URLSearchParams({
    From: `whatsapp:${from}`,
    To: `whatsapp:${normalized}`,
    Body: message,
  });

  const authHeader = Buffer.from(`${accountSid}:${authToken}`).toString("base64");

  const response = await fetch(url, {
    method: "POST",
    headers: {
      Authorization: `Basic ${authHeader}`,
      "Content-Type": "application/x-www-form-urlencoded",
    },
    body,
  });

  if (!response.ok) {
    const errorText = await response.text();
    console.error("Twilio WhatsApp error", response.status, errorText);
    return false;
  }

  return true;
};

const sendViaMeta = async ({ to, message }: WhatsAppPayload) => {
  const phoneNumberId = process.env.WHATSAPP_PHONE_NUMBER_ID;
  const accessToken = process.env.WHATSAPP_ACCESS_TOKEN;

  if (!phoneNumberId || !accessToken) {
    console.error("Meta WhatsApp config missing");
    return false;
  }

  const normalized = normalizeWhatsAppNumber(to);
  if (!normalized.startsWith("+")) {
    console.error("Invalid WhatsApp number", to);
    return false;
  }

  const url = `https://graph.facebook.com/v19.0/${phoneNumberId}/messages`;

  const response = await fetch(url, {
    method: "POST",
    headers: {
      Authorization: `Bearer ${accessToken}`,
      "Content-Type": "application/json",
    },
    body: JSON.stringify({
      messaging_product: "whatsapp",
      to: normalized.replace("+", ""),
      type: "text",
      text: { body: message },
    }),
  });

  if (!response.ok) {
    const errorText = await response.text();
    console.error("Meta WhatsApp error", response.status, errorText);
    return false;
  }

  return true;
};

export const sendWhatsAppMessage = async (payload: WhatsAppPayload) => {
  const provider = process.env.WHATSAPP_PROVIDER || "twilio";

  if (provider === "meta") {
    return sendViaMeta(payload);
  }

  return sendViaTwilio(payload);
};
