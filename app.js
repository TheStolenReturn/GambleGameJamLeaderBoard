const tbody = document.getElementById("leaderboard-body");
const statusEl = document.getElementById("status");
const refreshBtn = document.getElementById("refresh-btn");

function escapeHtml(text) {
  return String(text)
    .replace(/&/g, "&amp;")
    .replace(/</g, "&lt;")
    .replace(/>/g, "&gt;")
    .replace(/"/g, "&quot;");
}

function formatScore(value) {
  const sign = value > 0 ? "+" : value < 0 ? "-" : "";
  return `${sign}$${Math.abs(value).toLocaleString("en-US")}`;
}

async function loadLeaderboard() {
  refreshBtn.disabled = true;
  statusEl.textContent = "Loading scores...";

  try {
    const configRes = await fetch("config.json", { cache: "no-store" });
    if (!configRes.ok) {
      throw new Error("Missing config.json");
    }
    const config = await configRes.json();

    const sessionRes = await fetch("https://api.lootlocker.io/game/v2/session/guest", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({
        game_key: config.apiKey,
        game_version: "1.0.0.0"
      })
    });

    const sessionData = await sessionRes.json();
    if (!sessionData.session_token) {
      throw new Error(sessionData.message || "Guest session failed");
    }

    const boardRes = await fetch(
      `https://api.lootlocker.io/game/leaderboards/${config.leaderboardKey}/list?count=${config.maxEntries}`,
      {
        headers: { "x-session-token": sessionData.session_token }
      }
    );

    const boardData = await boardRes.json();
    if (!boardRes.ok) {
      throw new Error(boardData.message || "Unable to fetch leaderboard");
    }

    const items = boardData.items || [];
    if (items.length === 0) {
      tbody.innerHTML = "";
      statusEl.textContent = "No scores recorded yet.";
    } else {
      tbody.innerHTML = items.map(item => {
        const name = item.player && item.player.name
          ? item.player.name
          : `Gambler #${item.player.id}`;
        const scoreClass = item.score >= 0 ? "positive" : "negative";

        return `
          <tr>
            <td class="col-rank">${item.rank}</td>
            <td>${escapeHtml(name)}</td>
            <td class="col-score ${scoreClass}">${formatScore(item.score)}</td>
          </tr>
        `;
      }).join("");

      const time = new Date().toLocaleTimeString([], { hour: "2-digit", minute: "2-digit" });
      statusEl.textContent = `Last updated at ${time}`;
    }
  } catch (error) {
    tbody.innerHTML = "";
    statusEl.textContent = `Error: ${error.message}`;
  } finally {
    refreshBtn.disabled = false;
  }
}

refreshBtn.addEventListener("click", loadLeaderboard);
loadLeaderboard();
