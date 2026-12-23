import AsyncStorage from "@react-native-async-storage/async-storage";

const SESSION_KEY = "ser.session";
const URL_KEY = "ser.apiUrl";

export async function loadApiUrl() {
  return (await AsyncStorage.getItem(URL_KEY)) || "https://ser-mvp-api.onrender.com";
}

export async function saveApiUrl(url) {
  await AsyncStorage.setItem(URL_KEY, url);
}

export async function loadSession() {
  const raw = await AsyncStorage.getItem(SESSION_KEY);
  if (!raw) return null;
  const session = JSON.parse(raw);
  session.apiUrl = await loadApiUrl();
  return session;
}

export async function saveSession(session) {
  await saveApiUrl(session.apiUrl);
  await AsyncStorage.setItem(
    SESSION_KEY,
    JSON.stringify({ token: session.token, user: session.user })
  );
}

export async function clearSession() {
  await AsyncStorage.removeItem(SESSION_KEY);
}
