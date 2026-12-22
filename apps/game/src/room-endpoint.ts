declare const __INTERNET_ROOM_ENDPOINT__: string | undefined;

/** Derive the room service from the page host; never trust an invitation parameter as a host. */
export function roomEndpoint(pageAddress: string): string {
  const endpoint = new URL(pageAddress);
  if (endpoint.protocol !== "http:" && endpoint.protocol !== "https:")
    throw new TypeError("The room page must use HTTP or HTTPS.");
  if (typeof __INTERNET_ROOM_ENDPOINT__ !== "undefined") {
    if (endpoint.protocol !== "https:")
      throw new TypeError("Internet play requires an HTTPS page.");
    return __INTERNET_ROOM_ENDPOINT__;
  }
  endpoint.username = "";
  endpoint.password = "";
  endpoint.port = "2567";
  return endpoint.origin;
}
