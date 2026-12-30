const headers = [
  { key: "X-Content-Type-Options", value: "nosniff" },
  { key: "X-Frame-Options", value: "DENY" }, // other sites cannot put ours inside a frame
  { key: "Referrer-Policy", value: "strict-origin-when-cross-origin" },
  { key: "Permissions-Policy", value: "microphone=(), geolocation=()" }, // the camera stays available for gate check-in
];

/** @type {import("next").NextConfig} */
module.exports = { reactStrictMode: true, poweredByHeader: false, headers: async () => [{ source: "/:path*", headers }] };
