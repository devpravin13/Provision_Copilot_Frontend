export const BU_ENV_LOCATION_MAP: Record<string, Record<string, string>> = {
  devtest: { rd: "us6",   rx: "us6",   vx: "us7"   },
  prod:    { rd: "us6-2", rx: "us6-2", vx: "us8"   },
};

export const LOCATION_NETWORK_TYPES: Record<string, string[]> = {
  "us6":   ["it", "ot"],
  "us6-2": ["it"],
  "us7":   ["it"],
  "us8":   ["it"],
};

export const DEFAULT_SUBNET_SHORT_NAMES: Record<string, string> = {
  appgw:    "appgw1",
  internal: "internal1",
  external: "external1",
};