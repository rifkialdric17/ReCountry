import { createClient } from "https://esm.sh/@supabase/supabase-js@2";

const SUPABASE_URL = "https://fcbqeilsjzjwvhinczsd.supabase.co";
const SUPABASE_ANON_KEY = "sb_publishable_JMEOyKeZCU74ocMvAVS7Iw__y_ilO4";

const supabase = createClient(SUPABASE_URL, SUPABASE_ANON_KEY);

const loginView = document.getElementById("login-view");
const homeView = document.getElementById("home-view");
const loginBtn = document.getElementById("google-login-btn");
const logoutBtn = document.getElementById("logout-btn");
const statusMsg = document.getElementById("status-msg");

loginBtn.addEventListener("click", async () => {
  statusMsg.textContent = "Mengarahkan ke Google...";
  const { error } = await supabase.auth.signInWithOAuth({
    provider: "google",
    options: {
      redirectTo: window.location.origin + window.location.pathname
    }
  });
  if (error) {
    statusMsg.textContent = "Gagal masuk: " + error.message;
  }
});

logoutBtn.addEventListener("click", async () => {
  await supabase.auth.signOut();
  showLogin();
});

function showLogin() {
  loginView.classList.remove("hidden");
  homeView.classList.add("hidden");
}

async function loadOrCreateProfile(user) {
  let { data: profile, error } = await supabase
    .from("profiles")
    .select("*")
    .eq("id", user.id)
    .maybeSingle();

  if (!profile && !error) {
    const defaultName =
      user.user_metadata?.full_name ||
      user.email?.split("@")[0] ||
      "Warga Baru";

    const created = await supabase
      .from("profiles")
      .insert({
        id: user.id,
        display_name: defaultName
      })
      .select()
      .single();

    profile = created.data;
    error = created.error;
  }

  if (error || !profile) {
    statusMsg.textContent = "Gagal memuat profil warga.";
    showLogin();
    return;
  }

  document.getElementById("player-name").textContent = profile.display_name;
  document.getElementById("player-country").textContent = profile.country;
  document.getElementById("player-cash").textContent =
    "$" + Number(profile.cash).toLocaleString("id-ID");
  document.getElementById("player-energy").textContent =
    profile.energy + "/100";

  loginView.classList.add("hidden");
  homeView.classList.remove("hidden");
}

async function checkSession() {
  const { data } = await supabase.auth.getSession();
  if (data.session?.user) {
    await loadOrCreateProfile(data.session.user);
  } else {
    showLogin();
  }
}

supabase.auth.onAuthStateChange((_event, session) => {
  if (session?.user) {
    loadOrCreateProfile(session.user);
  } else {
    showLogin();
  }
});

checkSession();
