const sb = supabase.createClient(
  "https://uymnoupslekumeymryco.supabase.co",
  "sb_publishable_ZdJPkIa-c01P_Ws6botO8w_F4iQiZMh"
);
const $ = id => document.getElementById(id);

let userId = null;
let myLikes = new Set();

// Ejecuta un cambio, recarga la lista y avisa si falló
async function change(query) {
  const { error } = await query;
  await load();
  if (error) $("status").textContent = "No se pudo guardar el cambio.";
}

function button(text, onClick) {
  const b = document.createElement("button");
  b.type = "button";
  b.textContent = text;
  b.addEventListener("click", onClick);
  return b;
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
      .select("id,name,message,created_at,likes,user_id")
      .order("created_at", { ascending: false })
      .limit(50);
    if (error) throw error;
    const mine = userId ? await sb.from("likes").select("message_id") : { data: [] };
    if (mine.error) throw mine.error;
    myLikes = new Set(mine.data.map(l => l.message_id));
    $("list").replaceChildren(...rows.map(r => {
      const li = document.createElement("li");
      li.textContent = r.name + ": " + r.message;
      const date = document.createElement("small");
      date.textContent = new Date(r.created_at).toLocaleString("es-PE", { dateStyle: "medium", timeStyle: "short" });
      const liked = myLikes.has(r.id);
      const like = button((liked ? "❤️ " : "🤍 ") + r.likes, () => {
        like.disabled = true;
        change(liked
          ? sb.from("likes").delete().eq("message_id", r.id)
          : sb.from("likes").insert({ message_id: r.id }));
      });
      like.disabled = !userId;
      like.title = userId ? "" : "Inicia sesión para dar me gusta";
      li.append(date, like);
      if (userId && r.user_id === userId) {
        li.append(
          button("✏️", () => {
            const text = prompt("Edita tu mensaje", r.message);
            if (text && text.length <= 200) change(sb.from("messages").update({ message: text }).eq("id", r.id));
          }),
          button("🗑️", () => {
            if (confirm("¿Borrar este mensaje?")) change(sb.from("messages").delete().eq("id", r.id));
          })
        );
      }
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
  userId = session ? session.user.id : null;
  // Recarga fuera del callback para no bloquear supabase-js
  setTimeout(load, 0);
  $("login").hidden = !!session;
  $("user").hidden = !session;
  $("who").textContent = session ? "Conectado: " + session.user.email : "";
  if (session) $("authStatus").textContent = "";
});

