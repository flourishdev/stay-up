/** Validate the independently configured Cloud Run hostname and its exact HTTPS origin. */
export function internetEndpoint(
  address: string,
  expectedHost: string,
): string {
  const labels = expectedHost.split(".");
  if (
    expectedHost !== expectedHost.toLowerCase() ||
    !expectedHost.endsWith(".run.app") ||
    labels.some((label) => !/^[a-z0-9](?:[a-z0-9-]*[a-z0-9])?$/.test(label))
  )
    throw new TypeError("Expected an exact Cloud Run hostname.");
  let parsed: URL;
  try {
    parsed = new URL(address);
  } catch {
    throw new TypeError("Expected an HTTPS room server origin.");
  }
  if (
    parsed.protocol !== "https:" ||
    parsed.hostname !== expectedHost ||
    parsed.port !== "" ||
    parsed.username !== "" ||
    parsed.password !== "" ||
    parsed.pathname !== "/" ||
    (address !== parsed.origin && address !== `${parsed.origin}/`)
  )
    throw new TypeError(
      "Room server must be the exact configured HTTPS origin.",
    );
  return parsed.origin;
}

export function hostingContentSecurityPolicy(endpoint: string): string {
  const websocket = endpoint.replace(/^https:/, "wss:");
  return `default-src 'self'; script-src 'self'; style-src 'self' 'unsafe-inline'; img-src 'self' data:; connect-src 'self' ${endpoint} ${websocket}; object-src 'none'; base-uri 'none'; frame-ancestors 'none'`;
}
