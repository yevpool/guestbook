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
      .select("id,name,message,created_at,likes,user_id,image_path")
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
      if (r.image_path) {
        const img = document.createElement("img");
        img.src = sb.storage.from("photos").getPublicUrl(r.image_path).data.publicUrl;
        img.alt = "Foto de " + r.name;
        img.style.cssText = "display:block;max-width:100%;max-height:20rem;margin:.4rem 0";
        li.append(img);
      }
      li.append(date, like);
      if (userId && r.user_id === userId) {
        li.append(
          button("✏️", () => {
            const text = prompt("Edita tu mensaje", r.message);
            if (text && text.length <= 200) change(sb.from("messages").update({ message: text }).eq("id", r.id));
          }),
          button("🗑️", () => {
            if (!confirm("¿Borrar este mensaje?")) return;
            change(sb.from("messages").delete().eq("id", r.id).then(async result => {
              if (!result.error && r.image_path) await sb.storage.from("photos").remove([r.image_path]);
              return result;
            }));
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
    const row = { name: $("name").value, message: $("message").value };
    const file = userId ? $("photo").files[0] : null;
    if (file) {
      if (file.size > 2 * 1024 * 1024) {
        $("status").textContent = "La foto supera los 2 MB.";
        button.disabled = false;
        return;
      }
      row.image_path = userId + "/" + crypto.randomUUID() + "." + file.type.split("/")[1];
      const upload = await sb.storage.from("photos").upload(row.image_path, file);
      if (upload.error) throw upload.error;
    }
    const { error } = await sb.from("messages").insert(row);
    if (error) throw error;
    $("photo").value = "";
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
  $("photo").hidden = !session;
  $("user").hidden = !session;
  $("who").textContent = session ? "Conectado: " + session.user.email : "";
  if (session) $("authStatus").textContent = "";
});

// Tiempo real: recarga la lista cuando cambia la tabla messages
sb.channel("muro")
  .on("postgres_changes", { event: "*", schema: "public", table: "messages" }, () => load())
  .subscribe();
