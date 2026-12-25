const sb = supabase.createClient(
  "https://uymnoupslekumeymryco.supabase.co",
  "sb_publishable_ZdJPkIa-c01P_Ws6botO8w_F4iQiZMh"
);
const $ = id => document.getElementById(id);

function liked(id) {
  try { return localStorage.getItem("like-" + id) === "1"; } catch (e) { return false; }
}

async function sendLike(id, button) {
  button.disabled = true;
  try {
    const { error } = await sb.rpc("like_message", { msg_id: id });
    if (error) throw error;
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
    const { data: rows, error } = await sb.from("messages")
      .select("id,name,message,created_at,likes")
      .order("created_at", { ascending: false })
      .limit(50);
    if (error) throw error;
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
    const { error } = await sb.from("messages")
      .insert({ name: $("name").value, message: $("message").value });
    if (error) throw error;
    $("message").value = "";
    await load();
  } catch (err) {
    $("status").textContent = "No se pudo enviar. Inténtalo otra vez.";
  }
  button.disabled = false;
});

$("login").addEventListener("submit", async e => {
  e.preventDefault();
  const { error } = await sb.auth.signInWithOtp({
    email: $("email").value,
    options: { emailRedirectTo: window.location.origin }
  });
  $("authStatus").textContent = error
    ? "No se pudo enviar el enlace: " + error.message
    : "Revisa tu correo y abre el enlace.";
});

$("logout").addEventListener("click", () => sb.auth.signOut());

sb.auth.onAuthStateChange((_event, session) => {
  $("login").hidden = !!session;
  $("user").hidden = !session;
  $("who").textContent = session ? "Conectado: " + session.user.email : "";
  if (session) $("authStatus").textContent = "";
});

load();
