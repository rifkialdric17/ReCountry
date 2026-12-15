import { createClient } from "https://jsdelivr.net";

const SUPABASE_URL = "https://fcbqeilsjzjwvhinczsd.supabase.co";
const SUPABASE_ANON_KEY = "sb_publishable_JMEOyKeZCU74ocMvAVS7Iw__y_ilO4";

const supabase = createClient(SUPABASE_URL, SUPABASE_ANON_KEY, {
  auth: {
    persistSession: true,
    autoRefreshToken: true,
    detectSessionInUrl: true
  }
});

const loginView = document.getElementById("login-view");
const gameView = document.getElementById("game-view");
const loginBtn = document.getElementById("google-login-btn");
const logoutBtn = document.getElementById("logout-btn");
const statusMsg = document.getElementById("status-msg");
const navButtons = document.querySelectorAll(".nav-btn");
const panels = document.querySelectorAll(".panel");

let isLoadingProfile = false;

navButtons.forEach((btn) => {
  btn.addEventListener("click", () => {
    const targetId = btn.dataset.tab;
    navButtons.forEach((item) => item.classList.remove("active"));
    panels.forEach((panel) => panel.classList.add("hidden"));
    btn.classList.add("active");
    document.getElementById(targetId).classList.remove("hidden");
  });
});

loginBtn.addEventListener("click", async () => {
  statusMsg.textContent = "Mengarahkan ke Google...";
  const redirectUrl = window.location.origin + window.location.pathname;
  const { error } = await supabase.auth.signInWithOAuth({
    provider: "google",
    options: {
      redirectTo: redirectUrl
    }
  });
  if (error) {
    statusMsg.textContent = "Gagal masuk Google: " + error.message;
  }
});

logoutBtn.addEventListener("click", async () => {
  await supabase.auth.signOut();
  statusMsg.textContent = "";
  showLogin();
});

function showLogin() {
  loginView.classList.remove("hidden");
  gameView.classList.add("hidden");
}

function showGame(profile) {
  document.getElementById("player-name").textContent = profile.display_name;
  document.getElementById("player-country").textContent = profile.country;
  document.getElementById("player-cash").textContent =
    "$" + Number(profile.cash).toLocaleString("id-ID");
  document.getElementById("player-energy").textContent =
    profile.energy + "/100";

  loginView.classList.add("hidden");
  gameView.classList.remove("hidden");
}

async function loadOrCreateProfile(user) {
  if (isLoadingProfile) return;
  isLoadingProfile = true;
  statusMsg.textContent = "Memuat profil warga...";

  try {
    let { data: profile, error } = await supabase
      .from("profiles")
      .select("*")
      .eq("id", user.id)
      .maybeSingle();

    if (error) {
      statusMsg.textContent = "Galat baca profil: " + error.message;
      showLogin();
      return;
    }

    if (!profile) {
      const defaultName =
        user.user_metadata?.full_name ||
        user.user_metadata?.name ||
        user.email?.split("@")[0] ||
        "Warga Baru";

      const created = await supabase
        .from("profiles")
        .upsert(
          {
            id: user.id,
            display_name: defaultName
          },
          { onConflict: "id" }
        )
        .select()
        .single();

      if (created.error || !created.data) {
        statusMsg.textContent =
          "Galat buat profil: " + (created.error?.message || "kosong");
        showLogin();
        return;
      }

      profile = created.data;
    }

    statusMsg.textContent = "";
    showGame(profile);
  } finally {
    isLoadingProfile = false;
  }
}

supabase.auth.onAuthStateChange((_event, session) => {
  if (session?.user) {
    setTimeout(() => {
      loadOrCreateProfile(session.user);
    }, 0);
  } else {
    showLogin();
  }
});
