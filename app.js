const URL_API = "https://uymnoupslekumeymryco.supabase.co/rest/v1/messages";
const KEY = "sb_publishable_ZdJPkIa-c01P_Ws6botO8w_F4iQiZMh";
const $ = id => document.getElementById(id);

function liked(id) {
  try { return localStorage.getItem("like-" + id) === "1"; } catch (e) { return false; }
}

async function sendLike(id, button) {
  button.disabled = true;
  try {
    const res = await fetch(URL_API.replace("/messages", "/rpc/like_message"), {
      method: "POST",
      headers: { apikey: KEY, "Content-Type": "application/json" },
      body: JSON.stringify({ msg_id: id })
    });
    if (!res.ok) throw new Error(res.status);
    try { localStorage.setItem("like-" + id, "1"); } catch (e) {}
    await load();
  } catch (e) {
    button.disabled = false;
  }
}

for (const emoji of ["😀", "🎉", "❤️", "👏", "🎄"]) {
  const b = document.createElement("button");
  b.type = "button";
  b.textContent = emoji;
  b.addEventListener("click", () => {
    const box = $("message");
    if (box.value.length + emoji.length <= 200) box.value += emoji;
    box.focus();
  });
  $("emojis").append(b);
}

async function load() {
  try {
    const res = await fetch(URL_API + "?select=id,name,message,created_at,likes&order=created_at.desc&limit=50", { headers: { apikey: KEY } });
    if (!res.ok) throw new Error(res.status);
    const rows = await res.json();
    $("list").replaceChildren(...rows.map(r => {
      const li = document.createElement("li");
      li.textContent = r.name + ": " + r.message;
      const date = document.createElement("small");
      date.textContent = new Date(r.created_at).toLocaleString("es-PE", { dateStyle: "medium", timeStyle: "short" });
      const like = document.createElement("button");
      like.type = "button";
      like.textContent = "❤️ " + r.likes;
      like.disabled = liked(r.id);
      like.addEventListener("click", () => sendLike(r.id, like));
      li.append(date, like);
      return li;
    }));
    $("status").textContent = rows.length ? "" : "Todavía no hay mensajes.";
  } catch (e) {
    $("status").textContent = "No se pudieron cargar los mensajes.";
  }
}

$("form").addEventListener("submit", async e => {
  e.preventDefault();
  const button = $("send");
  button.disabled = true;
  try {
    const res = await fetch(URL_API, {
      method: "POST",
      headers: { apikey: KEY, "Content-Type": "application/json" },
      body: JSON.stringify({ name: $("name").value, message: $("message").value })
    });
    if (!res.ok) throw new Error(res.status);
    $("message").value = "";
    await load();
  } catch (err) {
    $("status").textContent = "No se pudo enviar. Inténtalo otra vez.";
  }
  button.disabled = false;
});

load();
