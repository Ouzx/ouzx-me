/**
 * Joins the live presence room (a hibernatable WebSocket on the API's Durable Object), so the
 * dashboard can show how many people are on the site right now. The room tells the page only
 * whether someone else is on the site too, a few random minutes after that changes (the delay is
 * the room's, so no page can learn when someone came): the root carries `data-company` while they
 * are, and the house shows it (a figure in the garden house's window). Idle sockets cost nothing; the
 * connection closes with the page. Disabled by the `live-visitors` flag server-side.
 */
export const joinPresence = (): void => {
  if (!("WebSocket" in globalThis) || navigator.webdriver) {
    return;
  }
  const url = new URL("/api/live", location.href);
  url.protocol = location.protocol === "https:" ? "wss:" : "ws:";
  const socket = new WebSocket(url);
  const root = document.documentElement;
  socket.addEventListener("message", (event) => {
    try {
      const { company } = JSON.parse(String(event.data)) as {
        company?: unknown;
      };
      root.toggleAttribute("data-company", company === true);
    } catch {
      // Not the room's word: nothing changes.
    }
  });
  socket.addEventListener("close", () => {
    delete root.dataset.company;
  });
  socket.addEventListener("error", () => socket.close());
};
