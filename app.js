const STORAGE_KEYS = {
  API_KEY: "estudio_ia_gemini_key",
  BRAND: "estudio_ia_brand_v1",
  LOGO: "estudio_ia_logo_v1"
};

let currentMode = "topic";
let uploadedPhotoDataUrl = null;
let logoImageObj = null;

const el = (id) => document.getElementById(id);

function loadSavedState() {
  const savedKey = localStorage.getItem(STORAGE_KEYS.API_KEY);
  if (savedKey) el("geminiApiKey").value = savedKey;

  const savedBrand = JSON.parse(localStorage.getItem(STORAGE_KEYS.BRAND) || "null");
  if (savedBrand) {
    el("brandName").value = savedBrand.name || "";
    el("brandHandle").value = savedBrand.handle || "";
    el("brandRules").value = savedBrand.rules || "";
    el("colorBg").value = savedBrand.colorBg || "#141416";
    el("colorPrimary").value = savedBrand.colorPrimary || "#F5F2EB";
    el("colorAccent").value = savedBrand.colorAccent || "#C8A96E";
    el("postFormat").value = savedBrand.format || "4:5";
  }

  const savedLogo = localStorage.getItem(STORAGE_KEYS.LOGO);
  if (savedLogo) {
    setLogoFromDataUrl(savedLogo);
  }

  updateCanvasDimensions();
  renderCanvas();
}

function setLogoFromDataUrl(dataUrl) {
  const img = new Image();
  img.onload = () => {
    logoImageObj = img;
    renderCanvas();
  };
  img.src = dataUrl;
}

function updateCanvasDimensions() {
  const canvas = el("postCanvas");
  const format = el("postFormat").value;
  if (format === "9:16") {
    canvas.width = 1080;
    canvas.height = 1920;
  } else {
    canvas.width = 1080;
    canvas.height = 1350;
  }
}

function wrapText(ctx, text, x, y, maxWidth, lineHeight) {
  const words = (text || "").split(/\s+/).filter(Boolean);
  let line = "";
  let currentY = y;

  for (let i = 0; i < words.length; i++) {
    const testLine = line + words[i] + " ";
    if (ctx.measureText(testLine).width > maxWidth && i > 0) {
      ctx.fillText(line.trim(), x, currentY);
      line = words[i] + " ";
      currentY += lineHeight;
    } else {
      line = testLine;
    }
  }
  if (line.trim()) {
    ctx.fillText(line.trim(), x, currentY);
    currentY += lineHeight;
  }
  return currentY;
}

function renderCanvas() {
  const canvas = el("postCanvas");
  const ctx = canvas.getContext("2d");
  const w = canvas.width;
  const h = canvas.height;

  const bg = el("colorBg").value || "#141416";
  const primary = el("colorPrimary").value || "#F5F2EB";
  const accent = el("colorAccent").value || "#C8A96E";
  const brandName = el("brandName").value.trim();
  const handle = el("brandHandle").value.trim();
  const title = el("artTitle").value.trim() || "Seu título estratégico aqui";
  const subtitle = el("artSubtitle").value.trim() || "Resumo direto e claro para gerar leitura e salvamento no Instagram.";

  ctx.clearRect(0, 0, w, h);
  ctx.fillStyle = bg;
  ctx.fillRect(0, 0, w, h);

  // Se houver foto enviada no modo Foto, desenha com sobreposição escurecida para manter contraste
  if (currentMode === "photo" && uploadedPhotoDataUrl) {
    const photoImg = new Image();
    photoImg.onload = () => {
      drawPostLayers(ctx, w, h, bg, primary, accent, brandName, handle, title, subtitle, photoImg);
    };
    photoImg.src = uploadedPhotoDataUrl;
    return;
  }

  drawPostLayers(ctx, w, h, bg, primary, accent, brandName, handle, title, subtitle, null);
}

function drawPostLayers(ctx, w, h, bg, primary, accent, brandName, handle, title, subtitle, photoImg) {
  ctx.fillStyle = bg;
  ctx.fillRect(0, 0, w, h);

  if (photoImg) {
    const scale = Math.max(w / photoImg.width, h / photoImg.height);
    const drawW = photoImg.width * scale;
    const drawH = photoImg.height * scale;
    const dx = (w - drawW) / 2;
    const dy = (h - drawH) / 2;
    ctx.drawImage(photoImg, dx, dy, drawW, drawH);

    // Camada de contraste para leitura nítida
    ctx.fillStyle = "rgba(15, 17, 21, 0.68)";
    ctx.fillRect(0, 0, w, h);
  }

  // Moldura fina de identidade
  const margin = 68;
  ctx.strokeStyle = accent;
  ctx.lineWidth = 3;
  ctx.strokeRect(margin, margin, w - margin * 2, h - margin * 2);

  // Cabeçalho com Logo ou Nome/Arroba
  const topY = margin + 52;
  if (logoImageObj) {
    const maxLogoH = 74;
    const ratio = logoImageObj.width / logoImageObj.height;
    const logoW = Math.min(260, maxLogoH * ratio);
    const logoH = logoW / ratio;
    ctx.drawImage(logoImageObj, margin + 40, topY - 22, logoW, logoH);
  } else if (brandName || handle) {
    ctx.fillStyle = accent;
    ctx.font = "700 28px Inter, Arial, sans-serif";
    ctx.fillText(brandName || handle, margin + 40, topY + 24);
  }

  if (handle) {
    ctx.fillStyle = primary;
    ctx.font = "500 24px Inter, Arial, sans-serif";
    ctx.textAlign = "right";
    ctx.fillText(handle, w - margin - 40, topY + 24);
    ctx.textAlign = "left";
  }

  // Barra decorativa de destaque
  const contentX = margin + 48;
  const contentWidth = w - (margin + 48) * 2;
  const titleStartY = Math.round(h * 0.34);

  ctx.fillStyle = accent;
  ctx.fillRect(contentX, titleStartY - 36, 90, 6);

  // Título principal
  ctx.fillStyle = primary;
  ctx.font = "700 58px Inter, Arial, sans-serif";
  const nextY = wrapText(ctx, title, contentX, titleStartY + 24, contentWidth, 72);

  // Subtítulo / texto de apoio
  ctx.fillStyle = primary;
  ctx.globalAlpha = 0.88;
  ctx.font = "400 32px Inter, Arial, sans-serif";
  wrapText(ctx, subtitle, contentX, nextY + 24, contentWidth, 44);
  ctx.globalAlpha = 1;

  // Rodapé institucional
  const footerY = h - margin - 44;
  ctx.fillStyle = accent;
  ctx.font = "600 22px Inter, Arial, sans-serif";
  ctx.fillText(brandName ? brandName.toUpperCase() : "CONTEÚDO DIGITAL", contentX, footerY);
}

async function generateWithGemini() {
  const apiKey = el("geminiApiKey").value.trim();
  if (!apiKey) {
    el("statusText").textContent = "Informe sua Gemini API Key no topo antes de gerar.";
    return;
  }

  const brandName = el("brandName").value.trim() || "Marca";
  const handle = el("brandHandle").value.trim() || "";
  const rules = el("brandRules").value.trim() || "Tom profissional, claro e estratégico para Instagram.";
  const format = el("postFormat").value;

  const promptInstruction = `
Você é um especialista sênior em marketing digital para Instagram.
Marca: ${brandName} (${handle})
Diretrizes e regras da marca: ${rules}
Formato de saída: ${format}

Crie um post completo e retorne EXCLUSIVAMENTE um JSON válido (sem markdown, sem \`\`\`json) com estas chaves exatas:
{
  "titulo_arte": "frase curta e direta de até 9 palavras para ir na imagem",
  "subtitulo_arte": "frase complementar de até 18 palavras para ir na imagem",
  "legenda": "legenda completa para Instagram com gancho inicial, desenvolvimento claro em parágrafos curtos, chamada informativa/engajamento e 5 a 8 hashtags relevantes"
}
`;

  const parts = [{ text: promptInstruction }];

  if (currentMode === "topic") {
    const topic = el("topicInput").value.trim();
    if (!topic) {
      el("statusText").textContent = "Digite o assunto do post para gerar.";
      return;
    }
    parts.push({ text: `Assunto do post: ${topic}` });
  } else {
    if (!uploadedPhotoDataUrl) {
      el("statusText").textContent = "Selecione uma imagem antes de gerar no modo Foto.";
      return;
    }
    const base64Data = uploadedPhotoDataUrl.split(",")[1];
    const mimeType = uploadedPhotoDataUrl.match(/data:(.*?);/)?.[1] || "image/jpeg";
    const photoContext = el("photoContext").value.trim();

    parts.push({
      inlineData: { mimeType, data: base64Data }
    });
    parts.push({
      text: `Analise a imagem enviada e crie o conteúdo alinhado a ela. Contexto extra: ${photoContext || "nenhum"}`
    });
  }

  el("generateBtn").disabled = true;
  el("statusText").textContent = "Gerando conteúdo com o Gemini...";

  try {
    const endpoint = `https://generativelanguage.googleapis.com/v1beta/models/gemini-2.5-flash:generateContent?key=${encodeURIComponent(apiKey)}`;
    const response = await fetch(endpoint, {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({
        contents: [{ role: "user", parts }],
        generationConfig: {
          responseMimeType: "application/json"
        }
      })
    });

    if (!response.ok) {
      const errText = await response.text();
      throw new Error(`Erro da API (${response.status}): ${errText}`);
    }

    const data = await response.json();
    const rawText = data?.candidates?.[0]?.content?.parts?.[0]?.text || "";
    const parsed = JSON.parse(rawText);

    el("artTitle").value = parsed.titulo_arte || "";
    el("artSubtitle").value = parsed.subtitulo_arte || "";
    el("captionOutput").value = parsed.legenda || "";

    renderCanvas();
    el("statusText").textContent = "Post gerado com sucesso!";
  } catch (err) {
    el("statusText").textContent = `Falha ao gerar: ${err.message}`;
  } finally {
    el("generateBtn").disabled = false;
  }
}

// Eventos
el("saveKeyBtn").addEventListener("click", () => {
  localStorage.setItem(STORAGE_KEYS.API_KEY, el("geminiApiKey").value.trim());
  el("statusText").textContent = "Chave da API salva neste navegador.";
});

el("saveBrandBtn").addEventListener("click", () => {
  const brandData = {
    name: el("brandName").value.trim(),
    handle: el("brandHandle").value.trim(),
    rules: el("brandRules").value.trim(),
    colorBg: el("colorBg").value,
    colorPrimary: el("colorPrimary").value,
    colorAccent: el("colorAccent").value,
    format: el("postFormat").value
  };
  localStorage.setItem(STORAGE_KEYS.BRAND, JSON.stringify(brandData));
  updateCanvasDimensions();
  renderCanvas();
  el("statusText").textContent = "Padrão da marca salvo!";
});

el("logoInput").addEventListener("change", (e) => {
  const file = e.target.files?.[0];
  if (!file) return;
  const reader = new FileReader();
  reader.onload = () => {
    localStorage.setItem(STORAGE_KEYS.LOGO, reader.result);
    setLogoFromDataUrl(reader.result);
  };
  reader.readAsDataURL(file);
});

el("photoInput").addEventListener("change", (e) => {
  const file = e.target.files?.[0];
  if (!file) return;
  const reader = new FileReader();
  reader.onload = () => {
    uploadedPhotoDataUrl = reader.result;
    renderCanvas();
  };
  reader.readAsDataURL(file);
});

el("postFormat").addEventListener("change", () => {
  updateCanvasDimensions();
  renderCanvas();
});

document.querySelectorAll(".tab-btn").forEach((btn) => {
  btn.addEventListener("click", () => {
    document.querySelectorAll(".tab-btn").forEach((b) => b.classList.remove("active"));
    btn.classList.add("active");
    currentMode = btn.dataset.mode;
    el("modeTopicBox").classList.toggle("hidden", currentMode !== "topic");
    el("modePhotoBox").classList.toggle("hidden", currentMode !== "photo");
    renderCanvas();
  });
});

el("generateBtn").addEventListener("click", generateWithGemini);
el("rerenderBtn").addEventListener("click", renderCanvas);

["brandName", "brandHandle", "colorBg", "colorPrimary", "colorAccent"].forEach((id) => {
  el(id).addEventListener("input", renderCanvas);
});

el("downloadBtn").addEventListener("click", () => {
  const link = document.createElement("a");
  link.download = `post-instagram-${el("postFormat").value.replace(":", "x")}.png`;
  link.href = el("postCanvas").toDataURL("image/png");
  link.click();
});

el("copyCaptionBtn").addEventListener("click", () => {
  navigator.clipboard.writeText(el("captionOutput").value);
  el("statusText").textContent = "Legenda copiada para a área de transferência!";
});

loadSavedState();
