// content.js
console.log("✅ Content script loaded on Google Meet.");

let recognition;
let interactMode = false;
let isAISpeaking = false;
let typingInterval;
let lastSentTranscript = "";

// ---------- Floating launcher button (UI unchanged) ----------
const aiBtn = document.createElement("button");
aiBtn.innerText = "AI Assistant";
Object.assign(aiBtn.style, {
  position: "fixed",
  bottom: "20px",
  right: "20px",
  zIndex: "9999",
  padding: "12px 18px",
  background: "linear-gradient(135deg, #4285F4, #34A853)",
  color: "white",
  border: "none",
  borderRadius: "50px",
  cursor: "pointer",
  fontWeight: "bold",
  boxShadow: "0 4px 15px rgba(0,0,0,0.25)",
  fontSize: "14px",
  transition: "all 0.3s ease",
});
aiBtn.onmouseover = () => (aiBtn.style.opacity = "0.85");
aiBtn.onmouseout = () => (aiBtn.style.opacity = "1");
document.body.appendChild(aiBtn);

// ---------- Open the chat box (build UI) ----------
aiBtn.addEventListener("click", () => {
  if (document.getElementById("aiChatBox")) return;

  const box = document.createElement("div");
  box.id = "aiChatBox";
  Object.assign(box.style, {
    position: "fixed",
    bottom: "80px",
    right: "20px",
    width: "340px",
    height: "500px",
    background: "#ffffff",
    border: "1px solid #e0e0e0",
    borderRadius: "16px",
    boxShadow: "0 8px 25px rgba(0,0,0,0.2)",
    display: "flex",
    flexDirection: "column",
    zIndex: "10000",
    overflow: "hidden",
    fontFamily: "'Segoe UI', Roboto, sans-serif",
    animation: "fadeIn 0.3s ease-in-out",
  });

  // header
  const header = document.createElement("div");
  Object.assign(header.style, {
    background: "linear-gradient(135deg, #4285F4, #34A853)",
    padding: "12px 16px",
    display: "flex",
    justifyContent: "space-between",
    alignItems: "center",
    fontWeight: "600",
    fontSize: "15px",
    color: "#fff",
    boxShadow: "0 2px 6px rgba(0,0,0,0.15)",
  });
  header.innerHTML = "AI Chat Buddy";

  // header buttons
  const btnWrapper = document.createElement("div");
  const minimizeBtn = document.createElement("button");
  minimizeBtn.innerText = "—";
  Object.assign(minimizeBtn.style, {
    border: "none",
    background: "transparent",
    fontSize: "20px",
    cursor: "pointer",
    marginRight: "8px",
    color: "#fff",
  });
  const closeBtn = document.createElement("button");
  closeBtn.innerText = "×";
  Object.assign(closeBtn.style, {
    border: "none",
    background: "transparent",
    fontSize: "22px",
    cursor: "pointer",
    color: "#fff",
  });
  btnWrapper.appendChild(minimizeBtn);
  btnWrapper.appendChild(closeBtn);
  header.appendChild(btnWrapper);

  // chat area
  const chat = document.createElement("div");
  chat.id = "chatArea";
  Object.assign(chat.style, {
    flex: "1",
    overflowY: "auto",
    padding: "12px",
    background: "#f7f9fc",
  });

  // input wrapper
  const inputWrapper = document.createElement("div");
  Object.assign(inputWrapper.style, {
    display: "flex",
    padding: "10px",
    borderTop: "1px solid #e0e0e0",
    background: "#fafafa",
  });

  const input = document.createElement("input");
  input.type = "text";
  input.placeholder = "Type a message...";
  Object.assign(input.style, {
    flex: "1",
    padding: "6px",
    border: "1px solid #ccc",
    borderRadius: "15px",
    outline: "none",
    fontSize: "14px",
    transition: "0.2s",
  });
  input.onfocus = () => (input.style.borderColor = "#4285F4");
  input.onblur = () => (input.style.borderColor = "#ccc");

  const send = document.createElement("button");
  send.innerText = "➤";
  Object.assign(send.style, {
    marginLeft: "15px",
    padding: "6px 8px",
    background: "#34A853",
    color: "white",
    border: "none",
    borderRadius: "50%",
    cursor: "pointer",
    fontSize: "16px",
    transition: "0.2s",
    boxShadow: "0 3px 8px rgba(0,0,0,0.15)",
  });
  send.onmouseover = () => (send.style.background = "#2c8c46");
  send.onmouseout = () => (send.style.background = "#34A853");

  const interactBtn = document.createElement("button");
  interactBtn.innerText = "Hold-Interact";
  Object.assign(interactBtn.style, {
    marginLeft: "4px",
    padding: "5px 7px",
    background: "#fbbc05",
    border: "none",
    borderRadius: "20px",
    cursor: "pointer",
    fontSize: "13px",
    fontWeight: "600",
    boxShadow: "0 3px 8px rgba(0,0,0,0.1)",
    transition: "0.2s",
  });
  interactBtn.onmouseover = () => (interactBtn.style.opacity = "0.9");
  interactBtn.onmouseout = () => (interactBtn.style.opacity = "1");

  inputWrapper.appendChild(input);
  inputWrapper.appendChild(send);
  inputWrapper.appendChild(interactBtn);

  box.appendChild(header);
  box.appendChild(chat);
  box.appendChild(inputWrapper);
  document.body.appendChild(box);

  // animation style
  const style = document.createElement("style");
  style.innerHTML = `
    @keyframes fadeIn {
      from { opacity: 0; transform: scale(0.9); }
      to { opacity: 1; transform: scale(1); }
    }
  `;
  document.head.appendChild(style);

  // ---------- Chat helpers ----------
  function addMessage(sender, text, color, align = "left") {
    const wrapper = document.createElement("div");
    wrapper.style.margin = "8px 0";
    wrapper.style.textAlign = align;

    const bubble = document.createElement("div");
    bubble.innerText = text;
    Object.assign(bubble.style, {
      display: "inline-block",
      padding: "10px 14px",
      borderRadius: align === "right" ? "18px 18px 4px 18px" : "18px 18px 18px 4px",
      maxWidth: "75%",
      wordWrap: "break-word",
      color: align === "right" ? "#fff" : "#333",
      background: align === "right" ? "#4285F4" : color,
      fontSize: "14px",
      boxShadow: "0 2px 6px rgba(0,0,0,0.1)",
      opacity: "0",
      transform: "translateY(10px)",
      transition: "all 0.3s ease",
    });

    setTimeout(() => {
      bubble.style.opacity = "1";
      bubble.style.transform = "translateY(0)";
    }, 50);

    const timestamp = document.createElement("div");
    Object.assign(timestamp.style, {
      fontSize: "10px",
      color: "#999",
      marginTop: "3px",
    });
    timestamp.innerText = new Date().toLocaleTimeString();

    wrapper.appendChild(bubble);
    wrapper.appendChild(timestamp);
    chat.appendChild(wrapper);
    chat.scrollTop = chat.scrollHeight;
  }

  function showTyping() {
    removeTyping();
    const typing = document.createElement("div");
    typing.id = "typingIndicator";
    typing.style.margin = "6px 0";
    typing.style.textAlign = "left";

    const dots = document.createElement("div");
    Object.assign(dots.style, {
      display: "inline-block",
      padding: "8px 12px",
      borderRadius: "18px",
      background: "#e0e0e0",
      color: "#555",
      fontSize: "14px",
      fontStyle: "italic",
    });
    dots.innerHTML = "AI is typing<span class='dot'>.</span><span class='dot'>.</span><span class='dot'>.</span>";

    typing.appendChild(dots);
    chat.appendChild(typing);
    chat.scrollTop = chat.scrollHeight;

    let count = 0;
    typingInterval = setInterval(() => {
      const dotsEl = dots.querySelectorAll(".dot");
      dotsEl.forEach((d, i) => (d.style.opacity = i === count % 3 ? "1" : "0.3"));
      count++;
    }, 400);
  }
  function removeTyping() {
    clearInterval(typingInterval);
    const el = document.getElementById("typingIndicator");
    if (el) el.remove();
  }

  // ---------- TTS with guard ----------
  function speakText(text) {
    if (!("speechSynthesis" in window)) return;
    try { speechSynthesis.cancel(); } catch (e) {}
    const utterance = new SpeechSynthesisUtterance(text);
    const voices = speechSynthesis.getVoices();
    const preferred = voices.find((v) => v.name && v.name.includes("Google US English")) || voices[0];
    if (preferred) utterance.voice = preferred;
    utterance.rate = 0.95;
    utterance.pitch = 1.0;
    utterance.volume = 0.9;

    isAISpeaking = true;
    // stop recognition if running to avoid AI hearing itself
    try { recognition && recognition.abort(); } catch (e) {}

    utterance.onend = () => {
      isAISpeaking = false;
      // do not auto-restart recognition (push-to-talk)
    };
    speechSynthesis.speak(utterance);
  }

  // ---------- Send to backend ----------
  async function sendTranscriptToAI(text, isSpeech = false) {
    if (!text) return;
    const trimmed = text.trim();
    if (!trimmed) return;
    if (isSpeech && trimmed === lastSentTranscript) return;
    if (isSpeech) lastSentTranscript = trimmed;

    addMessage(isSpeech ? "You (speech)" : "You", trimmed, "#4285F4", "right");
    showTyping();

    try {
      const payloadMsg = (isSpeech)
        ? `You are an English conversation assistant. Follow the conversation naturally and ONLY correct if there's a clear mistake in grammar, pronunciation, or phrasing. When correcting, say: "⚠️ Small fix: ..." then continue. User said: "${trimmed}".`
        : trimmed;

      const res = await fetch("http://localhost:3000/ai", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ message: payloadMsg }),
      });
      const data = await res.json();
      removeTyping();
      const reply = (data && data.reply) ? data.reply.toString() : "No response";
      addMessage("AI", reply, "#e8f5e9", "left");
      // speak only when speech flow expected (for push-to-talk we still speak)
      speakText(reply);
    } catch (err) {
      removeTyping();
      addMessage("Error", err.message || String(err), "red", "left");
    }
  }

  // ---------- Speech recognition setup (push-to-talk) ----------
  if ("webkitSpeechRecognition" in window || "SpeechRecognition" in window) {
    const SR = window.SpeechRecognition || window.webkitSpeechRecognition;
    recognition = new SR();
    recognition.continuous = false; // single capture for push-to-talk
    recognition.interimResults = false;
    recognition.lang = "en-US";

    recognition.onstart = () => {
      addMessage("System", "🎤 Listening...", "#fff3cd", "left");
    };

    recognition.onresult = (event) => {
      if (isAISpeaking) {
        console.log("Ignored result while AI speaking");
        return;
      }
      const r = event.results[event.results.length - 1][0];
      const transcript = r.transcript.trim();
      const confidence = r.confidence ?? 0;
      console.log("Heard:", transcript, "conf:", confidence);

      // confidence filter (tweak if too strict)
      if (confidence < 0.6) {
        addMessage("System", "Didn't catch that clearly — try again.", "#ffdddd", "left");
        return;
      }

      sendTranscriptToAI(transcript, true);
    };

    recognition.onend = () => {
      // push-to-talk behavior: nothing to restart automatically
      console.log("Recognition ended");
    };

    recognition.onerror = (ev) => {
      console.error("Recognition error:", ev.error);
      addMessage("System", "Speech recognition error: " + ev.error, "#ffdddd", "left");
    };
  }

  // ---------- Buttons wiring (the missing piece you reported) ----------
  // Send click
  send.addEventListener("click", () => {
    const v = input.value.trim();
    if (!v) return;
    input.value = "";
    sendTranscriptToAI(v, false);
  });

  // Enter key
  input.addEventListener("keydown", (e) => {
    if (e.key === "Enter" && !e.shiftKey) {
      e.preventDefault();
      const v = input.value.trim();
      if (!v) return;
      input.value = "";
      sendTranscriptToAI(v, false);
    }
  });

  // Hold-to-talk: start on mousedown/touchstart, stop on mouseup/touchend
  interactBtn.addEventListener("mousedown", (e) => {
    e.preventDefault();
    if (!recognition) {
      addMessage("System", "Speech recognition not supported in this browser.", "#ffdddd", "left");
      return;
    }
    try {
      recognition.start();
      interactMode = true;
    } catch (err) { console.warn("recognition.start error:", err); }
  });
  interactBtn.addEventListener("touchstart", (e) => {
    e.preventDefault();
    if (!recognition) return;
    try { recognition.start(); interactMode = true; } catch (err) {}
  });

  const stopListening = () => {
    try {
      recognition && recognition.stop();
    } catch (e) {}
    interactMode = false;
  };
  interactBtn.addEventListener("mouseup", stopListening);
  interactBtn.addEventListener("mouseleave", stopListening);
  interactBtn.addEventListener("touchend", (e) => { e.preventDefault(); stopListening(); });

  // Minimize
  let minimized = false;
  minimizeBtn.addEventListener("click", () => {
    minimized = !minimized;
    chat.style.display = minimized ? "none" : "block";
    inputWrapper.style.display = minimized ? "none" : "flex";
    box.style.height = minimized ? "40px" : "500px";
  });

  // Close
  closeBtn.addEventListener("click", () => {
    try { recognition && recognition.abort(); } catch (e) {}
    try { speechSynthesis.cancel(); } catch (e) {}
    box.remove();
  });

  // Load saved history (if any)
  chrome.storage.local.get("chatHistory", (data) => {
    if (data && data.chatHistory) {
      chat.innerHTML = data.chatHistory;
      chat.scrollTop = chat.scrollHeight;
    }
  });
}); // end aiBtn click
