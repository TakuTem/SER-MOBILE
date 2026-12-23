const DEFAULT_API = "https://ser-mvp-api.onrender.com";

export function normaliseApiUrl(value) {
  const trimmed = (value || DEFAULT_API).trim().replace(/\/$/, "");
  return trimmed || DEFAULT_API;
}

export async function api(baseUrl, path, { method = "GET", token, body } = {}) {
  const root = normaliseApiUrl(baseUrl);
  let response;
  try {
    response = await fetch(`${root}${path}`, {
      method,
      headers: {
        Accept: "application/json",
        "Content-Type": "application/json",
        ...(token ? { Authorization: `Bearer ${token}` } : {}),
      },
      body: body === undefined ? undefined : JSON.stringify(body),
    });
  } catch {
    throw new Error("Cannot reach the API. Check the address and that the server is running.");
  }
  const text = await response.text();
  let data = {};
  if (text) {
    try {
      data = JSON.parse(text);
    } catch {
      data = { message: text };
    }
  }
  if (!response.ok) {
    const detail = data.message || (typeof data.detail === "string" ? data.detail : "");
    throw new Error(detail || `Request failed (${response.status})`);
  }
  return data;
}

export const CATEGORIES = [
  {
    key: "carwash",
    slug: "car",
    label: "Car wash",
    details: { vehicle_type: "sedan", package: "basic" },
  },
  {
    key: "domestic",
    slug: "domestic",
    label: "Cleaning",
    details: { bedrooms: 2, bathrooms: 1, clean_type: "standard", property_type: "house" },
  },
  {
    key: "hair",
    slug: "cosmetic",
    label: "Hair",
    details: { service_key: "box_braids", group: "hair" },
  },
  {
    key: "beauty",
    slug: "cosmetic",
    label: "Beauty",
    details: { service_key: "gel_manicure", group: "nails" },
  },
  {
    key: "fitness",
    slug: "training",
    label: "Training",
    details: { pillar: "P-Mobile", capacity: 1, workout_type: "general", provider_set_price: "250" },
  },
];

export async function suggestAddresses(apiUrl, query) {
  if (!query || query.trim().length < 3) return [];
  const data = await api(apiUrl, `/api/places/autocomplete?q=${encodeURIComponent(query.trim())}`);
  return Array.isArray(data.predictions) ? data.predictions : [];
}

export async function resolveAddress(apiUrl, placeId) {
  return api(apiUrl, `/api/places/details?place_id=${encodeURIComponent(placeId)}`);
}

export async function createRequest(session, { category, address, date, time, notes, latitude, longitude }) {
  const catalogue = await api(session.apiUrl, `/services/categories/${category.slug}`);
  const service = (catalogue.subcategories || []).flatMap((item) => item.services || [])[0];
  if (!service) throw new Error("No service is configured for this category yet.");
  const when = new Date(`${date}T${time || "09:00"}`);
  if (Number.isNaN(when.getTime())) throw new Error("Use a date like 2026-12-20 and a time like 09:00.");
  return api(session.apiUrl, "/bookings/", {
    method: "POST",
    token: session.token,
    body: {
      service_id: service.id,
      category_id: catalogue.id,
      booking_details: category.details,
      requested_address: address,
      requested_latitude: latitude,
      requested_longitude: longitude,
      requested_date: when.toISOString(),
      requested_time: time || "09:00",
      customer_notes: notes || "",
    },
  });
}
