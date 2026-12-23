import { useEffect, useState } from "react";
import { ActivityIndicator, Pressable, SafeAreaView, ScrollView, StyleSheet, Text, View } from "react-native";
import { StatusBar } from "expo-status-bar";
import { CATEGORIES, api, createRequest, normaliseApiUrl, resolveAddress, suggestAddresses } from "./src/api";
import { clearSession, loadApiUrl, loadSession, saveSession } from "./src/session";
import { Button, Card, ErrorText, Field, ScreenTitle, colors, money } from "./src/ui";

const NEXT_STATUS = {
  CUSTOMER_SELECTED: "ON_MY_WAY",
  ON_MY_WAY: "AT_LOCATION",
  AT_LOCATION: "IN_PROGRESS",
};

export default function App() {
  const [booting, setBooting] = useState(true);
  const [session, setSession] = useState(null);
  const [screen, setScreen] = useState("home");
  const [selected, setSelected] = useState(null);

  useEffect(() => {
    loadSession()
      .then((saved) => {
        if (saved?.token) setSession(saved);
      })
      .finally(() => setBooting(false));
  }, []);

  async function signIn(next) {
    await saveSession(next);
    setSession(next);
    setScreen("home");
  }

  async function signOut() {
    await clearSession();
    setSession(null);
    setScreen("home");
  }

  if (booting) {
    return (
      <SafeAreaView style={styles.boot}>
        <ActivityIndicator color={colors.accent} />
      </SafeAreaView>
    );
  }

  return (
    <SafeAreaView style={styles.app}>
      <StatusBar style="light" />
      {!session ? (
        <Auth onSignIn={signIn} />
      ) : screen === "detail" && selected ? (
        <BookingDetail
          session={session}
          booking={selected}
          onBack={() => setScreen("bookings")}
        />
      ) : (
        <SignedIn
          session={session}
          screen={screen}
          setScreen={setScreen}
          openBooking={(booking) => {
            setSelected(booking);
            setScreen("detail");
          }}
          onSignOut={signOut}
        />
      )}
    </SafeAreaView>
  );
}

function Auth({ onSignIn }) {
  const [mode, setMode] = useState("login");
  const [apiUrl, setApiUrl] = useState("https://ser-mvp-api.onrender.com");
  const [role, setRole] = useState("CUSTOMER");
  const [form, setForm] = useState({
    email: "",
    password: "",
    first_name: "",
    last_name: "",
    phone: "",
    business_name: "",
  });
  const [error, setError] = useState("");
  const [busy, setBusy] = useState(false);

  useEffect(() => {
    loadApiUrl().then(setApiUrl);
  }, []);

  function set(key, value) {
    setForm((current) => ({ ...current, [key]: value }));
  }

  async function submit() {
    setError("");
    setBusy(true);
    const base = normaliseApiUrl(apiUrl);
    try {
      const body =
        mode === "login"
          ? { email: form.email, password: form.password }
          : {
              role,
              email: form.email,
              password: form.password,
              password_confirm: form.password,
              first_name: form.first_name,
              last_name: form.last_name,
              phone: form.phone,
              owner_first_name: form.first_name,
              owner_last_name: form.last_name,
              owner_email: form.email,
              owner_phone: form.phone,
              business_name: form.business_name,
            };
      const data = await api(base, mode === "login" ? "/auth/login" : "/auth/register", {
        method: "POST",
        body,
      });
      await onSignIn({ token: data.access_token, user: data.user, apiUrl: base });
    } catch (err) {
      setError(err.message);
    } finally {
      setBusy(false);
    }
  }

  return (
    <ScrollView contentContainerStyle={styles.page}>
      <ScreenTitle title="SER" subtitle="Book a service, or pick up a job." />
      <Field label="API address" value={apiUrl} onChangeText={setApiUrl} placeholder="http://192.168.1.20:8000" autoCapitalize="none" />
      {mode === "register" ? (
        <View style={styles.row}>
          {["CUSTOMER", "PROVIDER", "BUSINESS"].map((item) => (
            <Pressable key={item} onPress={() => setRole(item)} style={[styles.chip, role === item && styles.chipOn]}>
              <Text style={styles.chipText}>{item}</Text>
            </Pressable>
          ))}
        </View>
      ) : null}
      {mode === "register" ? (
        <>
          <Field label="First name" value={form.first_name} onChangeText={(value) => set("first_name", value)} autoCapitalize="words" />
          <Field label="Last name" value={form.last_name} onChangeText={(value) => set("last_name", value)} autoCapitalize="words" />
          <Field label="Phone" value={form.phone} onChangeText={(value) => set("phone", value)} />
          {role === "BUSINESS" ? (
            <Field label="Business name" value={form.business_name} onChangeText={(value) => set("business_name", value)} autoCapitalize="words" />
          ) : null}
        </>
      ) : null}
      <Field label="Email" value={form.email} onChangeText={(value) => set("email", value)} />
      <Field label="Password" value={form.password} onChangeText={(value) => set("password", value)} secureTextEntry />
      <ErrorText>{error}</ErrorText>
      <Button label={busy ? "Please wait" : mode === "login" ? "Sign in" : "Create account"} onPress={submit} disabled={busy} />
      <Button
        tone="ghost"
        label={mode === "login" ? "Need an account?" : "Already have an account?"}
        onPress={() => setMode(mode === "login" ? "register" : "login")}
      />
      <Text style={styles.hint}>
        On a phone, use your computer's LAN address. Android emulator: http://10.0.2.2:8000. Verify the email before posting a request or placing a bid.
      </Text>
    </ScrollView>
  );
}

function SignedIn({ session, screen, setScreen, openBooking, onSignOut }) {
  const role = session.user?.role;
  const tabs =
    role === "PROVIDER"
      ? ["jobs", "appointments", "account"]
      : role === "BUSINESS"
        ? ["business", "account"]
        : role === "EMPLOYEE"
          ? ["shifts", "account"]
          : ["request", "bookings", "account"];
  const current = tabs.includes(screen) ? screen : tabs[0];

  return (
    <View style={styles.flex}>
      <ScrollView contentContainerStyle={styles.page}>
        {current === "request" ? <Request session={session} /> : null}
        {current === "bookings" ? <Bookings session={session} onOpen={openBooking} /> : null}
        {current === "jobs" ? <Jobs session={session} /> : null}
        {current === "appointments" ? <Appointments session={session} /> : null}
        {current === "business" ? <BusinessHome session={session} /> : null}
        {current === "shifts" ? <EmployeeHome session={session} /> : null}
        {current === "account" ? <Account session={session} onSignOut={onSignOut} /> : null}
      </ScrollView>
      <View style={styles.tabs}>
        {tabs.map((tab) => (
          <Pressable key={tab} onPress={() => setScreen(tab)} style={styles.tab}>
            <Text style={[styles.tabText, current === tab && styles.tabOn]}>{tab}</Text>
          </Pressable>
        ))}
      </View>
    </View>
  );
}

function Request({ session }) {
  const [category, setCategory] = useState(CATEGORIES[0]);
  const [address, setAddress] = useState("");
  const [coords, setCoords] = useState({ latitude: undefined, longitude: undefined });
  const [suggestions, setSuggestions] = useState([]);
  const [date, setDate] = useState("");
  const [time, setTime] = useState("09:00");
  const [notes, setNotes] = useState("");
  const [error, setError] = useState("");
  const [done, setDone] = useState("");
  const [busy, setBusy] = useState(false);

  async function submit() {
    setError("");
    setDone("");
    if (!session.user.email_verified) {
      setError("Verify your email before posting a request.");
      return;
    }
    if (!address || !date) {
      setError("Add an address and a date.");
      return;
    }
    setBusy(true);
    try {
      const booking = await createRequest(session, { category, address, date, time, notes, latitude: coords.latitude, longitude: coords.longitude });
      setDone(`Request ${booking.id} is open for bids. Estimated ${money(booking.estimated_price)}.`);
    } catch (err) {
      setError(err.message);
    } finally {
      setBusy(false);
    }
  }

  return (
    <View>
      <ScreenTitle title="Request" subtitle={`Signed in as ${session.user.email}`} />
      <View style={styles.row}>
        {CATEGORIES.map((item) => (
          <Pressable key={item.key} onPress={() => setCategory(item)} style={[styles.chip, category.key === item.key && styles.chipOn]}>
            <Text style={styles.chipText}>{item.label}</Text>
          </Pressable>
        ))}
      </View>
      <Field
        label="Address"
        value={address}
        onChangeText={(value) => {
          setAddress(value);
          setCoords({ latitude: undefined, longitude: undefined });
          suggestAddresses(session.apiUrl, value).then(setSuggestions).catch(() => setSuggestions([]));
        }}
        autoCapitalize="words"
        placeholder="12 Main Rd, Sandton"
      />
      {suggestions.map((row) => (
        <Pressable
          key={row.place_id}
          onPress={async () => {
            try {
              const place = await resolveAddress(session.apiUrl, row.place_id);
              setAddress(place.address || row.description);
              setCoords({ latitude: place.latitude, longitude: place.longitude });
            } catch {
              setAddress(row.description);
            }
            setSuggestions([]);
          }}
          style={styles.chip}
        >
          <Text style={styles.chipText}>{row.description}</Text>
        </Pressable>
      ))}
      <Field label="Date" value={date} onChangeText={setDate} placeholder="2026-12-20" />
      <Field label="Time" value={time} onChangeText={setTime} placeholder="09:00" />
      <Field label="Notes" value={notes} onChangeText={setNotes} autoCapitalize="sentences" />
      <ErrorText>{error}</ErrorText>
      {done ? <Text style={styles.ok}>{done}</Text> : null}
      <Button label={busy ? "Posting" : "Post request"} onPress={submit} disabled={busy} />
    </View>
  );
}

function Bookings({ session, onOpen }) {
  const [rows, setRows] = useState([]);
  const [error, setError] = useState("");

  useEffect(() => {
    api(session.apiUrl, "/bookings/", { token: session.token })
      .then(setRows)
      .catch((err) => setError(err.message));
  }, [session]);

  return (
    <View>
      <ScreenTitle title="Bookings" subtitle="Open a request to read bids." />
      <ErrorText>{error}</ErrorText>
      {rows.length === 0 && !error ? <Text style={styles.hint}>No requests yet.</Text> : null}
      {rows.map((row) => (
        <Pressable key={row.id} onPress={() => onOpen(row)}>
          <Card>
            <Text style={styles.cardTitle}>#{row.id} · {row.status}</Text>
            <Text style={styles.muted}>{row.requested_address}</Text>
            <Text style={styles.price}>{money(row.final_price || row.estimated_price)} · {row.requested_time}</Text>
          </Card>
        </Pressable>
      ))}
    </View>
  );
}

function BookingDetail({ session, booking, onBack }) {
  const [bids, setBids] = useState([]);
  const [error, setError] = useState("");
  const [info, setInfo] = useState("");

  useEffect(() => {
    api(session.apiUrl, `/bookings/${booking.id}/bids`, { token: session.token })
      .then(setBids)
      .catch((err) => setError(err.message));
  }, [session, booking.id]);

  async function select(providerId) {
    setError("");
    try {
      const data = await api(session.apiUrl, `/bookings/${booking.id}/select-bid/${providerId}`, {
        method: "POST",
        token: session.token,
      });
      const payment = data.payment || {};
      setInfo(
        payment.escrow
          ? "Provider selected. Payment is held by the escrow provider."
          : "Provider selected. This environment is not holding live escrow."
      );
    } catch (err) {
      setError(err.message);
    }
  }

  async function updateStatus(newStatus) {
    setError("");
    try {
      await api(session.apiUrl, `/bookings/${booking.id}/status`, {
        method: "PATCH",
        token: session.token,
        body: { new_status: newStatus, triggered_by_role: "CUSTOMER" },
      });
      setInfo(`Status set to ${newStatus}.`);
    } catch (err) {
      setError(err.message);
    }
  }

  const customerActions =
    booking.status === "IN_PROGRESS"
      ? ["COMPLETED", "DISPUTED"]
      : ["REQUESTED", "CUSTOMER_SELECTED", "ON_MY_WAY"].includes(booking.status)
        ? ["CANCELLED"]
        : [];

  return (
    <ScrollView contentContainerStyle={styles.page}>
      <Button tone="ghost" label="Back" onPress={onBack} />
      <ScreenTitle title={`Request ${booking.id}`} subtitle={`${booking.status} · ${booking.requested_address}`} />
      <ErrorText>{error}</ErrorText>
      {info ? <Text style={styles.ok}>{info}</Text> : null}
      {customerActions.map((status) => (
        <Button key={status} label={status.split("_").join(" ")} onPress={() => updateStatus(status)} />
      ))}
      {bids.length === 0 ? <Text style={styles.hint}>No bids yet.</Text> : null}
      {bids.map((bid) => (
        <Card key={bid.id}>
          <Text style={styles.cardTitle}>{bid.provider_name}</Text>
          <Text style={styles.price}>{money(bid.bid_price)} · {bid.provider_verification_status}</Text>
          {bid.bid_message ? <Text style={styles.muted}>{bid.bid_message}</Text> : null}
          <Button label="Select" onPress={() => select(bid.provider_id)} />
        </Card>
      ))}
    </ScrollView>
  );
}

function Jobs({ session }) {
  const [jobs, setJobs] = useState([]);
  const [error, setError] = useState("");
  const [price, setPrice] = useState("");
  const [message, setMessage] = useState("");
  const [active, setActive] = useState(null);
  const [info, setInfo] = useState("");

  useEffect(() => {
    api(session.apiUrl, "/api/service-providers/available-jobs", { token: session.token })
      .then((rows) => setJobs(Array.isArray(rows) ? rows : []))
      .catch((err) => setError(err.message));
  }, [session]);

  async function bid(job) {
    setError("");
    setInfo("");
    try {
      await api(session.apiUrl, `/bookings/${job.id}/bid`, {
        method: "POST",
        token: session.token,
        body: { bid_price: Number(price || job.price).toFixed(2), bid_message: message },
      });
      setInfo(`Bid sent for #${job.id}.`);
      setActive(null);
    } catch (err) {
      setError(err.message);
    }
  }

  return (
    <View>
      <ScreenTitle title="Jobs" subtitle="Only requests you are verified to do." />
      <ErrorText>{error}</ErrorText>
      {info ? <Text style={styles.ok}>{info}</Text> : null}
      {jobs.length === 0 && !error ? <Text style={styles.hint}>No eligible jobs right now.</Text> : null}
      {jobs.map((job) => (
        <Card key={job.id}>
          <Text style={styles.cardTitle}>{job.title}</Text>
          <Text style={styles.muted}>{job.area}</Text>
          <Text style={styles.price}>{money(job.price)}</Text>
          {job.description ? <Text style={styles.muted}>{job.description}</Text> : null}
          {active === job.id ? (
            <>
              <Field label="Your price" value={price} onChangeText={setPrice} placeholder={String(job.price)} />
              <Field label="Message" value={message} onChangeText={setMessage} autoCapitalize="sentences" />
              <Button label="Send bid" onPress={() => bid(job)} />
            </>
          ) : (
            <Button label="Bid" onPress={() => { setActive(job.id); setPrice(String(job.price ?? "")); }} />
          )}
        </Card>
      ))}
    </View>
  );
}

function Appointments({ session }) {
  const [rows, setRows] = useState([]);
  const [error, setError] = useState("");
  const [info, setInfo] = useState("");

  function load() {
    api(session.apiUrl, "/api/service-providers/appointments", { token: session.token })
      .then((data) => setRows(Array.isArray(data) ? data : []))
      .catch((err) => setError(err.message));
  }

  useEffect(load, [session]);

  async function advance(row) {
    const next = NEXT_STATUS[row.status];
    if (!next) return;
    setError("");
    try {
      await api(session.apiUrl, `/bookings/${row.id}/status`, {
        method: "PATCH",
        token: session.token,
        body: { new_status: next, triggered_by_role: "PROVIDER" },
      });
      setInfo(`#${row.id} is ${next}.`);
      load();
    } catch (err) {
      setError(err.message);
    }
  }

  return (
    <View>
      <ScreenTitle title="Appointments" subtitle="Move a selected job through arrival and start." />
      <ErrorText>{error}</ErrorText>
      {info ? <Text style={styles.ok}>{info}</Text> : null}
      {rows.map((row) => (
        <Card key={row.id}>
          <Text style={styles.cardTitle}>{row.serviceName}</Text>
          <Text style={styles.muted}>{row.clientName} · {row.location}</Text>
          <Text style={styles.price}>{row.status} · {money(row.price)}</Text>
          {NEXT_STATUS[row.status] ? (
            <Button label={NEXT_STATUS[row.status].split("_").join(" ")} onPress={() => advance(row)} />
          ) : null}
        </Card>
      ))}
    </View>
  );
}

function BusinessHome({ session }) {
  const [profile, setProfile] = useState(null);
  const [requests, setRequests] = useState([]);
  const [invite, setInvite] = useState({ first_name: "", last_name: "", email: "", phone: "" });
  const [error, setError] = useState("");
  const [info, setInfo] = useState("");

  useEffect(() => {
    api(session.apiUrl, "/api/business/profile", { token: session.token })
      .then((data) => setProfile(data.data || data))
      .catch((err) => setError(err.message));
    api(session.apiUrl, "/api/business/requests", { token: session.token })
      .then(setRequests)
      .catch(() => setRequests([]));
  }, [session]);

  async function sendInvite() {
    setError("");
    try {
      await api(session.apiUrl, "/api/business/employees", {
        method: "POST",
        token: session.token,
        body: { ...invite, role_name: "employee" },
      });
      setInfo(`Invitation sent to ${invite.email}.`);
    } catch (err) {
      setError(err.message);
    }
  }

  return (
    <View>
      <ScreenTitle title={profile?.business_name || "Business"} subtitle={profile ? `KYB ${profile.kyb_status}` : "Loading"} />
      {profile ? (
        <Card>
          <Text style={styles.muted}>Active {profile.active_bookings} · Team {profile.team_members}</Text>
          <Text style={styles.price}>This month {money(profile.revenue_this_month)}</Text>
        </Card>
      ) : null}
      <Text style={styles.cardTitle}>Open requests in your categories</Text>
      {requests.map((row) => (
        <Card key={row.id}>
          <Text style={styles.cardTitle}>#{row.id} · {row.status}</Text>
          <Text style={styles.muted}>{row.requested_address}</Text>
          <Text style={styles.price}>{money(row.estimated_price)}</Text>
        </Card>
      ))}
      <ScreenTitle title="Invite" subtitle="The link is emailed and can be used once." />
      <Field label="First name" value={invite.first_name} onChangeText={(value) => setInvite({ ...invite, first_name: value })} autoCapitalize="words" />
      <Field label="Last name" value={invite.last_name} onChangeText={(value) => setInvite({ ...invite, last_name: value })} autoCapitalize="words" />
      <Field label="Email" value={invite.email} onChangeText={(value) => setInvite({ ...invite, email: value })} />
      <Field label="Phone" value={invite.phone} onChangeText={(value) => setInvite({ ...invite, phone: value })} />
      <ErrorText>{error}</ErrorText>
      {info ? <Text style={styles.ok}>{info}</Text> : null}
      <Button label="Send invite" onPress={sendInvite} />
    </View>
  );
}

function EmployeeHome({ session }) {
  const [home, setHome] = useState(null);
  const [error, setError] = useState("");
  const [info, setInfo] = useState("");

  function load() {
    api(session.apiUrl, "/api/employees/me", { token: session.token })
      .then(setHome)
      .catch((err) => setError(err.message));
  }

  useEffect(load, [session]);

  async function advance(row) {
    const next = NEXT_STATUS[row.status];
    if (!next) return;
    try {
      await api(session.apiUrl, `/bookings/${row.id}/status`, {
        method: "PATCH",
        token: session.token,
        body: { new_status: next, triggered_by_role: "PROVIDER" },
      });
      setInfo(`#${row.id} is ${next}.`);
      load();
    } catch (err) {
      setError(err.message);
    }
  }

  const jobs = home?.upcoming || [];
  return (
    <View>
      <ScreenTitle title={home?.business_name || "Shifts"} subtitle={`${home?.completed_jobs || 0} completed`} />
      <ErrorText>{error}</ErrorText>
      {info ? <Text style={styles.ok}>{info}</Text> : null}
      {jobs.length === 0 && !error ? <Text style={styles.hint}>No assigned jobs.</Text> : null}
      {jobs.map((row) => (
        <Card key={row.id}>
          <Text style={styles.cardTitle}>#{row.id} · {row.status}</Text>
          <Text style={styles.muted}>{row.requested_address}</Text>
          <Text style={styles.price}>{row.requested_time}</Text>
          {NEXT_STATUS[row.status] ? (
            <Button label={NEXT_STATUS[row.status].split("_").join(" ")} onPress={() => advance(row)} />
          ) : null}
        </Card>
      ))}
    </View>
  );
}

function Account({ session, onSignOut }) {
  return (
    <View>
      <ScreenTitle title={session.user.full_name || session.user.email} subtitle={session.user.role} />
      <Card>
        <Text style={styles.muted}>{session.user.email}</Text>
        <Text style={styles.price}>{session.user.email_verified ? "Email verified" : "Email not verified"}</Text>
        <Text style={styles.muted}>{session.apiUrl}</Text>
      </Card>
      <Button tone="ghost" label="Sign out" onPress={onSignOut} />
    </View>
  );
}

const styles = StyleSheet.create({
  app: { flex: 1, backgroundColor: colors.bg },
  boot: { flex: 1, backgroundColor: colors.bg, alignItems: "center", justifyContent: "center" },
  flex: { flex: 1 },
  page: { padding: 20, paddingBottom: 40 },
  row: { flexDirection: "row", flexWrap: "wrap", gap: 8, marginBottom: 12 },
  chip: { borderWidth: 1, borderColor: colors.line, borderRadius: 999, paddingHorizontal: 12, paddingVertical: 8 },
  chipOn: { backgroundColor: colors.accent, borderColor: colors.accent },
  chipText: { color: "#fff", fontWeight: "700", fontSize: 12 },
  hint: { color: colors.muted, marginTop: 16, lineHeight: 20 },
  ok: { color: colors.ok, marginTop: 8 },
  cardTitle: { color: colors.text, fontWeight: "800", fontSize: 16, marginBottom: 4 },
  muted: { color: colors.muted, marginBottom: 4 },
  price: { color: colors.text, fontWeight: "700" },
  tabs: { flexDirection: "row", borderTopWidth: 1, borderTopColor: colors.line, backgroundColor: "#0E1420" },
  tab: { flex: 1, paddingVertical: 14, alignItems: "center" },
  tabText: { color: colors.muted, fontWeight: "700", textTransform: "capitalize" },
  tabOn: { color: colors.text },
});
