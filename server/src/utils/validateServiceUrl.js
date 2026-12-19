const dns = require("dns").promises;
const { URL } = require("url");
const ipaddr = require("ipaddr.js");

const PUBLIC_RANGES = new Set(["unicast"]);

const isPrivateIP = (ip) => {
  try {
    let addr = ipaddr.parse(ip);
    // Unwrap IPv4-mapped IPv6 addresses (e.g. ::ffff:192.168.1.1)
    if (addr.kind() === "ipv6" && addr.isIPv4MappedAddress()) {
      addr = addr.toIPv4Address();
    }
    return !PUBLIC_RANGES.has(addr.range());
  } catch {
    return true;
  }
};

const validateServiceUrl = async (rawUrl) => {
  let parsed;

  try {
    parsed = new URL(rawUrl);
  } catch {
    throw new Error("Invalid URL format");
  }

  if (!["http:", "https:"].includes(parsed.protocol)) {
    throw new Error("Only HTTP and HTTPS URLs are allowed");
  }

  if (parsed.username || parsed.password) {
    throw new Error("URLs with embedded credentials are not allowed");
  }

  const hostname = parsed.hostname;

  // Block bare IP addresses that are private
  const rawHost = hostname.startsWith("[") ? hostname.slice(1, -1) : hostname;
  if (ipaddr.isValid(rawHost)) {
    if (isPrivateIP(rawHost)) {
      throw new Error("Private and reserved IP addresses are not allowed");
    }
    return;
  }

  // DNS resolution check
  let addresses;
  try {
    addresses = await dns.resolve4(hostname).catch(() => []);
    const v6 = await dns.resolve6(hostname).catch(() => []);
    addresses = [...addresses, ...v6];
  } catch {
    throw new Error("Unable to resolve hostname");
  }

  if (addresses.length === 0) {
    throw new Error("Unable to resolve hostname");
  }

  for (const addr of addresses) {
    if (isPrivateIP(addr)) {
      throw new Error("URL resolves to a private or reserved address");
    }
  }
};

module.exports = validateServiceUrl;
