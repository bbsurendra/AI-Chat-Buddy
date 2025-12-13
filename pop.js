document.getElementById("sendBtn").addEventListener("click", async () => {
  const message = document.getElementById("userInput").value;

  try {
    const res = await fetch("http://localhost:3000/ai", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ message }),
    });

    const data = await res.json();
    document.getElementById("response").innerText = data.reply || "No response";
  } catch (err) {
    document.getElementById("response").innerText = "Error: " + err.message;
  }
});
