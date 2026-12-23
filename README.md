# SER mobile

React Native app for the SER API. It signs in through `/auth/login` and `/auth/register`, then follows the same booking, bid, business, and employee routes as the web apps.

The API address is saved on the device. `http://localhost:8000` works in the iOS simulator. An Android emulator should use `http://10.0.2.2:8000`. A physical phone needs your computer's LAN address, and the API has to be reachable on that network.

```bash
npm install
npx expo start
```

Email verification is still required before a customer can post a request or a provider can bid. Business and employee tools that stay on the web, including admin review and live escrow release, are unchanged.
